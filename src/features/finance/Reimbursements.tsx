import {useState} from 'react';
import {Panel,Table,Form,Modal} from '../../components/ui';
import {money,paise,today,type State,type Row} from '../../lib/api';
import type {Mutate} from '../operate/Orders';

export function Reimbursements({s,save}:{s:State;save:Mutate}){
  const [claim,setClaim]=useState<Row|null>(null);
  return <Panel title="Outstanding reimbursements">
    <Table headers={['Paid by','Purchase or expense','Incurred','Outstanding','Action']} rows={
      s.reimbursement_claims.filter(c=>c.amount>c.reimbursed).map(c=>[c.paid_by,c.description,c.incurred_date,
        money(c.amount-c.reimbursed),<button className="text-btn" onClick={()=>setClaim(c)}>Record reimbursement</button>])
    }/>
    {claim&&<Modal title={'Reimburse '+claim.paid_by} onClose={()=>setClaim(null)}>
      <p>{claim.description} · {money(claim.amount-claim.reimbursed)} outstanding</p>
      <Form fields={[
        {name:'amount',label:'Amount paid from the business account (₹)',type:'number',min:0.01,step:'0.01',default:String((claim.amount-claim.reimbursed)/100)},
        {name:'paid_date',label:'Payment date',type:'date',default:today()},
        {name:'reference',label:'Payment reference or cash receipt'}
      ]} onSubmit={async v=>{
        await save('reimbursements',{kind:claim.kind,claim_id:claim.id,amount:paise(v.amount),paid_date:v.paid_date,reference:v.reference});
        setClaim(null);
      }}/>
    </Modal>}
  </Panel>;
}
