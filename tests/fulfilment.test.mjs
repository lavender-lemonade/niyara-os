import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture,setup} from './fixture.mjs';
import {handle} from '../worker/index.mjs';

test('manual dispatch tracks damage, and one zero-charge replacement is linked atomically',async t=>{
  const f=fixture();t.after(()=>f.DB.close());const {c,p}=await setup(f);
  await f.call('finished-stock',{product_id:p.id,quantity:2,note:'Counted ready to ship'});
  const draft={customer_id:c.id,source:'Direct',dispatch_date:'2027-02-02',items:[{product_id:p.id,quantity:2,supply:'stock'}]};
  const order=await f.call('orders',draft);
  await f.call('order-status',{order_id:order.id,status:'confirmed'});
  const s=await f.call('state'),line=s.order_items[0];
  for(const st of s.stages.sort((a,b)=>a.position-b.position))await f.call('stages',{stage_id:st.id});
  await f.call('order-status',{order_id:order.id,status:'dispatched',tracking:'Dispatch 1',carrier:'Local courier'});
  await f.call('order-status',{order_id:order.id,status:'delivered'});
  const report={order_id:order.id,item_id:line.id,quantity:1,description:'Damaged clasp'};
  const issue=await f.call('shipment-issue',report);
  await f.call('shipment-issue',{...report,quantity:2},400);
  const replacement={issue_id:issue.id,dispatch_date:'2027-02-10'};
  const race=await Promise.all(['r1','r2'].map(request_id=>handle(f.req('replacement',{...replacement,request_id}),f.env,'founder@example.test')));
  assert.deepEqual(race.map(r=>r.status).sort(),[201,400]);
  const state=await f.call('state');
  assert.equal(state.shipments[0].carrier,'Local courier');
  assert.ok(state.shipments[0].delivered_at);
  assert.equal(state.orders.length,2);
  assert.equal(state.order_totals.find(o=>o.id===state.shipment_issues[0].replacement_id).total,0);
  assert.deepEqual(state.order_transitions.filter(x=>x.order_id===order.id).map(x=>x.status),['draft','confirmed','dispatched','delivered']);
});
