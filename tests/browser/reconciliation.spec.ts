import {test,expect} from '@playwright/test';

test('complete an order, reconcile payment and stock, and reimburse a founder',async({page,request,baseURL},info)=>{
  async function create(path:string,data:object){
    const response=await request.post('/api/'+path,{headers:{origin:baseURL!},data:{...data,request_id:crypto.randomUUID()}});
    const result=await response.json();expect(response.status(),JSON.stringify(result)).toBe(201);return result.id;
  }
  const name='Reconciliation '+info.project.name;
  const material=await create('materials',{name,unit:'pieces'}),customer=await create('customers',{name});
  const product=await create('products',{name,sku:'R-'+info.project.name,category:'custom',price:12550});
  await create('stock',{material_id:material,kind:'purchase',quantity:10,cost:1000,paid_by:'Business account'});
  await create('recipes',{material_id:material,product_id:product,quantity:2});
  await create('templates',{product_id:product,base_version:0,steps:[]});
  const order=await create('orders',{customer_id:customer,source:'Direct',dispatch_date:'2027-03-05',items:[{product_id:product,quantity:1}]});
  await create('expenses',{description:name,category:'Shipping',expense_date:'2026-01-01',amount:1500,paid_by:'Aishwariya'});
  await page.goto('/');
  async function go(name:string){
    const menu=page.getByRole('button',{name:'Open menu'});
    if(await menu.isVisible())await menu.click();
    await page.getByRole('navigation').getByRole('button',{name,exact:true}).click();
  }
  const top=page.getByRole('dialog').last();
  const act=(name:string)=>top.getByRole('button',{name,exact:true}).click();
  await go('Orders');
  await page.getByRole('row').filter({hasText:name}).getByRole('button').click();
  await act('+ Payment');await top.getByLabel('Amount (₹)').fill('20.50');await act('Save record');
  await act('Confirm & reserve');
  await act('Record usage');await act('Save record');
  for(let i=0;i<2;i++){await act('Complete');await act('Save record')}
  await act('Dispatch');await top.getByLabel('Tracking number').fill('Atelier pickup');await act('Save record');
  await act('+ Payment');await act('Save record');
  await act('Mark delivered');
  await expect(top.getByText('delivered',{exact:true}).first()).toBeVisible();
  await act('Close');
  await go('Financial overview');
  await page.getByRole('row').filter({hasText:name}).getByRole('button',{name:'Record reimbursement'}).click();
  await top.getByLabel('Payment reference').fill('Cash voucher');
  await act('Save record');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  const state=await (await request.get('/api/state')).json();
  expect(state.order_totals.find((o:{id:string})=>o.id===order)).toMatchObject({total:12550,paid:12550,status:'delivered'});
  expect(state.inventory.find((m:{id:string})=>m.id===material)).toMatchObject({physical:8,reserved:0});
  expect(state.reimbursement_claims.find((c:{description:string})=>c.description===name).reimbursed).toBe(1500);
});
