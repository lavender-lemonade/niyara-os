import {useState} from 'react';
import {Form,Panel,Table,type Field} from '../../components/ui';
import {money,paise,istDate,type State,type Row} from '../../lib/api';
import type {Mutate} from '../operate/Orders';

export function ProductCosting({s,product,save}:{s:State;product:Row;save:Mutate}){
  const [editing,setEditing]=useState(false);
  const history=s.cost_quotes.filter(q=>q.product_id===product.id).reverse().sort((a,b)=>b.created_at.localeCompare(a.created_at));
  const previous=history[0];
  const recipe=s.recipes.filter(r=>r.product_id===product.id);
  let materialEstimate:number|null=recipe.length?0:null;
  for(const r of recipe){
    const purchases=s.material_batches.filter(b=>b.material_id===r.material_id&&b.total_cost!=null)
      .reverse().sort((a,b)=>b.created_at.localeCompare(a.created_at));
    if(!purchases.length){materialEstimate=null;break}
    materialEstimate!+=Number((BigInt(r.quantity)*BigInt(purchases[0].total_cost)+BigInt(purchases[0].received_quantity)-1n)/BigInt(purchases[0].received_quantity));
  }
  const currency=(name:string,label:string):Field=>({name,label,type:'number',min:0,step:'0.01',
    default:name==='materials'&&materialEstimate!==null?String(materialEstimate/100):previous?String(previous[name]/100):undefined});
  const percent=(name:string,label:string):Field=>({name,label,type:'number',min:0,step:'0.01',default:previous?String(previous[name]/100):undefined});
  return <Panel title="Pricing estimates" action={<button className="text-btn" onClick={()=>setEditing(!editing)}>{editing?'Close calculator':'New estimate'}</button>}>
    {editing&&<><p>Enter costs per finished piece. {materialEstimate!==null?'The material estimate uses recipe quantities and the latest costed receipts.':'Enter a material estimate from your cost records.'}</p>
      <Form fields={[
        currency('materials','Materials (₹)'),percent('wastage_bps','Material wastage allowance (%)'),currency('packaging','Packaging (₹)'),
        {name:'labour_minutes',label:'Active labour minutes',type:'number',min:0,default:previous?String(previous.labour_minutes):undefined},
        currency('hourly_rate','Founder labour rate (₹ per hour)'),currency('overhead','Allocated overhead (₹)'),
        currency('shipping_subsidy','Shipping subsidy (₹)'),percent('fee_bps','Processing fee (% of price)'),percent('margin_bps','Desired margin (% of price)'),
        {name:'note',label:'Cost basis and assumptions',type:'textarea'}
      ]} label="Calculate and save estimate" onSubmit={async values=>{
        const body:Record<string,unknown>={product_id:product.id,note:values.note};
        for(const key of ['materials','packaging','hourly_rate','overhead','shipping_subsidy','wastage_bps','fee_bps','margin_bps'])body[key]=paise(values[key]);
        body.labour_minutes=Number(values.labour_minutes);
        await save('cost-quotes',body);setEditing(false)
      }}/></>}
    {history.map(q=>{
      const gain=q.suggested_price-q.estimated_fee-q.unit_cost;
      return <details key={q.id}><summary>{istDate(q.created_at)} · Suggested {money(q.suggested_price)}</summary>
        <Table headers={['Estimate per piece','Amount']} rows={[
          ['Cost including imputed labour',money(q.unit_cost)],['Estimated processing fee',money(q.estimated_fee)],['Estimated surplus',money(gain)],
          ['Margin (surplus ÷ selling price)',q.suggested_price?(gain*100/q.suggested_price).toFixed(2)+'%':'—'],
          ['Markup after fees (surplus ÷ cost)',q.unit_cost?(gain*100/q.unit_cost).toFixed(2)+'%':'—']
        ]}/><p>{q.note}</p>
        <p>{s.quote_recipe.filter(r=>r.quote_id===q.id).map(r=>r.material_name+' '+r.quantity+' '+r.unit).join(', ')}</p>
      </details>
    })}
  </Panel>;
}
