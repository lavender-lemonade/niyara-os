import {useState} from 'react';
import {Panel,Table,Form,Modal,choices} from '../../components/ui';
import {money,today,orderNo,type State,type Row} from '../../lib/api';
import type {Mutate} from '../operate/Orders';

export function Customers({s,save,add,selected,select,openOrder}:{s:State;save:Mutate;add:()=>void;selected:string;select:(id:string)=>void;openOrder:(id:string)=>void}){
  const [query,setQuery]=useState(''),[editor,setEditor]=useState<'edit'|'note'|'followup'|null>(null);
  const c=s.customers.find(c=>c.id===selected);
  const history=(id:string)=>s.order_totals.filter(o=>o.customer_id===id);
  const orderCount=(rows:Row[])=>rows.filter(o=>o.status!=='cancelled').length;
  const receipts=(rows:Row[])=>rows.reduce((n,o)=>n+o.paid,0);
  const close=()=>{setEditor(null);select('')};
  return <><div className="toolbar">
    <input aria-label="Search customers" placeholder="Name, email or phone" value={query} onChange={e=>setQuery(e.target.value)}/>
    <button className="primary" onClick={add}>+ Customer</button>
  </div><Panel title="Customer directory"><Table headers={['Customer','Contact','Orders','Net payments','Marketing consent']} rows={
    s.customers.filter(c=>[c.name,c.email,c.phone].some(v=>v.toLowerCase().includes(query.trim().toLowerCase()))).map(c=>{
      const orders=history(c.id);
      return [<button className="text-btn" onClick={()=>select(c.id)}>{c.name}</button>,c.phone||c.email||'—',orderCount(orders),money(receipts(orders)),c.consent?'Yes':'No'];
    })
  }/></Panel>{c&&<Modal title={c.name} onClose={close}>
    {editor==='edit'?<Form fields={[
      {name:'name',label:'Full name',default:c.name},{name:'phone',label:'Phone',default:c.phone,optional:true},
      {name:'email',label:'Email',default:c.email,optional:true,type:'email'},
      {name:'address',label:'Delivery address',default:c.address,optional:true,type:'textarea'},
      {name:'consent',label:'Marketing consent',options:choices(['No','Yes']),default:c.consent?'Yes':'No'}
    ]} onSubmit={async v=>{await save('customer-edit',{...v,customer_id:c.id,revision:c.revision,consent:v.consent==='Yes'});setEditor(null)}}/>
    :editor==='note'?<Form fields={[
      {name:'kind',label:'Type',options:choices(['Preference','Communication','Feedback'])},
      {name:'order_id',label:'Related order',optional:true,options:history(c.id).map(o=>({value:o.id,label:orderNo(o)}))},
      {name:'note',label:'Note',type:'textarea'}
    ]} onSubmit={async v=>{await save('customer-notes',{...v,customer_id:c.id});setEditor(null)}}/>
    :editor==='followup'?<Form fields={[
      {name:'title',label:'Follow-up task',default:'Follow up with '+c.name},{name:'due_date',label:'Due date',type:'date',default:today()}
    ]} onSubmit={async v=>{await save('tasks',{...v,customer_id:c.id,assignee:s.actor});setEditor(null)}}/>
    :<><p>{[c.phone,c.email,c.address].filter(Boolean).join(' · ')||'No contact details recorded.'}</p>
      <div className="actions"><button className="secondary" onClick={()=>setEditor('edit')}>Edit profile</button>
        <button className="secondary" onClick={()=>setEditor('note')}>Add note</button>
        <button className="secondary" onClick={()=>setEditor('followup')}>Schedule follow-up</button></div>
      <Panel title="Order history"><Table headers={['Order','Status','Net paid','Customisation']} rows={history(c.id).map(o=>[
        <button className="text-btn" onClick={()=>openOrder(o.id)}>{orderNo(o)}</button>,o.status,money(o.paid),
        s.order_items.filter(i=>i.order_id===o.id&&i.notes).map(i=>i.name+' · '+i.notes).join(', ')||'—'
      ])}/></Panel>
      <Panel title="Preferences and communications"><Table headers={['Type','Note','Recorded by']} rows={s.customer_notes.filter(n=>n.customer_id===c.id).map(n=>[n.kind,n.note,n.actor])}/></Panel>
      <Panel title="Follow-ups"><Table headers={['Task','Due','Status']} rows={s.tasks.filter(t=>t.customer_id===c.id||t.id.startsWith('followup:')&&history(c.id).some(o=>o.id===t.order_id)).map(t=>[t.title,t.due_date,t.done?'Done':'Open'])}/></Panel>
    </>}
  </Modal>}</>;
}
