import {useState} from 'react';
import {Modal} from '../../components/ui';
import {orderNo,type Row} from '../../lib/api';
import type {Mutate} from './Orders';

export function BulkOrders({orders,save,close}:{orders:Row[];save:Mutate;close:()=>void}){
  const [target,setTarget]=useState('confirmed'),[selected,setSelected]=useState<string[]>([]),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  const eligible=orders.filter(o=>o.status==='draft'||(target==='cancelled'&&o.status==='confirmed'));
  return <Modal title="Update orders" onClose={close}><form className="form" onSubmit={async e=>{
    e.preventDefault();
    setBusy(true);setError('');
    try{await save('bulk-orders',{status:target,orders:selected.map(id=>({id,status:eligible.find(o=>o.id===id)?.status}))});close()}
    catch(e){setError((e as Error).message)}finally{setBusy(false)}
  }}><label>Action<select value={target} onChange={e=>{setTarget(e.target.value);setSelected([])}}>
    <option value="confirmed">Confirm and reserve</option><option value="cancelled">Cancel and release unused stock</option>
  </select></label><p>Select up to eight orders. All selected orders must be eligible for this action.</p>
  {eligible.map(o=><label key={o.id}><span><input type="checkbox" checked={selected.includes(o.id)} disabled={!selected.includes(o.id)&&selected.length>=8} onChange={e=>setSelected(e.target.checked?[...selected,o.id]:selected.filter(id=>id!==o.id))}/> {orderNo(o)} · {o.status}</span></label>)}
  {error&&<p className="error" role="alert">{error}</p>}<button className="primary" disabled={busy||!selected.length}>{target==='confirmed'?'Confirm':'Cancel'} {selected.length} orders</button>
  </form></Modal>;
}
