import {afterAll,beforeAll,expect,it,vi} from 'vitest';
import {getPlatformProxy,unstable_splitSqlQuery} from 'wrangler';
import {readdir,readFile} from 'node:fs/promises';
import worker from '../../worker/index.mjs';

let proxy,env,token;
const origin='https://atelier.test';
beforeAll(async()=>{
  proxy=await getPlatformProxy({persist:false,remoteBindings:false,envFiles:[]});
  const team='https://test-team.cloudflareaccess.com';
  env={...proxy.env,ACCESS_TEAM_DOMAIN:team,ACCESS_AUD:'test-app',FOUNDER_EMAILS:'founder@example.test'};
  const directory=new URL('../../migrations/',import.meta.url);
  for(const file of (await readdir(directory)).filter(s=>s.endsWith('.sql')).sort()){
    const sql=await readFile(new URL(file,directory),'utf8');
    await env.DB.batch(unstable_splitSqlQuery(sql).map(statement=>env.DB.prepare(statement)));
  }
  const keys=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
  const pub={...await crypto.subtle.exportKey('jwk',keys.publicKey),kid:'fixture'};
  const encode=value=>Buffer.from(JSON.stringify(value)).toString('base64url');
  const claims={iss:team,aud:['test-app'],exp:Date.now()/1000+60,email:'founder@example.test'};
  const content=encode({alg:'RS256',kid:'fixture'})+'.'+encode(claims);
  token=content+'.'+Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',keys.privateKey,new TextEncoder().encode(content))).toString('base64url');
  const originalFetch=globalThis.fetch;
  vi.stubGlobal('fetch',(input,...args)=>input===team+'/cdn-cgi/access/certs'?Promise.resolve(Response.json({keys:[pub]})):originalFetch(input,...args));
});
afterAll(async()=>{vi.unstubAllGlobals();await proxy?.dispose()});

function request(path,body){
  return worker.fetch(new Request(origin+'/api/'+path,{
    method:body?'POST':'GET',headers:{origin,'content-type':'application/json','Cf-Access-Jwt-Assertion':token},
    ...(body?{body:JSON.stringify({request_id:crypto.randomUUID(),...body})}:{})
  }),env);
}
async function post(path,body) {
  const response=await request(path,body),data=await response.json();
  expect(response.status,JSON.stringify(data)).toBe(201);
  return data.id;
}
it('uses signed founder identity with local D1 transactions and private R2 bytes',async()=>{
  const material=await post('materials',{name:'Petals',unit:'mg'});
  const dried=await post('materials',{name:'Preserved petals',unit:'mg'});
  const batch=await post('stock',{material_id:material,quantity:10,cost:99,kind:'purchase'});
  await post('drying',{input_batch_id:batch,input_quantity:4,output_material_id:dried,output_quantity:2,label:'Dried'});
  const product=await post('products',{name:'Bookmark',sku:'BOOK',category:'bookmark',price:5000});
  const customer=await post('customers',{name:'Binding fixture'});
  await post('recipes',{product_id:product,material_id:dried,quantity:1});
  const order=await post('orders',{customer_id:customer,source:'Direct',dispatch_date:'2027-04-01',items:[{product_id:product,quantity:2}]});
  await post('payments',{order_id:order,amount:2500,method:'UPI'});
  await post('bulk-orders',{status:'confirmed',orders:[{id:order,status:'draft'}]});
  const production=await (await request('state')).json();
  for(const st of production.stages.sort((a,b)=>a.position-b.position))await post('stages',{stage_id:st.id,active_minutes:2});
  await post('consume',{reservation_id:production.reservations[0].id,actual_quantity:2});
  await post('order-status',{order_id:order,status:'dispatched',tracking:'Manual collection'});
  await post('payments',{order_id:order,amount:7500,method:'Cash'});
  await post('order-status',{order_id:order,status:'delivered'});
  const image='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aY9sAAAAASUVORK5CYII=';
  const photo=await post('photos',{owner:'product',owner_id:product,image});
  expect(Buffer.from(await (await request('photos/'+photo)).arrayBuffer()).toString('base64')).toBe(image);
  const state=await (await request('state')).json();
  expect(state.actor).toBe('founder@example.test');
  expect(state.batch_balances.find(b=>b.material_id===dried).remaining_cost).toBe(0);
  expect(state.order_totals[0]).toMatchObject({status:'delivered',total:10000,paid:10000});
  expect(state.finished_balances[0]).toMatchObject({physical:0,reserved:0});
  expect((await worker.fetch(new Request(origin+'/api/photos/'+photo),env)).status).toBe(401);
});
