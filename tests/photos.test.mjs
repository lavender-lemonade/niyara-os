import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture,setup} from './fixture.mjs';
import {handle} from '../worker/index.mjs';

const image='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aY9sAAAAASUVORK5CYII=';
test('attach, retrieve, retry, and reject invalid or unavailable photos',async t=>{
  const f=fixture(); t.after(()=>f.DB.close());
  const {p}=await setup(f);
  const payload={owner:'product',owner_id:p.id,caption:'Petal detail',image,request_id:'photo-test'};
  const saved=await f.call('photos',payload);
  await f.call('photos',payload,200);
  const read=f.req('photos/'+saved.id);
  assert.equal((await handle(read,f.env,null)).status,401);
  const response=await handle(read,f.env,'founder@example.test');
  assert.equal(response.headers.get('Content-Type'),'image/png');
  assert.equal(response.headers.get('Cache-Control'),'no-store');
  assert.equal(Buffer.from(await response.arrayBuffer()).toString('base64'),image);
  await f.call('photos',{...payload,request_id:'bad-photo',image:'YWJj'},400);
  await f.call('photos',{...payload,request_id:'bad-owner',owner_id:'missing'},400);
  const unavailable=await handle(f.req('photos',{...payload,request_id:'missing-binding'}),{DB:f.DB},'founder@example.test');
  assert.equal(unavailable.status,503);
  assert.equal((await f.call('export')).photos.length,1);
});
