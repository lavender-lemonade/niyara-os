import {bad,integer,str} from './validation.mjs';

const ceilDiv=(n,d)=>(n+d-1n)/d;
export function quotePrice(input){
  const amounts=['materials','packaging','hourly_rate','overhead','shipping_subsidy'];
  for(const key of amounts)integer(input[key],key);
  const minutes=BigInt(integer(input.labour_minutes,'labour minutes',0,100000));
  const waste=BigInt(integer(input.wastage_bps,'wastage rate',0,10000));
  const fee=BigInt(integer(input.fee_bps,'transaction fee',0,9999));
  const margin=BigInt(integer(input.margin_bps,'desired margin',0,9999));
  const basis=10000n,remaining=basis-fee-margin;
  if(remaining<=0n)bad('Fees and desired margin must total less than 100%');
  const materials=BigInt(input.materials);
  const cost=materials+ceilDiv(materials*waste,basis)+ceilDiv(minutes*BigInt(input.hourly_rate),60n)
    +BigInt(input.packaging)+BigInt(input.overhead)+BigInt(input.shipping_subsidy);
  let price=ceilDiv(cost*basis,remaining);
  // The proportional solution is a lower bound. Cover fractional fee paise rounded up by the processor.
  while((price-cost-ceilDiv(price*fee,basis))*basis < price*margin)price++;
  if(price>BigInt(Number.MAX_SAFE_INTEGER))bad('Suggested price exceeds supported precision');
  return {unit_cost:Number(cost),suggested_price:Number(price),estimated_fee:Number(ceilDiv(price*fee,basis))};
}

export async function saveQuote(body,entity,actor,{exists,add}){
  await exists('products',body.product_id);
  const result=quotePrice(body);
  add(`INSERT INTO cost_quotes(id,product_id,materials,wastage_bps,packaging,labour_minutes,hourly_rate,overhead,shipping_subsidy,
     fee_bps,margin_bps,unit_cost,suggested_price,estimated_fee,note,actor) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    entity,body.product_id,body.materials,body.wastage_bps,body.packaging,body.labour_minutes,body.hourly_rate,body.overhead,
    body.shipping_subsidy,body.fee_bps,body.margin_bps,result.unit_cost,result.suggested_price,result.estimated_fee,
    str(body.note,'cost assumptions',500),actor);
  add(`INSERT INTO quote_recipe(quote_id,material_id,material_name,unit,quantity)
    SELECT ?,m.id,m.name,m.unit,r.quantity FROM recipes r JOIN materials m ON m.id=r.material_id WHERE r.product_id=?`,entity,body.product_id);
}
