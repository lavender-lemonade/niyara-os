import { workflows } from './workflows.mjs';
import { bad, date, id, integer, one, str } from './validation.mjs';

export async function writeDraft(body, orderId, editing, { exists, all, add, founders }) {
  const customer = await exists('customers', body.customer_id);
  const current = editing ? await exists('orders', orderId) : null;
  if (current && current.status !== 'draft') bad('Only drafts can be edited');
  if (!Array.isArray(body.items) || !body.items.length || body.items.length > 8) bad('Choose 1–8 items');
  const revision = current ? integer(body.revision, 'draft revision') : 0;
  if (current && revision !== current.revision) bad('Draft changed. Refresh before editing');
  const fields = [
    customer.id,
    one(body.source, ['Website','Instagram','WhatsApp','Exhibition','Direct','Referral','Other'], 'source'),
    date(body.dispatch_date), integer(body.shipping ?? 0, 'shipping'), integer(body.discount ?? 0, 'discount'),
    str(body.notes ?? '', 'notes', 2000, false)
  ];
  const assignee=one(body.assignee??current?.assignee??'',['',...founders],'assigned founder');
  const deliveryDate=body.delivery_date===undefined ? current?.delivery_date??null : body.delivery_date ? date(body.delivery_date) : null;
  if(deliveryDate && deliveryDate<fields[2]) bad('Promised delivery precedes dispatch');
  fields.push(assignee,deliveryDate);
  if (!current) {
    add(`INSERT INTO orders(id,number,customer_id,source,dispatch_date,shipping,discount,notes,assignee,delivery_date)
         VALUES(?,(SELECT COALESCE(MAX(number),0)+1 FROM orders),?,?,?,?,?,?,?,?)`, orderId, ...fields);
  }
  const existing = current ? await all('SELECT * FROM order_items WHERE order_id=?', orderId) : [];
  const retained = new Set();
  let subtotal = 0;
  for (const input of body.items) {
    if (!input || typeof input !== 'object') bad('Invalid order item');
    const original = existing.find(item => item.id === input.id);
    if (input.id && (!original || retained.has(original.id))) bad('Invalid draft item');
    const product = await exists('products', input.product_id);
    const variant = input.variant_id ? await exists('product_variants', input.variant_id) : null;
    if ((variant && variant.product_id !== product.id) || (!original && !product.active)) bad('Invalid product selection');
    if (original && (original.product_id !== product.id || original.variant_id !== (variant?.id ?? null))) bad('Add a new line to change product or variant');
    const supply = one(input.supply ?? original?.supply ?? 'make',['make','stock'],'stock source');
    if(original && original.supply !== supply) bad('Add a new line to change stock source');
    const price = integer(input.price ?? original?.price ?? variant?.price ?? product.price, 'price');
    const quantity = integer(input.quantity, 'quantity', 1, 10000);
    const notes = str(input.notes ?? '', 'customisation', 1000, false);
    subtotal += price * quantity;
    if (original) {
      retained.add(original.id);
      add('UPDATE order_items SET quantity=?,price=?,notes=? WHERE id=?', quantity, price, notes, original.id);
      continue;
    }
    const itemId = id();
    const [template] = supply === 'stock' ? [] : await all('SELECT id FROM workflow_templates WHERE product_id=? ORDER BY version DESC LIMIT 1', product.id);
    add(`INSERT INTO order_items(id,order_id,product_id,name,quantity,price,notes,sku,variant_id,variant_name,template_id,supply)
         VALUES(?,?,?,?,?,?,?,?,?,?,?,?)`, itemId, orderId, product.id, product.name, quantity, price, notes,
         variant?.sku ?? product.sku, variant?.id ?? null, variant?.name ?? '', template?.id ?? null, supply);
    if (template) {
      add(`INSERT INTO stages(id,item_id,position,name,estimate_minutes,wait_minutes)
           SELECT ? || ':' || position, ?, position,name,estimate_minutes,wait_minutes FROM workflow_steps WHERE template_id=?`,
          itemId, itemId, template.id);
    } else {
      add(`INSERT INTO stages(id,item_id,position,name) SELECT ? || ':' || key, ?,key,value FROM json_each(?)`,
          itemId, itemId, JSON.stringify(supply === 'stock' ? ['Quality inspection','Packaging'] : workflows[product.category]));
    }
  }
  if (subtotal + fields[3] < fields[4]) bad('Discount exceeds total');
  for (const line of existing.filter(item => !retained.has(item.id))) {
    add('DELETE FROM stages WHERE item_id=?', line.id);
    add('DELETE FROM order_items WHERE id=?', line.id);
  }
  if (current) {
    add(`UPDATE orders SET customer_id=?,source=?,dispatch_date=?,shipping=?,discount=?,notes=?,assignee=?,delivery_date=?,revision=? WHERE id=?`,
        ...fields, revision + 1, orderId);
  }
}
