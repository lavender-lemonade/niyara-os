import {z} from 'zod';
import {bad} from './validation.mjs';

const contact = z.object({
  name:z.string().trim().min(1).max(300),
  phone:z.string().trim().max(80).default(''),
  email:z.union([z.literal(''),z.string().email().max(200)]).default(''),
  address:z.string().trim().max(1000).default(''),
  consent:z.boolean().default(false)
});
export function contactFields(input){
  const parsed=contact.safeParse(input);
  if(!parsed.success)bad('Invalid customer '+parsed.error.issues[0].path.join('.'));
  const {name,phone,email,address,consent}=parsed.data;
  return [name,phone,email,address,Number(consent)];
}
