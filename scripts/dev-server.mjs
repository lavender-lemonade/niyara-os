import {createServer} from 'node:http';
import {localDb} from './local-db.mjs';
import {handle} from '../worker/index.mjs';

const testing=process.env.NIYARA_TEST_API==='1';
const db=localDb(testing?':memory:':'niyara.local.sqlite');
const port=testing?18787:8787;
createServer(async(req,res)=>{
  try{
    const base=new URL('http://'+req.headers.host);
    if(!['127.0.0.1','localhost','[::1]'].includes(base.hostname)){
      res.writeHead(403);res.end('Local requests only');return;
    }
    const chunks=[];
    let size=0;
    for await(const chunk of req){
      size+=chunk.length;
      if(size>2800000){res.writeHead(413);res.end('Request too large');return}
      chunks.push(chunk);
    }
    const request=new Request(base.origin+req.url,{
      method:req.method,headers:req.headers,
      ...(['GET','HEAD'].includes(req.method)?{}:{body:Buffer.concat(chunks)})
    });
    const env={DB:db,PHOTOS:db.photos,FOUNDER_EMAILS:'founder@local.test,second@local.test'};
    const response=await handle(request,env,'founder@local.test');
    res.writeHead(response.status,Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  }catch{res.writeHead(500);res.end('Local server error')}
}).listen(port,'127.0.0.1',()=>console.log('Local-only backend http://127.0.0.1:'+port+' (development identity)'));
