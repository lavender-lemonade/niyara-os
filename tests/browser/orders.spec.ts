import {test,expect} from '@playwright/test';

test('configure a variant and workflow, revise a draft and start production',async({page},info)=>{
  const sku='P-'+info.project.name;
  const customer='Customer '+sku;
  const product='Pendant '+sku;
  await page.goto('/');
  const dialog=page.getByRole('dialog').last();
  const button=(name:string)=>page.getByRole('button',{name,exact:true});
  async function go(name:string){
    const menu=page.getByRole('button',{name:'Open menu'});
    if(await menu.isVisible())await menu.click();
    await page.getByRole('navigation').getByRole('button',{name,exact:true}).click();
  }
  await button('Quick add').click();
  await dialog.getByRole('button',{name:'+ Customer',exact:true}).click();
  await dialog.getByLabel('Full name').fill(customer);
  await button('Save record').click();
  await go('Product lab');
  await button('+ Product').click();
  await dialog.getByLabel('Product name').fill(product);
  await dialog.getByLabel('SKU').fill(sku);
  await dialog.getByLabel('Selling price').fill('100');
  await button('Save record').click();
  await button(product).click();
  await button('Add variant').click();
  await dialog.getByLabel('Variant name').fill('Silver');
  await dialog.getByLabel('Variant SKU').fill(sku+'-S');
  await dialog.getByLabel('Variant price').fill('120');
  await button('Save variant').click();
  await button('Edit workflow').click();
  await dialog.getByLabel('Name',{exact:true}).first().fill('Choose petals');
  await button('Save workflow version').click();
  await expect(dialog.getByText('Workflow version 1')).toBeVisible();
  await dialog.getByRole('button',{name:'Close',exact:true}).click();
  await go('Orders');
  await button('+ New order').click();
  await dialog.getByRole('combobox',{name:'Customer',exact:true}).selectOption({label:customer});
  await dialog.getByRole('combobox',{name:'Product',exact:true}).selectOption({label:product});
  await dialog.getByRole('combobox',{name:'Variant',exact:true}).selectOption({label:'Silver'});
  await expect(dialog.getByLabel('Unit price')).toHaveValue('120');
  await button('Create draft order').click();
  await page.getByRole('row').filter({hasText:customer}).getByRole('button').click();
  await button('Edit draft').click();
  await dialog.getByLabel('Quantity').fill('2');
  await dialog.getByLabel('Customisation').fill('Blue cord');
  await button('Save draft changes').click();
  await expect(dialog.getByText('Blue cord')).toBeVisible();
  await expect(dialog.getByText('₹240.00').first()).toBeVisible();
  await button('Confirm & reserve').click();
  await expect(dialog.getByText('○ Choose petals')).toBeVisible();
  await dialog.getByRole('button',{name:'Start',exact:true}).click();
  await dialog.getByRole('button',{name:'Complete',exact:true}).click();
  await dialog.getByLabel('Active working minutes').fill('6');
  await button('Save record').click();
  await expect(dialog.getByText('6 min')).toBeVisible();
  await dialog.getByText('Choose petals photographs (0)',{exact:true}).click();
  const gallery=dialog.locator('details').filter({has:page.locator('summary',{hasText:'Choose petals photographs'})});
  await gallery.getByLabel('Photograph (JPEG').setInputFiles({
    name:'petal.png',mimeType:'image/png',
    buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aY9sAAAAASUVORK5CYII=','base64')
  });
  await gallery.getByLabel('Caption').fill('Petal detail');
  await gallery.getByRole('button',{name:'Attach photograph'}).click();
  await expect(gallery.getByRole('img',{name:'Petal detail'})).toBeVisible();
});
