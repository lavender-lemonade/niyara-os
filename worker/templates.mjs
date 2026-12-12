import { bad, integer, str } from './validation.mjs';

export async function writeTemplate(body, templateId, { exists, add }) {
  await exists('products', body.product_id);
  const version = integer(body.base_version, 'template version');
  if (!Array.isArray(body.steps) || body.steps.length > 30) bad('Provide up to 30 making stages');
  const steps = body.steps.map(step => ({
    name: str(step?.name, 'stage name', 100),
    estimate: integer(step.estimate_minutes, 'active minutes', 0, 100000),
    wait: integer(step.wait_minutes, 'waiting minutes', 0, 100000)
  }));
  for (const name of ['Quality inspection', 'Packaging']) {
    if (steps.some(step => step.name.toLowerCase() === name.toLowerCase())) bad('Quality inspection and packaging are included automatically');
    steps.push({name, estimate: 0, wait: 0});
  }
  add('INSERT INTO workflow_templates(id,product_id,version) VALUES(?,?,?)', templateId, body.product_id, version + 1);
  add(`INSERT INTO workflow_steps(template_id,position,name,estimate_minutes,wait_minutes)
       SELECT ?,key,json_extract(value,'$.name'),json_extract(value,'$.estimate'),json_extract(value,'$.wait')
       FROM json_each(?)`, templateId, JSON.stringify(steps));
}
