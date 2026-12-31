'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),p=require('node:path'),c=require('node:crypto');
const {pair,shared,transfer,folder,flow,guard,asset}=require('./relay.cjs');
const d=folder(),a=pair(),b=pair(),tag='hp-'+c.randomBytes(12).toString('hex');
const x=shared(a,b.wire,tag),y=shared(b,a.wire,tag);
const file=n=>p.join(d,n);
test('independent keys agree and bind session',()=>{
 assert.deepEqual(x,y);assert.notDeepEqual(x,shared(a,b.wire,tag+'z'));
 assert.throws(()=>shared(a,a.wire,tag));assert.throws(()=>shared(b,Buffer.alloc(8),tag));
});
for(const n of flow.flat())test(n+' round trip and no overwrite',async()=>{
 const data=n.endsWith('.tar')?c.randomBytes(1024*1024):Buffer.from('synthetic');
 const src=file(n),enc=file(n+'.enc'),out=file(n+'.out');
 fs.writeFileSync(src,data);
 await transfer(src,enc,x,tag,n,true);assert(!fs.readFileSync(enc).includes(data));
 await transfer(enc,out,y,tag,n,false);assert.deepEqual(fs.readFileSync(out),data);
 await assert.rejects(transfer(enc,out,y,tag,n,false));
});
test('reject tampered, truncated, renamed, foreign and oversized data before publish',async()=>{
 const enc=file('request.json.enc'),dest=file('invalid'),bad=file('bad');
 for(const [k,t,n] of [[x,tag,'ready.json'],[x,tag+'b','request.json'],[c.randomBytes(32),tag,'request.json'],[x,tag,'../request.json']]){
  await assert.rejects(transfer(enc,dest,k,t,n,false));assert(!fs.existsSync(dest));
 }
 const data=fs.readFileSync(enc);data[data.length-1]^=1;
 for(const bytes of [data,data.subarray(0,25)]){
  fs.writeFileSync(bad,bytes);await assert.rejects(transfer(bad,dest,x,tag,'request.json',false));assert(!fs.existsSync(dest));
 }
 fs.writeFileSync(bad,Buffer.alloc(65537));await assert.rejects(transfer(bad,dest,x,tag,'request.json',true));
 assert(!fs.readdirSync(d).some(n=>n.endsWith('.partial')));
});
if(process.env.NOI_QA_TAG)test('GitHub release bidirectional synthetic roundtrip',async()=>{
 guard();const q=process.env.NOI_QA_TAG;
 for(const n of ['request.json','side.tar']){
  const f=file(n+'.enc'),dir=file('recv-'+n);fs.mkdirSync(dir);
  await asset(q,f,true,2000000);await asset(q,p.join(dir,n+'.enc'),false,2000000);
  await transfer(p.join(dir,n+'.enc'),p.join(dir,n),y,tag,n,false);
  assert.deepEqual(fs.readFileSync(p.join(dir,n)),fs.readFileSync(file(n)));
 }
});

test('two isolated endpoint folders process the entire protocol in order', {timeout:20000}, async()=>{
 const {relay}=require('./relay.cjs');
 const root=folder(),q=p.join(root,'queue');fs.mkdirSync(q);
 const endpoints=['issuer','hp'].map(id=>{
  const cache=p.join(root,id),dir=p.join(cache,'local');fs.mkdirSync(dir,{recursive:true});return {cache,dir};
 });
 const expected=['issuer.json','request.json','side.tar','side.json','ready.json','consent.json','public.json','release.tar','release.json','installed.json','activation.json','verified.json'];
 assert.deepEqual(flow.flat(),expected);
 const {setTimeout:delay}=require('node:timers/promises');
 const order=[];
 async function mock(t,file,send,limit,active){
  assert.equal(t,tag);
  const n=p.basename(file),remote=p.join(q,n);
  if(send){
   const body=fs.readFileSync(file);
   assert(body.length<=limit);assert(!body.includes(Buffer.from('synthetic-payload')));
   fs.writeFileSync(remote,body,{flag:'wx'});order.push(n.slice(0,-4));
  }else{
   for(let i=0;i<800&&!fs.existsSync(remote);i++)await delay(10);
   fs.copyFileSync(remote,file,fs.constants.COPYFILE_EXCL);
  }
 }
 const simulate=async()=>{
  for(const [i,names]of flow.entries())for(const n of names){
   const sender=endpoints[i%2],receiver=endpoints[1-i%2];
   const value='synthetic-payload-'+n;
   fs.writeFileSync(p.join(sender.dir,n),value,{flag:'wx'});
   const dest=p.join(receiver.dir,n);
   for(let k=0;k<800&&!fs.existsSync(dest);k++)await delay(10);
   assert.equal(fs.readFileSync(dest,'utf8'),value);
  }
 };
 await Promise.all([simulate(),...endpoints.map(({dir,cache},i)=>relay(tag,i===0,i===0?x:y,dir,cache,()=>{},mock))]);
 assert.deepEqual(order,expected);
});
test('public relay requires the pinned repository and a writer',()=>{
 const {checkRepo}=require('./relay.cjs');
 const m={id:'R_kgDOWpBR1g',visibility:'PUBLIC',viewerPermission:'WRITE'};
 for(const viewerPermission of ['WRITE','MAINTAIN','ADMIN'])checkRepo({...m,viewerPermission});
 for(const patch of [{id:'another'},{visibility:'PRIVATE'},{viewerPermission:'READ'},{viewerPermission:null}])assert.throws(()=>checkRepo({...m,...patch}));
});
