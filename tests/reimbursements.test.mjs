import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './fixture.mjs';
import {handle} from '../worker/index.mjs';

test('reimburse founder-funded outlays only once and preserve expense and stock costs',async t=>{
  const f=fixture();t.after(()=>f.DB.close());
  const exp={description:'Courier',category:'Shipping',amount:8000,expense_date:'2026-01-01',paid_by:'Aishwariya'};
  const founder=await f.call('expenses',exp);
  const company=await f.call('expenses',{...exp,paid_by:'Business account'});
  const pay={kind:'expense',claim_id:founder.id,amount:6000,paid_date:'2026-01-02',reference:'Transfer'};
  await f.call('reimbursements',{...pay,claim_id:company.id},400);
  await f.call('reimbursements',{...pay,paid_date:'2025-12-31'},400);
  const races=await Promise.all(['pay-1','pay-2'].map(request_id=>handle(f.req('reimbursements',{...pay,request_id}),f.env,'founder@example.test')));
  assert.deepEqual(races.map(r=>r.status).sort(),[201,400]);
  await f.call('reimbursements',{...pay,amount:2000});
  const m=await f.call('materials',{name:'Resin',unit:'µl'});
  const receipt=await f.call('stock',{material_id:m.id,quantity:50,cost:500,kind:'purchase',paid_by:'Niharika'});
  const claim=(await f.call('state')).reimbursement_claims.find(c=>c.id===receipt.id);
  await f.call('reimbursements',{kind:'purchase',claim_id:receipt.id,amount:500,paid_date:claim.incurred_date,reference:'Transfer'});
  const state=await f.call('state');
  assert.equal(state.reimbursements.length,3);
  assert.equal(state.expenses.length,2);
  assert.equal(state.batch_balances[0].remaining_cost,500);
  assert.ok(state.reimbursement_claims.every(c=>c.amount===c.reimbursed));
});
