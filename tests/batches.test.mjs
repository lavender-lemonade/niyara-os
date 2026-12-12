import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './fixture.mjs';
import {handle} from '../worker/index.mjs';

test('FIFO usage conserves purchase paise, drying transfers cost and rejects competing withdrawals',async t=>{
  const f=fixture();t.after(()=>f.DB.close());
  const raw=await f.call('materials',{name:'Fresh petals',unit:'mg'});
  const dry=await f.call('materials',{name:'Dried petals',unit:'mg'});
  const purchase=(quantity,cost,label)=>f.call('stock',{material_id:raw.id,kind:'purchase',quantity,cost,batch_label:label});
  const first=await purchase(3,100,'First'),second=await purchase(7,200,'Second');
  await f.call('stock',{material_id:raw.id,kind:'adjustment',quantity:-2});
  let state=await f.call('state');
  assert.equal(state.batch_balances.find(b=>b.id===first.id).remaining_cost,34);
  const payload={input_batch_id:second.id,input_quantity:5,output_material_id:dry.id,output_quantity:2,label:'Dried petals'};
  const replies=await Promise.all(['dry-a','dry-b'].map(request_id=>handle(f.req('drying',{...payload,request_id}),f.env,'founder@example.test')));
  assert.deepEqual(replies.map(r=>r.status).sort(),[201,400]);
  await f.call('drying',{...payload,request_id:['dry-a','dry-b'][replies.findIndex(r=>r.status===201)]},200);
  state=await f.call('state');
  const output=state.batch_balances.find(b=>b.material_id===dry.id);
  assert.deepEqual([output.remaining,output.remaining_cost],[2,142]);
  assert.equal(state.batch_balances.find(b=>b.id===second.id).remaining_cost,58);
  assert.equal(state.drying_runs.length,1);
  await f.call('stock',{material_id:raw.id,kind:'adjustment',quantity:-3});
  state=await f.call('state');
  assert.equal(state.inventory.find(m=>m.id===raw.id).physical,0);
  assert.equal(state.batch_balances.filter(b=>b.material_id===raw.id).reduce((n,b)=>n+b.remaining_cost,0),0);
  assert.equal(state.stock_movements.filter(m=>m.kind==='purchase').length,2);
});
