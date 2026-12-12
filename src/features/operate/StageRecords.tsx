import {useState} from 'react';
import {Form,Modal,choices} from '../../components/ui';
import type {Row,State} from '../../lib/api';
import type {Mutate} from './Orders';

export function StageRecords({s,stage,open,save}:{s:State;stage:Row;open:boolean;save:Mutate}){
  const [form,setForm]=useState(''),[error,setError]=useState('');
  const checks=s.stage_checklist.filter(r=>r.stage_id===stage.id),records=s.stage_records.filter(r=>r.stage_id===stage.id);
  async function action(path:string,body:object){try{setError('');await save(path,body)}catch(e){setError((e as Error).message)}}
  return <details><summary>{stage.name} work log</summary>
    <p>{stage.assignee||'Unassigned'} · Estimated {stage.estimate_minutes} min · Additional labour {records.reduce((n,r)=>n+r.active_minutes,0)} min</p>
    {checks.map(c=><label key={c.id} className="list-row"><span>{c.description}</span><input type="checkbox" checked={!!c.done} disabled={!open}
      onChange={e=>action('stage-check-done',{check_id:c.id,done:e.target.checked})}/></label>)}
    {records.map(r=><div key={r.id} className="list-row"><div><b>{r.kind}</b> {r.note}<small>{r.actor} · {r.active_minutes} min</small></div>
      {r.kind!=='note'&&(r.resolved_at?<small>Resolved</small>:open&&<button className="text-btn" onClick={()=>action('stage-resolve',{record_id:r.id})}>Resolve</button>)}</div>)}
    {open&&<div className="actions">{['Assign founder','Add checklist item','Add work record'].map(label=><button key={label} className="text-btn" onClick={()=>setForm(label)}>{label}</button>)}</div>}
    {error&&<p className="error" role="alert">{error}</p>}
    {form&&<Modal title={form} onClose={()=>setForm('')}><Form fields={form==='Assign founder'?[
      {name:'assignee',label:'Founder',options:choices(s.founders),default:stage.assignee,optional:true}
    ]:form==='Add checklist item'?[{name:'description',label:'Checklist item'}]:[
      {name:'kind',label:'Type',options:choices(['note','rework','rejection']),default:'note'},
      {name:'note',label:'Work performed or issue',type:'textarea'},
      {name:'active_minutes',label:'Additional labour minutes',type:'number',min:0,default:'0'}
    ]} onSubmit={async v=>{
      const path=form==='Assign founder'?'stage-assign':form==='Add checklist item'?'stage-check':'stage-note';
      await save(path,{...v,active_minutes:Number(v.active_minutes??0),stage_id:stage.id});setForm('');
    }}/></Modal>}
  </details>;
}
