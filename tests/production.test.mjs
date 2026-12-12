import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture,setup} from './fixture.mjs';
import {handle} from '../worker/index.mjs';
import {localDb} from '../scripts/local-db.mjs';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

test('archive database upgrades on opening, preserves rows, and reopens', () => {
  const dir=mkdtempSync(join(tmpdir(),'niyara-migrations-'));
  try {
    const filename=join(dir,'legacy.sqlite');
    const old=new DatabaseSync(filename);
    old.exec(readFileSync(new URL('../migrations/0001_foundation.sql',import.meta.url),'utf8'));
    old.exec("INSERT INTO customers(id,name) VALUES('old','Legacy customer')");
    old.close();
    for(let i=0;i<2;i++){
      const db=localDb(filename);
      
      db.close();
    }
    const db=new DatabaseSync(filename);
    assert.equal(db.prepare('SELECT name FROM customers').get().name,'Legacy customer');
    assert.ok(db.prepare('SELECT COUNT(*) AS n FROM local_migrations').get().n >= 2);
    db.close();
  } finally {rmSync(dir,{recursive:true,force:true})}
});

test('draft edits preserve snapshots, protect payments and reject stale writers',async t=>{
  const f=fixture(); t.after(()=>f.DB.close());
  const {p,p2,c}=await setup(f);
  const variant=await f.call('variants',{product_id:p.id,name:'Silver',sku:'P-S',price:81000});
  const template={product_id:p.id,base_version:0,steps:[{name:'Cast',estimate_minutes:5,wait_minutes:2}]};
  await f.call('templates',template);
  await f.call('templates',template,400);
  const draft={customer_id:c.id,source:'Direct',dispatch_date:'2027-02-02',items:[{product_id:p.id,variant_id:variant.id,quantity:1}]};
  const order=await f.call('orders',draft);
  await f.call('orders',{...draft,items:[{product_id:p2.id,variant_id:variant.id,quantity:1}]},400);
  await f.call('templates',{...template,base_version:1,steps:[]});
  const before=await f.call('state');
  const line=before.order_items[0];
  assert.deepEqual([line.price,line.sku,line.variant_name],[81000,'P-S','Silver']);
  const edit={...draft,revision:0,order_id:order.id,items:[{...line,quantity:2,notes:'Blue cord'},draft.items[0]]};
  const races=await Promise.all(['A','B'].map(notes=>handle(f.req('order-edit',{...edit,notes}),f.env,'founder@example.test')));
  assert.deepEqual(races.map(r=>r.status).sort(),[201,400]);
  let state=await f.call('state');
  assert.equal(state.order_totals[0].total,243000);
  assert.equal(state.orders[0].revision,1);
  assert.equal(state.stages.length,5);
  assert.equal(state.order_items.find(i=>i.id===line.id).notes,'Blue cord');
  await f.call('payments',{order_id:order.id,method:'Cash',amount:200000});
  await f.call('order-edit',{...edit,revision:1,items:[{...line,quantity:1}]},400);
  state=await f.call('state');
  assert.equal(state.orders[0].revision,1);
  assert.equal(state.order_items.length,2);
  await f.call('order-status',{order_id:order.id,status:'confirmed'});
  await f.call('order-edit',{...edit,revision:1},400);
  const first=state.stages.find(st=>st.item_id===line.id && st.position===0);
  await f.call('stages',{stage_id:first.id,active_minutes:5},400);
  await f.call('stage-start',{stage_id:first.id});
  await f.call('stage-start',{stage_id:first.id},400);
  await f.call('stages',{stage_id:first.id,active_minutes:5},400);
  // Advance the database clock for this fixture by moving its start into the past.
  // The immutable start trigger prevents the API from changing this timestamp.
  f.DB.prepare('DROP TRIGGER start_stage_guard').run();
  f.DB.prepare("UPDATE stages SET started_at=datetime('now','-2 minutes') WHERE id=?").bind(first.id).run();
  await f.call('stages',{stage_id:first.id,active_minutes:5});
  assert.equal((await f.call('state')).stages.find(st=>st.id===first.id).completed_by,'founder@example.test');
});

test('concurrent settlements write exactly one audit and deduction; retries check their payload',async t=>{
  const f=fixture();t.after(()=>f.DB.close());
  const {order}=await setup(f), o=await order();
  await f.call('order-status',{order_id:o.id,status:'confirmed'});
  const {reservations}=await f.call('state');
  const settle={reservation_id:reservations[0].id,actual_quantity:3};
  const races=await Promise.all(['settle-a','settle-b'].map(request_id=>handle(f.req('consume',{...settle,request_id}),f.env,'founder@example.test')));
  assert.deepEqual(races.map(r=>r.status).sort(),[201,400]);
  const saved=['settle-a','settle-b'][races.findIndex(r=>r.status===201)];
  await f.call('consume',{request_id:saved,...settle},200);
  await f.call('consume',{request_id:saved,...settle,actual_quantity:4},409);
  const state=await f.call('state');
  assert.equal(state.audit_logs.filter(log=>log.action==='/api/consume').length,1);
  assert.equal(state.inventory[0].physical,17);
});
