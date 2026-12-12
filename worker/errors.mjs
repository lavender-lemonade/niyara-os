import {InputError} from './validation.mjs';

const rules=[
  'Choose separate order lines for a production batch','Stage is closed','Stage issue is closed','Complete the checklist and resolve open stage issues','Insufficient available material','Insufficient unreserved stock','Payment exceeds balance or refund exceeds payments',
  'Complete preceding stages on a confirmed order','Invalid order transition','Finish production and settle reservations before dispatch',
  'Reservation already settled','Draft changed. Refresh before editing','Order total is below payments received',
  'Order already in this status','Start the next pending stage on a confirmed order','Stage already complete or waiting period unfinished',
  'Template changed. Refresh before saving','A payment already belongs to this customer','SKU already in use',
  'Insufficient stock in the selected batch','Select a different output material','Variant does not belong to product',
  'Insufficient available finished stock','Finished stock allocation already settled',
  'Check the remaining claim amount, payer and reimbursement date','Customer changed. Refresh before editing',
  'Damaged quantity exceeds unreported shipped pieces','Replacement already created for this damage report','Replacement terms are fixed by the damage report','Order belongs to another customer','Dashboard changed. Refresh before saving'
];

export function publicFailure(error){
  if(error instanceof InputError)return [error.message,400];
  if(error instanceof SyntaxError)return ['Invalid JSON request',400];
  const diagnostic=String(error?.message);
  const constraint=rules.find(rule=>diagnostic.includes(rule));
  if(constraint)return [constraint,400];
  if(diagnostic.includes('UNIQUE constraint failed'))return ['A record with those details already exists',400];
  if(diagnostic.includes('FOREIGN KEY constraint failed'))return ['A related record is missing or already in use',400];
  if(diagnostic.includes('CHECK constraint failed'))return ['Values violate a record constraint',400];
  return ['Unable to complete the request. Retry or check service availability.',500];
}
