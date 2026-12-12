import {Photos} from '../../components/Photos';
import { useState } from 'react';
import { Form, Modal, Panel, Table } from '../../components/ui';
import { money, paise, type Row, type State } from '../../lib/api';
import type { Mutate } from '../operate/Orders';

type Step = {name:string; estimate_minutes:number; wait_minutes:number};

function TemplateEditor({steps, onSave}:{steps:Step[];onSave:(steps:Step[])=>Promise<void>}) {
  const [rows,setRows] = useState(steps);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const change = (i:number, patch:Partial<Step>) =>
    setRows(rows.map((row,index) => index === i ? {...row,...patch} : row));
  return <form className="form" onSubmit={async event => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {await onSave(rows)} catch(e) {setError((e as Error).message)} finally {setBusy(false)}
  }}>
    <p>New order lines use this sequence. Quality inspection and packaging follow the last making stage.</p>
    {rows.map((step,i)=><fieldset className="item-form" key={i}>
      <legend>Stage {i+1}</legend>
      <label>Name<input required maxLength={100} value={step.name} onChange={e=>change(i,{name:e.target.value})}/></label>
      <div className="form-grid">
        <label>Estimated active minutes<input required type="number" min={0} max={100000} value={step.estimate_minutes} onChange={e=>change(i,{estimate_minutes:e.target.valueAsNumber || 0})}/></label>
        <label>Waiting minutes<input required type="number" min={0} max={100000} value={step.wait_minutes} onChange={e=>change(i,{wait_minutes:e.target.valueAsNumber || 0})}/></label>
      </div>
      <div className="actions">
        <button type="button" className="text-btn" disabled={!i} onClick={()=>{const next=rows.slice();[next[i-1],next[i]]=[next[i],next[i-1]];setRows(next)}}>Move up</button>
        <button type="button" className="text-btn" onClick={()=>setRows(rows.filter((_,j)=>j!==i))}>Remove</button>
      </div>
    </fieldset>)}
    <button type="button" className="secondary" disabled={rows.length>=30} onClick={()=>setRows([...rows,{name:'',estimate_minutes:0,wait_minutes:0}])}>Add making stage</button>
    {error&&<p role="alert" className="error">{error}</p>}
    <button className="primary" disabled={busy}>Save workflow version</button>
  </form>;
}

export function ProductSetup({s,product,save,close}:{s:State;product:Row;save:Mutate;close:()=>void}) {
  const [editor,setEditor] = useState<'variant'|'workflow'|null>(null);
  const latest = s.workflow_templates.filter(t=>t.product_id===product.id).sort((a,b)=>b.version-a.version)[0];
  const steps: Step[] = latest
    ? s.workflow_steps.filter(st=>st.template_id===latest.id).sort((a,b)=>a.position-b.position).map(st=>({name:st.name,estimate_minutes:st.estimate_minutes,wait_minutes:st.wait_minutes}))
    : s.standard_workflows[product.category].map(name=>({name,estimate_minutes:0,wait_minutes:0}));
  return <Modal title={product.name} onClose={close}>
    {editor==='variant'?<Form fields={[
      {name:'name',label:'Variant name'},{name:'sku',label:'Variant SKU'},
      {name:'price',label:'Variant price (₹)',type:'number',min:0,default:String(product.price/100),step:'0.01'}
    ]} onSubmit={async v=>{await save('variants',{...v,product_id:product.id,price:paise(v.price)});setEditor(null)}} label="Save variant"/>
    :editor==='workflow'?<TemplateEditor steps={steps.slice(0,-2)} onSave={async rows=>{
      await save('templates',{product_id:product.id,base_version:latest?.version??0,steps:rows});setEditor(null);
    }}/>
    :<><Panel title="Product variants" action={<button className="text-btn" onClick={()=>setEditor('variant')}>Add variant</button>}>
      <Table headers={['Variant','SKU','Price']} rows={s.product_variants.filter(v=>v.product_id===product.id).map(v=>[v.name,v.sku,money(v.price)])}/>
    </Panel><Panel title={latest?'Workflow version '+latest.version:'Standard workflow'} action={<button className="text-btn" onClick={()=>setEditor('workflow')}>Edit workflow</button>}>
      <Table headers={['Stage','Active estimate (min)','Waiting (min)']} rows={steps.map(st=>[st.name,st.estimate_minutes,st.wait_minutes])}/>
    </Panel><Photos s={s} owner="product" ownerId={product.id} save={save} label="Product photographs"/></>}
  </Modal>;
}
