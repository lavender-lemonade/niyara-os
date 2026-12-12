import {useState} from 'react';
import {Badge,Empty,Modal,Panel} from '../../components/ui';
import {money,orderNo,today,istDate,type State} from '../../lib/api';
import type {Mutate} from './Orders';

const titles={dispatch:'Upcoming dispatches',tasks:'My due tasks',queue:'Production queue',stock:'Low stock',activity:'Recent activity',calendar:'Monthly agenda'};
type Widget=keyof typeof titles;
type Layout={widget:Widget;visible:boolean;expanded:boolean};

function LayoutEditor({name,initial,submit}:{name:string;initial:Layout[];submit:(name:string,rows:Layout[])=>Promise<void>}){
  const [display,setDisplay]=useState(name),[rows,setRows]=useState(initial),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  function toggle(index:number,field:'expanded'|'visible'){
    setRows(rows.map((r,i)=>i===index?{...r,[field]:!r[field]}:r));
  }
  return <form className="form" onSubmit={async e=>{
    e.preventDefault();setBusy(true);setError('');
    try{await submit(display,rows)}catch(e){setError((e as Error).message)}finally{setBusy(false)}
  }}>
    <label>Your display name<input value={display} onChange={e=>setDisplay(e.target.value)} maxLength={80} required/></label>
    {rows.map((r,i)=><fieldset key={r.widget} className="item-form"><legend>{titles[r.widget]}</legend>
      <div className="actions">
        <label><input type="checkbox" checked={r.visible} onChange={()=>toggle(i,'visible')}/> Show</label>
        <label><input type="checkbox" checked={r.expanded} onChange={()=>toggle(i,'expanded')}/> Full width</label>
        <button type="button" className="text-btn" disabled={i===0} onClick={()=>{
          const updated=rows.slice();[updated[i-1],updated[i]]=[updated[i],updated[i-1]];setRows(updated)
        }}>Move up</button>
      </div></fieldset>)}
    {error&&<p role="alert" className="error">{error}</p>}
    <button className="primary" disabled={busy}>Save dashboard</button>
  </form>;
}

export function Dashboard({s,go,openOrder,save}:{s:State;go:(page:string)=>void;openOrder:(id:string)=>void;save:Mutate}){
  const day=today(),month=day.slice(0,7);
  const [editing,setEditing]=useState(false),[agendaMonth,setAgendaMonth]=useState(month);
  const profile=s.founder_profiles.find(p=>p.email===s.actor),name=profile?.display_name??s.actor;
  const saved=s.dashboard_widgets.filter(w=>w.founder===s.actor).sort((a,b)=>a.position-b.position);
  const layout:Layout[]=saved.length?saved.map(r=>({widget:r.widget,visible:!!r.visible,expanded:!!r.expanded})):
    (Object.keys(titles) as Widget[]).map(widget=>({widget,visible:true,expanded:false}));
  const active=s.order_totals.filter(o=>['draft','confirmed'].includes(o.status)).sort((a,b)=>a.dispatch_date.localeCompare(b.dispatch_date));
  const received=s.payments.filter(p=>istDate(p.created_at).startsWith(month)).reduce((a,p)=>a+p.amount,0);
  const expenses=s.expenses.filter(e=>e.expense_date.startsWith(month)).reduce((a,e)=>a+e.amount,0);
  const due=s.order_totals.filter(o=>o.status!=='cancelled').reduce((a,o)=>a+o.total-o.paid,0);
  const tasks=s.tasks.filter(t=>!t.done&&t.due_date<=day&&(!t.assignee||t.assignee===s.actor||t.assignee===name||t.assignee==='Both')).sort((a,b)=>a.due_date.localeCompare(b.due_date));
  const queue=s.order_items.flatMap(item=>{
    const order=active.find(o=>o.id===item.order_id&&o.status==='confirmed'&&(!o.assignee||o.assignee===s.actor));
    const next=s.stages.filter(st=>st.item_id===item.id&&st.status==='pending').sort((a,b)=>a.position-b.position)[0];
    return order&&next?[{order,item,next}]:[];
  });
  const low=s.inventory.filter(m=>m.physical-m.reserved<=m.threshold);
  const agenda=[...active.map(o=>({id:o.id,date:o.dispatch_date,title:'Dispatch '+orderNo(o),open:()=>openOrder(o.id)})),
    ...s.tasks.filter(t=>!t.done).map(t=>({id:t.id,date:t.due_date,title:t.title,open:()=>go('Tasks')}))]
    .filter(r=>r.date.startsWith(agendaMonth)).sort((a,b)=>a.date.localeCompare(b.date));
  const panels={
    dispatch:active.length?active.slice(0,8).map(o=><button className="list-row" key={o.id} onClick={()=>openOrder(o.id)}><div><b>{orderNo(o)}</b><small>{s.customers.find(c=>c.id===o.customer_id)?.name}</small></div><div><Badge value={o.status}/><small>{o.dispatch_date}</small></div></button>):<Empty>No upcoming dispatches.</Empty>,
    tasks:tasks.length?tasks.map(t=><button className="list-row" key={t.id} onClick={()=>go('Tasks')}>{t.title}<small>{t.due_date}</small></button>):<Empty>No personal or shared tasks due today.</Empty>,
    queue:queue.length?queue.map(({order,item,next})=><button className="list-row" key={item.id} onClick={()=>openOrder(order.id)}><span>{item.name} × {item.quantity}</span><small>{next.name}</small></button>):<Empty>No stages awaiting work.</Empty>,
    stock:low.length?low.map(m=><button className="list-row" key={m.id} onClick={()=>go('Botanical inventory')}>{m.name}<small>{m.physical-m.reserved} {m.unit} available</small></button>):<Empty>All materials are above their reorder level.</Empty>,
    activity:s.audit_logs.length?[...s.audit_logs].reverse().sort((a,b)=>b.created_at.localeCompare(a.created_at)).slice(0,8).map(a=><div className="list-row" key={a.id}><span>{a.action.slice(5).replaceAll('-',' ')}</span><small>{istDate(a.created_at)}</small></div>):<Empty>No activity recorded.</Empty>,
    calendar:<><label>Month <input aria-label="Agenda month" type="month" value={agendaMonth} onChange={e=>setAgendaMonth(e.target.value)}/></label>{agenda.length?agenda.map(r=><button key={r.id} className="list-row" onClick={r.open}>{r.title}<small>{r.date}</small></button>):<Empty>No dispatches or tasks in this month.</Empty>}</>
  };
  return <><div className="toolbar"><h2>{name}’s dashboard</h2><button className="secondary" onClick={()=>setEditing(true)}>Customise dashboard</button></div>
    <div className="metrics">{[['Open orders',active.length,active.filter(o=>o.dispatch_date<day).length+' overdue'],['Payments this month',money(received),'Net of refunds'],['Recorded expenses',money(expenses),'This month'],['Outstanding payments',money(due),'Active and delivered orders']].map(([label,value,note])=><div className="metric" key={label}><span>{label}</span><strong>{value}</strong><small>{note}</small></div>)}</div>
    <div className="dash-grid">{layout.filter(w=>w.visible).map(w=><div key={w.widget} style={w.expanded?{gridColumn:'1 / -1'}:undefined}><Panel title={titles[w.widget]}>{panels[w.widget]}</Panel></div>)}</div>
    {editing&&<Modal title="Customise dashboard" onClose={()=>setEditing(false)}><LayoutEditor initial={layout} name={name} submit={async(display_name,widgets)=>{
      await save('dashboard',{display_name,widgets,revision:profile?.revision??0});setEditing(false)
    }}/></Modal>}
  </>;
}
