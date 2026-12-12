import {stageRecord} from './stage-records.mjs';
import {publicFailure} from './errors.mjs';
import {founders,saveDashboard} from './dashboard.mjs';
import {contactFields} from './customers.mjs';
import {savePhoto} from './photos.mjs';
import { writeDraft } from './order-drafts.mjs';
import { writeTemplate } from './templates.mjs';
import { bad, str, integer, one, date, id, uuid } from './validation.mjs';
import {authenticate} from './auth.mjs';
import {workflows} from './workflows.mjs';
const tables=['customers','products','materials','stock_movements','orders','order_items','stages','recipes','reservations','payments','expenses','tasks','audit_logs','product_variants','workflow_templates','workflow_steps','photos','material_batches','batch_uses','drying_runs','finished_movements','reimbursements','customer_notes','order_contacts','founder_profiles','dashboard_widgets','shipments','shipment_issues','order_transitions','bulk_order_changes','stage_checklist','stage_records','production_batches','production_batch_stages'];
const headers={'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const res=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
const csvValue=v=>{let s=String(v??'');if(/^[\s]*[=+@-]/.test(s)&&typeof v==='string')s="'"+s;return '"'+s.replaceAll('"','""')+'"'};
export async function handle(req,env,actor){
 const url=new URL(req.url),path=url.pathname;
 if(!actor)return res({error:'Authentication required'},401);
 if(!path.startsWith('/api/'))return env.ASSETS?env.ASSETS.fetch(req):new Response('Frontend not built',{status:404});
 const db=env.DB, q=(sql,...args)=>db.prepare(sql).bind(...args), all=async(sql,...args)=>(await q(sql,...args).all()).results;
 const snapshot=async names=>{
   const results=await db.batch(names.map(name=>db.prepare('SELECT * FROM '+name)));
   return Object.fromEntries(names.map((name,i)=>[name,results[i].results]));
 };
 const exists=async(table,key)=>{const row=await q(`SELECT * FROM ${table} WHERE id=?`,uuid(key)).first();if(!row)bad('Record not found');return row};
 let key, hash;
 const replay = row => row.actor === actor && row.action === path && (!row.request_hash || row.request_hash === hash)
   ? res({id:row.entity_id,replayed:true}) : res({error:'Request ID already used'},409);
 try{
 if(req.method==='GET'){
  if(path.startsWith('/api/photos/')){
    const photo=await q('SELECT * FROM photos WHERE id=?',uuid(path.slice('/api/photos/'.length))).first();
    if(!photo)return res({error:'Photograph not found'},404);
    if(!env.PHOTOS)return res({error:'Photo storage is unavailable'},503);
    const file=await env.PHOTOS.get(photo.object_key);
    if(!file)return res({error:'Photograph is unavailable in storage'},503);
    return new Response(file.body,{headers:{...headers,'Content-Type':photo.mime_type,'Content-Security-Policy':"default-src 'none'; sandbox",'Cross-Origin-Resource-Policy':'same-origin'}});
  }
  if(path==='/api/session')return res({actor});
  if(path==='/api/state')return res({actor,founders:founders(env,actor),standard_workflows:workflows,...await snapshot([...tables,'inventory','order_totals','batch_balances','finished_balances','reimbursement_claims'])});
  if(path==='/api/export'){const t=url.searchParams.get('table');if(t){if(!tables.includes(t))return res({error:'Unknown table'},400);const rows=await all(`SELECT * FROM ${t}`);const cols=(await all(`PRAGMA table_info(${t})`)).map(x=>x.name);return new Response([cols.map(csvValue).join(','),...rows.map(r=>cols.map(k=>csvValue(r[k])).join(','))].join('\r\n'),{headers:{'Content-Type':'text/csv; charset=utf-8','Cache-Control':'no-store','Content-Disposition':`attachment; filename="${t}.csv"`}});}return res(await snapshot(tables));}
  return res({error:'Not found'},404);
 }
 if(req.method!=='POST')return res({error:'Method not allowed'},405);
 if(req.headers.get('origin')!==url.origin)return res({error:'Invalid origin'},403);
 if(!req.headers.get('content-type')?.startsWith('application/json'))return res({error:'JSON required'},415);
 const limit=path==='/api/photos'?2800000:150000;
 if(Number(req.headers.get('content-length'))>limit)return res({error:'Request too large'},413);
 const reader=req.body?.getReader();
 let raw='',size=0;
 const decoder=new TextDecoder();
 if(reader){for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;
   if(size>limit){await reader.cancel();return res({error:'Request too large'},413)}raw+=decoder.decode(value,{stream:true})}raw+=decoder.decode();}

 const b=JSON.parse(raw);if(!b||typeof b!=='object'||Array.isArray(b))bad('Invalid request');key=uuid(b.request_id);
 const canonical = JSON.stringify(b, (_, value) => value && typeof value === 'object' && !Array.isArray(value)
   ? Object.fromEntries(Object.keys(value).sort().map(k => [k,value[k]])) : value);
 hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(canonical))),n=>n.toString(16).padStart(2,'0')).join('');
 const prior=await q('SELECT * FROM audit_logs WHERE id=?',key).first();
 if(prior)return replay(prior);
 let entity=id(),statements=[];const add=(sql,...args)=>statements.push(q(sql,...args));
 switch(path){
 case '/api/customers':add('INSERT INTO customers(id,name,phone,email,address,consent) VALUES(?,?,?,?,?,?)',entity,...contactFields(b));break;
 case '/api/customer-edit':
   entity=(await exists('customers',b.customer_id)).id;
   add('UPDATE customers SET name=?,phone=?,email=?,address=?,consent=?,revision=? WHERE id=?',
     ...contactFields(b),integer(b.revision,'customer revision')+1,entity);
   break;
 case '/api/customer-notes':
   await exists('customers',b.customer_id);
   add('INSERT INTO customer_notes(id,customer_id,order_id,kind,note,actor) VALUES(?,?,?,?,?,?)',
     entity,b.customer_id,b.order_id?uuid(b.order_id):null,one(b.kind,['Preference','Communication','Feedback'],'note type'),str(b.note,'note',2000),actor);
   break;
 case '/api/products':add('INSERT INTO products(id,sku,name,category,price) VALUES(?,?,?,?,?)',entity,str(b.sku,'SKU',80),str(b.name,'name'),one(b.category,Object.keys(workflows),'category'),integer(b.price,'price'));break;
 case '/api/materials':add('INSERT INTO materials(id,name,unit,threshold) VALUES(?,?,?,?)',entity,str(b.name,'name'),one(b.unit,['mg','µl','pieces'],'base unit'),integer(b.threshold??0,'threshold'));break;
 case '/api/recipes':{await exists('products',b.product_id);await exists('materials',b.material_id);entity=b.product_id;add('INSERT INTO recipes(product_id,material_id,quantity) VALUES(?,?,?) ON CONFLICT(product_id,material_id) DO UPDATE SET quantity=excluded.quantity',b.product_id,b.material_id,integer(b.quantity,'quantity',1));break;}
 case '/api/stock':{await exists('materials',b.material_id);const kind=one(b.kind,['purchase','adjustment'],'kind'),qty=integer(b.quantity,'quantity',kind==='purchase'?1:-1000000000);if(!qty)bad('Quantity cannot be zero');if(kind==='adjustment' && (b.cost??0)!==0)bad('Only purchases have a purchase cost');add('INSERT INTO stock_movements(id,material_id,quantity,cost,kind,note,batch_label,location,paid_by) VALUES(?,?,?,?,?,?,?,?,?)',entity,b.material_id,qty,integer(b.cost??0,'cost'),kind,str(b.note??'','note',1000,false),str(b.batch_label??'','batch label',100,false),str(b.location??'','storage location',100,false),kind==='purchase' && b.paid_by ? str(b.paid_by,'paid by',200) : null);break;}
 case '/api/finished-stock':{
   const product=await exists('products',b.product_id);
   const variant=b.variant_id?await exists('product_variants',b.variant_id):null;
   const quantity=integer(b.quantity,'finished quantity',-1000000,1000000);
   if(!quantity)bad('Quantity cannot be zero');
   add("INSERT INTO finished_movements(id,product_id,variant_id,quantity,reserved_change,kind,note) VALUES(?,?,?,?,0,'adjustment',?)",
       entity,product.id,variant?.id??null,quantity,str(b.note,'adjustment reason',500));
   break;
 }
 case '/api/drying':
   await exists('material_batches',b.input_batch_id);
   await exists('materials',b.output_material_id);
   add('INSERT INTO drying_runs(id,input_batch_id,input_quantity,output_material_id,output_quantity,label,location) VALUES(?,?,?,?,?,?,?)',
       entity,b.input_batch_id,integer(b.input_quantity,'input quantity',1),b.output_material_id,
       integer(b.output_quantity,'output quantity',1),str(b.label,'output batch label',100),
       str(b.location??'','storage location',100,false));
   break;
 case '/api/dashboard':
   entity=actor; saveDashboard(b,actor,add); break;
 case '/api/photos':
   if(!env.PHOTOS)return res({error:'Photo storage is unavailable'},503);
   await savePhoto(b,entity,env.PHOTOS,{exists,add});
   break;
 case '/api/orders':
 case '/api/order-edit':
   if(path==='/api/order-edit')entity=uuid(b.order_id);
   await writeDraft(b,entity,path==='/api/order-edit',{exists,all,add,founders:founders(env,actor)});
   break;
 case '/api/templates':
   await writeTemplate(b,entity,{exists,add});
   break;
 case '/api/variants':
   await exists('products',b.product_id);
   add('INSERT INTO product_variants(id,product_id,name,sku,price) VALUES(?,?,?,?,?)',entity,b.product_id,str(b.name,'variant',100),str(b.sku,'SKU',80),integer(b.price,'price'));
   break;
 case '/api/stage-check':
 case '/api/stage-note':
 case '/api/production-batch':
   stageRecord(path,b,entity,actor,add);break;
 case '/api/stage-check-done':
   entity=(await exists('stage_checklist',b.check_id)).id;
   if(typeof b.done!=='boolean')bad('Invalid checklist status');
   add('UPDATE stage_checklist SET done=? WHERE id=?',Number(b.done),entity);break;
 case '/api/stage-resolve':
   entity=(await exists('stage_records',b.record_id)).id;
   add('UPDATE stage_records SET resolved_at=CURRENT_TIMESTAMP WHERE id=?',entity);break;
 case '/api/stage-assign':
   entity=(await exists('stages',b.stage_id)).id;
   add('UPDATE stages SET assignee=? WHERE id=?',one(b.assignee,['',...founders(env,actor)],'founder'),entity);break;
 case '/api/stage-start':
   entity=(await exists('stages',b.stage_id)).id;
   add('UPDATE stages SET started_at=CURRENT_TIMESTAMP WHERE id=?',entity);
   break;
 case '/api/shipment-issue':
   await exists('orders',b.order_id);
   await exists('order_items',b.item_id);
   add('INSERT INTO shipment_issues(id,order_id,item_id,quantity,description) VALUES(?,?,?,?,?)',
     entity,b.order_id,b.item_id,integer(b.quantity,'damaged quantity',1,10000),str(b.description,'damage description',1000));
   break;
 case '/api/replacement':{
   const issue=await exists('shipment_issues',b.issue_id);
   const source=await exists('orders',issue.order_id),line=await exists('order_items',issue.item_id);
   if(issue.replacement_id)bad('Replacement already created for this damage report');
   await writeDraft({customer_id:source.customer_id,source:source.source,dispatch_date:b.dispatch_date,
     notes:'Replacement for order #'+source.number,items:[{product_id:line.product_id,variant_id:line.variant_id,
     quantity:issue.quantity,price:0,notes:line.notes,supply:b.supply??'make'}]},entity,false,{exists,all,add,founders:founders(env,actor)});
   add('UPDATE shipment_issues SET replacement_id=? WHERE id=?',entity,issue.id);
   break;
 }
 case '/api/bulk-orders':{
   const target=one(b.status,['confirmed','cancelled'],'bulk action');
   if(!Array.isArray(b.orders)||!b.orders.length||b.orders.length>8)bad('Select one to eight orders');
   const seen=new Set();
   for(const row of b.orders){
     const order=await exists('orders',row?.id);
     if(seen.has(order.id))bad('Order selected twice');
     seen.add(order.id);
     const expected=one(row.status,target==='confirmed'?['draft']:['draft','confirmed'],'starting status');
     add('UPDATE orders SET status=CASE WHEN status=? THEN ? ELSE status END WHERE id=?',expected,target,order.id);
     add('INSERT INTO bulk_order_changes(request_id,order_id,prior_status,next_status) VALUES(?,?,?,?)',key,order.id,expected,target);
   }
   break;
 }
 case '/api/order-status':{const order=await exists('orders',b.order_id);entity=order.id;const status=one(b.status,['confirmed','dispatched','delivered','cancelled'],'status');if(order.status===status)bad('Order already in this status');const tracking=status==='dispatched'?str(b.tracking??'','tracking',200,false):order.tracking;if(status==='dispatched'&&!tracking)bad('Enter tracking number or hand delivery reference');add('UPDATE orders SET status=?,tracking=? WHERE id=?',status,tracking,entity);if(status==='dispatched')add('UPDATE shipments SET carrier=? WHERE order_id=?',str(b.carrier??'','carrier',100,false),entity);break;}
 case '/api/stages':{const stage=await exists('stages',b.stage_id);if(stage.status==='done')bad('Stage already complete');entity=stage.id;add("UPDATE stages SET status='done',active_minutes=?,completed_at=CURRENT_TIMESTAMP,completed_by=? WHERE id=?",integer(b.active_minutes??0,'minutes',0,100000),actor,entity);break;}
 case '/api/consume':{const reservation=await exists('reservations',b.reservation_id);if(reservation.status!=='active')bad('Reservation already settled');entity=reservation.id;add("UPDATE reservations SET status='consumed',actual_quantity=? WHERE id=?",integer(b.actual_quantity,'actual quantity'),entity);break;}
 case '/api/payments':{const o=await exists('orders',b.order_id);const amount=integer(b.amount,'amount',-1000000000);if(!amount)bad('Amount cannot be zero');add('INSERT INTO payments(id,order_id,amount,method,note) VALUES(?,?,?,?,?)',entity,o.id,amount,one(b.method,['UPI','Cash','Bank transfer','Card','Other'],'method'),str(b.note??'','note',1000,false));break;}
 case '/api/reimbursements':{
   const kind=one(b.kind,['expense','purchase'],'claim type');
   add('INSERT INTO reimbursements(id,expense_id,purchase_id,amount,paid_date,reference) VALUES(?,?,?,?,?,?)',
     entity,kind==='expense'?uuid(b.claim_id):null,kind==='purchase'?uuid(b.claim_id):null,
     integer(b.amount,'reimbursement amount',1),date(b.paid_date),str(b.reference,'payment reference',300));
   break;
 }
 case '/api/expenses':add('INSERT INTO expenses(id,description,category,amount,paid_by,expense_date) VALUES(?,?,?,?,?,?)',entity,str(b.description,'description'),str(b.category,'category',100),integer(b.amount,'amount',1),str(b.paid_by,'paid by',200),date(b.expense_date));break;
 case '/api/tasks':add('INSERT INTO tasks(id,title,due_date,assignee,customer_id) VALUES(?,?,?,?,?)',entity,str(b.title,'title'),date(b.due_date),one(b.assignee??'',['',...founders(env,actor)],'assignee'),b.customer_id?uuid(b.customer_id):null);break;
 case '/api/task-done':{const task=await exists('tasks',b.task_id);entity=task.id;add('UPDATE tasks SET done=? WHERE id=?',b.done===true?1:0,entity);break;}
 default:return res({error:'Not found'},404);
 }
 add('INSERT INTO audit_logs(id,actor,action,entity_id,request_hash) VALUES(?,?,?,?,?)',key,actor,path,entity,hash);
 await db.batch(statements);
 return res({id:entity},201);
  }catch(e){if(key && hash){try{const saved=await q('SELECT * FROM audit_logs WHERE id=?',key).first();if(saved)return replay(saved);}catch{/* Service failure also prevents the replay lookup. */}}const [message,status]=publicFailure(e);return res({error:message},status);}
}
export default {async fetch(req,env){const actor=await authenticate(req,env);return handle(req,env,actor);}};
