import {useState} from 'react';
import {Panel,Table,Form,Modal} from '../../components/ui';
import type {State} from '../../lib/api';
import type {Mutate} from '../operate/Orders';

export function FinishedInventory({s,save}:{s:State;save:Mutate}) {
  const [open,setOpen]=useState(false);
  const catalogue=s.products.flatMap(p=>[
    {value:p.id,label:p.name,product:p.id,variant:null as string|null},
    ...s.product_variants.filter(v=>v.product_id===p.id).map(v=>({value:v.id,label:p.name+' · '+v.name,product:p.id,variant:v.id}))
  ]);
  return <Panel title="Finished goods" action={<button className="text-btn" onClick={()=>setOpen(true)}>Record stock adjustment</button>}>
    <Table headers={['Product','Physical','Reserved','Available']} rows={s.finished_balances.map(b=>[
      catalogue.find(p=>p.value===(b.variant_id??b.product_id))?.label,b.physical,b.reserved,b.available
    ])}/>
    {open&&<Modal title="Adjust finished stock" onClose={()=>setOpen(false)}><Form fields={[
      {name:'selection',label:'Product and variant',options:catalogue},
      {name:'quantity',label:'Quantity change (pieces)',type:'number'},
      {name:'note',label:'Reason',type:'textarea'}
    ]} onSubmit={async v=>{
      const item=catalogue.find(p=>p.value===v.selection)!;
      await save('finished-stock',{product_id:item.product,variant_id:item.variant,quantity:Number(v.quantity),note:v.note});
      setOpen(false);
    }}/></Modal>}
  </Panel>;
}
