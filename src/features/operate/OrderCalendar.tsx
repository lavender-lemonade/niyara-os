import {useState} from 'react';
import {orderNo,today,type Row} from '../../lib/api';

export function OrderCalendar({orders,select}:{orders:Row[];select:(id:string)=>void}){
  const [month,setMonth]=useState(today().slice(0,7));
  const first=new Date(month+'-01T00:00:00Z');
  const days=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).getUTCDate();
  return <section className="panel"><label>Dispatch month <input type="month" value={month} onChange={e=>{if(e.target.value)setMonth(e.target.value)}}/></label>
    <div className="order-calendar">
      {['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(day=><b key={day}>{day}</b>)}
      {Array.from({length:(first.getUTCDay()+6)%7},(_,i)=><div aria-hidden="true" key={'space'+i}/>)}
      {Array.from({length:days},(_,i)=>{
        const date=month+'-'+String(i+1).padStart(2,'0');
        return <div key={date}><time dateTime={date}>{i+1}</time>{orders.filter(o=>o.dispatch_date===date).map(o=>
          <button key={o.id} className="text-btn" onClick={()=>select(o.id)} aria-label={orderNo(o)+' dispatch '+date}>{orderNo(o)}</button>)}</div>
      })}
    </div>
  </section>;
}
