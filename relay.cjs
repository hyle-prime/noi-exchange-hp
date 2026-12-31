'use strict';
// Each endpoint runs its original interactive installer with a private local folder.
// GitHub only carries public pairing keys and authenticated encrypted assets.
const fs=require('node:fs'), p=require('node:path'), c=require('node:crypto');
const {spawnSync,spawn}=require('node:child_process');
const {pipeline}=require('node:stream/promises');
const {createGzip,createGunzip}=require('node:zlib');
const {Transform}=require('node:stream');
const {setTimeout:sleep}=require('node:timers/promises');
const assert=require('node:assert/strict');
const repo='hyle-prime/noi-exchange-hp', repoId='R_kgDOWpBR1g';
const cli=process.env.NOI_GH || 'gh.exe';
const hash=b=>c.createHash('sha256').update(b).digest('hex');
const flow=[['issuer.json'],['request.json'],['side.tar','side.json'],['ready.json'],['consent.json'],['public.json'],['release.tar','release.json'],['installed.json'],['activation.json'],['verified.json']];
const permitted=new Set(flow.flat());
const max=n=>n.endsWith('.tar')?600*1024*1024:65536;
const env={...process.env,GH_PROMPT_DISABLED:'1',GH_HOST:'github.com'};
for(const k of Object.keys(env))if(k.toLowerCase()==='psmodulepath')delete env[k];
for(const k of ['NODE_OPTIONS','NODE_PATH','NOI_FOLDER','GH_DEBUG','GH_REPO','GH_FORCE_TTY'])delete env[k];
function gh(...args){
 const r=spawnSync(cli,args,{encoding:'utf8',windowsHide:true,env,timeout:900000});
 if(r.status!==0)throw Error('GitHub CLI failed ('+args.slice(0,2).join(' ')+'). Check gh auth status and connectivity.');
 return r.stdout.trim();
}
function checkRepo(m){
 assert(m.id===repoId && m.visibility==='PUBLIC','Wrong repository or visibility');
 assert(['ADMIN','MAINTAIN','WRITE'].includes(m.viewerPermission),'Uploading requires GitHub write access. Run gh auth login --hostname github.com --web with an authorized account.');
}
function guard(){
 const m=JSON.parse(gh('repo','view',repo,'--json','id,visibility,viewerPermission'));
 checkRepo(m);
}
function releases(tag){
 const info=JSON.parse(gh('release','view',tag,'-R',repo,'--json','tagName,assets,isDraft'));
 assert(info.tagName===tag&&!info.isDraft);
 return info.assets;
}
function plain(file,limit){
 const s=fs.lstatSync(file);
 assert(s.isFile()&&s.nlink===1&&s.size>0&&s.size<=limit,'Invalid file type or size');
 return s.size;
}
function pair(){
 const {publicKey,privateKey}=c.generateKeyPairSync('x25519');
 return {wire:publicKey.export({type:'spki',format:'der'}),privateKey};
}
function shared(self,wire,tag){
 const other=c.createPublicKey({key:wire,format:'der',type:'spki'});
 assert(other.asymmetricKeyType==='x25519');
 assert.deepEqual(other.export({type:'spki',format:'der'}),wire);
 assert(!self.wire.equals(wire));
 return Buffer.from(c.hkdfSync('sha256',c.diffieHellman({privateKey:self.privateKey,publicKey:other}),tag,'noi-github-v1',32));
}
function bound(limit){
 let count=0;
 return new Transform({transform(b,enc,done){count+=b.length;done(count>limit?Error('Size limit exceeded'):null,b)}});
}
async function transfer(input,output,key,tag,name,seal){
 assert(permitted.has(name));assert(!fs.existsSync(output));
 const len=plain(input,max(name)+(seal?0:1048576));
 const temp=output+'.'+c.randomUUID()+'.partial';
 const aad=Buffer.from(JSON.stringify([repoId,tag,name]));
 try{
  if(seal){
   const iv=c.randomBytes(12),cipher=c.createCipheriv('aes-256-gcm',key,iv);
   cipher.setAAD(aad);
   fs.writeFileSync(temp,iv,{flag:'wx'});
   await pipeline(fs.createReadStream(input),bound(max(name)),createGzip({level:1}),cipher,fs.createWriteStream(temp,{flags:'a'}));
   fs.appendFileSync(temp,cipher.getAuthTag());
  }else{
   assert(len>28);
   const fd=fs.openSync(input,'r'),iv=Buffer.alloc(12),mac=Buffer.alloc(16);
   try{assert.equal(fs.readSync(fd,iv,0,12,0),12);assert.equal(fs.readSync(fd,mac,0,16,len-16),16)}finally{fs.closeSync(fd)}
   const dec=c.createDecipheriv('aes-256-gcm',key,iv);
   dec.setAAD(aad);dec.setAuthTag(mac);
   await pipeline(fs.createReadStream(input,{start:12,end:len-17}),dec,createGunzip(),bound(max(name)),fs.createWriteStream(temp,{flags:'wx'}));
   plain(temp,max(name));
  }
  assert(!fs.existsSync(output));fs.renameSync(temp,output);
 }finally{if(fs.existsSync(temp))fs.unlinkSync(temp)}
}
function folder(){
 const ps=String.raw`$ErrorActionPreference='Stop'
 $d=Join-Path $env:LOCALAPPDATA ('NoiExchange-'+[guid]::NewGuid().ToString('N'))
 $s=[Security.Principal.WindowsIdentity]::GetCurrent().User
 $a=[Security.AccessControl.DirectorySecurity]::new()
 $a.SetAccessRuleProtection($true,$false)
 $a.SetOwner($s)
 $a.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new($s,'FullControl','ContainerInherit,ObjectInherit','None','Allow'))
 $x=[IO.Directory]::CreateDirectory($d,$a)
 $acl=Get-Acl -LiteralPath $d
 if(-not $acl.AreAccessRulesProtected -or $acl.GetOwner([Security.Principal.SecurityIdentifier]).Value -ne $s.Value -or @($acl.Access).Count -ne 1 -or $acl.Access[0].IdentityReference.Translate([Security.Principal.SecurityIdentifier]).Value -ne $s.Value -or ($x.Attributes -band [IO.FileAttributes]::ReparsePoint) -or @(Get-ChildItem -LiteralPath $d -Force).Count){throw 'ACL'}
 [Console]::Write($x.Name)`;
 const result=spawnSync('C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe',['-NoProfile','-NonInteractive','-Command',ps],{encoding:'utf8',env,windowsHide:true});
 assert(result.status===0&&/^NoiExchange-[a-f0-9]{32}$/.test(result.stdout),'Cannot create private workspace');
 const d=p.join(env.LOCALAPPDATA,result.stdout);
 assert.equal(fs.realpathSync.native(d).toLowerCase(),d.toLowerCase());
 return d;
}
async function asset(tag,file,upload,limit,active=()=>{}){
 const name=p.basename(file);
 assert(/^(hp|issuer)\.der$/.test(name)||(name.endsWith('.enc')&&permitted.has(name.slice(0,-4))));
 const end=Date.now()+3600000;
 let failures=0,attempts=0;
 while(Date.now()<end){
  active();
  let item;
  try{item=releases(tag).find(x=>x.name===name)}
  catch(err){if(++failures>4)throw err;await sleep(5000);continue}
  if(!upload&&(!item||item.state==='new'||item.state==='open')){await sleep(6000);continue}
  if(upload&&!item){
   assert(++attempts<=4,'Cannot confirm uploaded asset');
   guard();plain(file,limit);
   try{gh('release','upload',tag,file,'-R',repo)}
   catch(err){if(++failures>3)throw err;await sleep(5000)}
   continue;
  }
  assert(item.state==='uploaded'&&item.size>0&&item.size<=limit&&/^sha256:[0-9a-f]{64}$/.test(item.digest),'Invalid asset');
  if(!upload){
   assert(!fs.existsSync(file));
   try{gh('release','download',tag,'-R',repo,'-p',name,'-O',file)}
   catch(err){if(fs.existsSync(file))fs.unlinkSync(file);if(++failures>3)throw err;await sleep(5000);continue}
  }
  assert.equal(plain(file,limit),item.size);
  assert.equal('sha256:'+await digestFile(file),item.digest,'Asset checksum mismatch');
  return;
 }
 throw Error('Timed out waiting for transfer');
}
async function digestFile(file){
 const h=c.createHash('sha256');for await(const b of fs.createReadStream(file))h.update(b);return h.digest('hex');
}
async function relay(tag,issuer,key,dir,cache,active,transport=asset){
 for(const [i,names] of flow.entries()){
  const sending=(i%2===0)===issuer;
  for(const n of names){
   const file=p.join(dir,n),enc=p.join(cache,n+'.enc');
   console.log('Relay',sending?'send':'receive',n);
   if(sending){
    const end=Date.now()+3600000;
    while(!fs.existsSync(file)){active();assert(Date.now()<end,'Installer timeout');await sleep(500)}
    await transfer(file,enc,key,tag,n,true);
    await transport(tag,enc,true,max(n)+1048576,active);
   }else{
    await transport(tag,enc,false,max(n)+1048576,active);
    await transfer(enc,file,key,tag,n,false);
   }
   fs.unlinkSync(enc);
  }
 }
}
async function main(){
 const [role,tag,pin,issuerPath,...more]=process.argv.slice(2);
 assert(process.platform==='win32'&&process.arch==='x64'&&Number(process.versions.node.split('.')[0])>=22);
 assert(!more.length&&/^hp-[0-9a-f]{24}$/.test(tag),'Invalid session');
 guard();
 const issuer=role==='issuer';
 if(role==='check'){assert(!pin);releases(tag);console.log('PUBLIC_REPO_WRITE_OK');return}
 assert((issuer&&issuerPath&&p.isAbsolute(issuerPath)&&fs.statSync(p.join(issuerPath,'issue.mjs')).isFile())||(!issuerPath&&role==='hp'));
 assert(/^[0-9a-f]{64}$/.test(pin),'Expected SHA256 of peer key or relay file');
 const cache=folder(),dir=p.join(cache,'exchange');fs.mkdirSync(dir);
 const self=pair(),local=p.join(cache,role+'.der'),peer=p.join(cache,(issuer?'hp':'issuer')+'.der');
 fs.writeFileSync(local,self.wire,{flag:'wx'});
 if(!issuer){
  assert.equal(await digestFile(__filename),pin,'Bridge checksum mismatch');
  assert(!fs.existsSync(p.join(env.USERPROFILE,'NoiInstallV1')),'Existing installation state. Do not repeat provisioning.');
  const r=spawnSync(process.execPath,[p.join(__dirname,'cai-noi.cjs'),'--check'],{stdio:'inherit',env});
  assert.equal(r.status,0,'Preflight failed');
  assert.equal(releases(tag).length,0,'Use a new session');
  await asset(tag,local,true,64);
  console.log('HP_PAIR_SHA256',hash(self.wire));
  console.log('Keep this window open. Send HP_PAIR_SHA256 to the issuer now.');
 }
 await asset(tag,peer,false,64);
 const wire=fs.readFileSync(peer);
 const key=shared(self,wire,tag);
 if(issuer){
  assert(hash(wire)===pin,'Wrong HP pairing key');
  await asset(tag,local,true,64);
  console.log('ISSUER_PAIR_SHA256',hash(self.wire));
 }else{
  console.log('ISSUER_PAIR_SHA256',hash(wire));
  const rl=require('node:readline/promises').createInterface({input:process.stdin,output:process.stdout});
  try{assert((await rl.question('Paste the issuer pairing SHA256 received independently: ')).trim()===hash(wire),'Wrong issuer pairing key')}finally{rl.close()}
 }
 const args=issuer?[p.join(issuerPath,'issue.mjs'),dir]:[p.join(__dirname,'cai-noi.cjs'),'--install',dir];
 const child=spawn(process.execPath,args,{env,stdio:'inherit',cwd:issuer?issuerPath:__dirname});
 let ended=false;
 const done=new Promise(resolve=>{child.once('error',()=>{ended=true;resolve(-1)});child.once('exit',code=>{ended=true;resolve(code)})});
 function active(){if(ended&&!fs.existsSync(p.join(dir,'verified.json')))throw Error('Installer stopped. Inspect local state before retrying.')}
 try{
  await relay(tag,issuer,key,dir,cache,active);
  assert.equal(await done,0);
  console.log('RELAY_COMPLETE. Verify runtime separately.');
 }finally{key.fill(0);if(!ended)console.error('Relay interrupted. Stop the waiting installer with Ctrl+C. Do not restart provisioning blindly.')}
}
module.exports={checkRepo,pair,shared,transfer,asset,folder,guard,relay,flow};
if(require.main===module)main().catch(e=>{console.error('STOP',e.message);process.exitCode=1});
