import {useState} from 'react';
import {Modal} from '../../components/ui';
import {orderNo,type State} from '../../lib/api';
import type {Mutate} from './Orders';

export function ProductionBatch({s,save,close}:{s:State;save:Mutate;close:()=>void}){
  const [minutes,setMinutes]=useState<Record<string,string>>({}),[name,setName]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  const rows=s.order_items.flatMap(item=>{
    const order=s.orders.find(o=>o.id===item.order_id&&o.status==='confirmed');
    const stage=s.stages.filter(st=>st.item_id===item.id&&st.status==='pending').sort((a,b)=>a.position-b.position)[0];
    return order&&stage?[{order,item,stage}]:[];
  });
  return <Modal title="Record batch production" onClose={close}><form className="form" onSubmit={async e=>{
    e.preventDefault();setBusy(true);setError('');
    try{
      await save('production-batch',{name,stages:Object.entries(minutes).map(([stage_id,value])=>({stage_id,active_minutes:Number(value)}))});
      close();
    }catch(e){setError((e as Error).message)}finally{setBusy(false)}
  }}><label>Batch name<input value={name} onChange={e=>setName(e.target.value)} required/></label>
    <p>Select stages worked together and allocate the active minutes spent on each.</p>
    {rows.map(({stage,item,order})=><div className="item-form" key={stage.id}>
      <label><span><input type="checkbox" checked={stage.id in minutes} onChange={e=>{
        const updated={...minutes};if(e.target.checked)updated[stage.id]='0';else delete updated[stage.id];setMinutes(updated)
      }}/> {orderNo(order)} · {item.name} · {stage.name}</span></label>
      {stage.id in minutes&&<label>Allocated minutes<input type="number" min={0} max={100000} required value={minutes[stage.id]} onChange={e=>setMinutes({...minutes,[stage.id]:e.target.value})}/></label>}
    </div>)}
    {!!Object.keys(minutes).length&&<p>Total active labour {Object.values(minutes).reduce((n,v)=>n+Number(v),0)} min</p>}
    {error&&<p role="alert" className="error">{error}</p>}
    <button className="primary" disabled={busy||Object.keys(minutes).length<2||Object.keys(minutes).length>12}>Complete selected stages</button>
  </form></Modal>;
}
