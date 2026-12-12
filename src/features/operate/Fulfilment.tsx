import {useState} from 'react';
import {Form,Modal,Panel,Table} from '../../components/ui';
import {istDate,orderNo,today,type Row,type State} from '../../lib/api';
import type {Mutate} from './Orders';

export function Fulfilment({s,order,save,openOrder}:{s:State;order:Row;save:Mutate;openOrder:(id:string)=>void}){
  const [form,setForm]=useState(''),shipment=s.shipments.find(x=>x.order_id===order.id);
  const reports=s.shipment_issues.filter(x=>x.order_id===order.id),items=s.order_items.filter(x=>x.order_id===order.id);
  const replacementFor=s.shipment_issues.find(x=>x.replacement_id===order.id);
  const events=[
    ...s.order_transitions.filter(t=>t.order_id===order.id).map(t=>({time:t.created_at,label:t.status})),
    ...s.payments.filter(p=>p.order_id===order.id).map(p=>({time:p.created_at,label:p.amount>0?'Payment received':'Refund recorded'})),
    ...s.stages.filter(st=>st.completed_at&&items.some(i=>i.id===st.item_id)).map(st=>({time:st.completed_at,label:items.find(i=>i.id===st.item_id)?.name+' · '+st.name})),
    ...reports.map(r=>({time:r.created_at,label:'Damage reported'}))
  ].sort((a,b)=>a.time.localeCompare(b.time));
  return <>
    {replacementFor&&<button className="text-btn" onClick={()=>openOrder(replacementFor.order_id)}>View original order</button>}
    <details><summary>Order timeline ({events.length})</summary><Table headers={['Date (IST)','Event']} rows={events.map(e=>[istDate(e.time),e.label])}/></details>
    {shipment&&<Panel title="Shipment" action={<button className="text-btn" onClick={()=>setForm('damage')}>Report damage</button>}>
      <p>{shipment.carrier} {shipment.reference}</p>
      {shipment.dispatched_at&&<p>Dispatched {istDate(shipment.dispatched_at)}</p>}
      {shipment.delivered_at&&<p>Delivered {istDate(shipment.delivered_at)}</p>}
      {reports.length>0&&<Table headers={['Item','Damaged','Report','Replacement']} rows={reports.map(r=>[
        items.find(i=>i.id===r.item_id)?.name,r.quantity,r.description,r.replacement_id
          ?<button className="text-btn" onClick={()=>openOrder(r.replacement_id)}>{orderNo(s.orders.find(o=>o.id===r.replacement_id)!)}</button>
          :<button className="text-btn" onClick={()=>setForm(r.id)}>Create replacement</button>
      ])}/>}
    </Panel>}
    {form&&<Modal title={form==='damage'?'Report damaged shipment':'Create a zero-charge replacement'} onClose={()=>setForm('')}>
      {form==='damage'?<Form fields={[
        {name:'item_id',label:'Shipped item',options:items.map(i=>({value:i.id,label:[i.name,i.variant_name,i.notes].filter(Boolean).join(' · ')}))},
        {name:'quantity',label:'Damaged pieces',type:'number',min:1,default:'1'},{name:'description',label:'Damage description',type:'textarea'}
      ]} onSubmit={async v=>{await save('shipment-issue',{...v,quantity:Number(v.quantity),order_id:order.id});setForm('')}}/>
      :<Form fields={[
        {name:'dispatch_date',label:'Replacement dispatch date',type:'date',default:today()},
        {name:'supply',label:'Stock source',default:'make',options:[{value:'make',label:'Make for this order'},{value:'stock',label:'Allocate finished stock'}]}
      ]} label="Create replacement draft" onSubmit={async v=>{await save('replacement',{issue_id:form,...v});setForm('')}}/>}
    </Modal>}
  </>;
}
