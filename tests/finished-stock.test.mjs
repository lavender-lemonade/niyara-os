import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture,setup} from './fixture.mjs';
import {handle} from '../worker/index.mjs';

test('packaging and cancellation return made goods to stock; concurrent shelf orders cannot double-allocate',async t=>{
  const f=fixture();t.after(()=>f.DB.close());
  const {p,c}=await setup(f);
  const create=supply=>f.call('orders',{customer_id:c.id,source:'Direct',dispatch_date:'2027-03-05',
    items:[{product_id:p.id,quantity:1,supply}]});
  const status=(id,status)=>f.call('order-status',{order_id:id,status,tracking:'Hand delivery'});
  async function finish(id){
    const state=await f.call('state'),item=state.order_items.find(i=>i.order_id===id);
    for(const stage of state.stages.filter(st=>st.item_id===item.id).sort((a,b)=>a.position-b.position)){
      await f.call('stages',{stage_id:stage.id,active_minutes:2});
    }
  }
  const made=await create('make');await status(made.id,'confirmed');
  let state=await f.call('state');
  await f.call('consume',{reservation_id:state.reservations[0].id,actual_quantity:2});
  await finish(made.id);
  state=await f.call('state');
  assert.equal(state.finished_balances[0].physical,1);
  assert.equal(state.finished_balances[0].available,0);
  await status(made.id,'cancelled');
  const a=await create('stock'),b=await create('stock');
  const races=await Promise.all([a,b].map(o=>handle(f.req('order-status',{order_id:o.id,status:'confirmed'}),f.env,'founder@example.test')));
  assert.deepEqual(races.map(r=>r.status).sort(),[201,400]);
  const winner=[a,b][races.findIndex(r=>r.status===201)];
  state=await f.call('state');
  assert.equal(state.reservations.filter(r=>r.order_id===winner.id).length,0);
  await f.call('finished-stock',{product_id:p.id,quantity:-1,note:'Damage'},400);
  await finish(winner.id);await status(winner.id,'dispatched');await status(winner.id,'delivered');
  state=await f.call('state');
  assert.deepEqual([state.finished_balances[0].physical,state.finished_balances[0].reserved],[0,0]);
  assert.equal(state.finished_movements.length,4);
  assert.equal(state.inventory[0].physical,18);
});
