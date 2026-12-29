const test=require('node:test'), assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {randomUUID}=require('node:crypto');
test('isolated Express session and live API integration',async t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'jc405-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  for(const file of ['server.js','agent.js','public/fragments/tutorials-section.html']){
    const dst=path.join(dir,file);
    fs.mkdirSync(path.dirname(dst),{recursive:true});
    fs.copyFileSync(path.join(__dirname,file),dst);
  }
  const password=randomUUID(),db=require('./data/database.json');
  fs.mkdirSync(path.join(dir,'data'));
  fs.writeFileSync(path.join(dir,'data/database.json'),JSON.stringify({...db,admins:[],messages:[]}));
  const port=31000+Math.floor(Math.random()*8000);
  const proc=require('node:child_process').spawn(process.execPath,['server.js'],{cwd:dir,
    env:{...process.env,NODE_PATH:path.join(__dirname,'node_modules'),PORT:String(port),
      AGENT_API_KEY:'',ADMIN_USERNAME:'fixture',ADMIN_PASSWORD:password,SESSION_SECRET:randomUUID(),NODE_ENV:'test'},
    stdio:['ignore','ignore','inherit']});
  try{
    const base='http://127.0.0.1:'+port;
    for(let i=0;i<60;i++){
      if(proc.exitCode!==null)throw Error('server exited');
      try{await fetch(base+'/api/auth/check');break}catch{await new Promise(r=>setTimeout(r,100))}
    }
    const post=(url,body,cookie='')=>fetch(base+url,{method:'POST',headers:{cookie,'content-type':'application/json'},body:JSON.stringify(body)});
    const ask=(question,cookie)=>post('/api/agent/chat',{question},cookie);
    const guest=await ask('你好，工训赛拿过什么奖？');
    assert.equal(guest.status,200);
    assert.equal((await guest.json()).sources.reduce((n,s)=>n+s.count,0),14);
    const visitor=guest.headers.get('set-cookie').split(';')[0];
    const greeting=await (await ask('你好啊',visitor)).json();
    assert.match(greeting.answer,/你好/);
    assert.equal(greeting.audit.reads,0);
    assert.equal(greeting.trace.length,0);
    assert.equal((await (await ask('那垃圾分类赛道呢',visitor)).json()).continued,true);
    assert.equal((await (await ask('那垃圾分类赛道呢')).json()).continued,false);
    for(const path of ['/api/database/backup','/api/messages']){
      assert.equal((await fetch(base+path,{headers:{cookie:visitor}})).status,401);
    }
    const login=await post('/api/login',{username:'fixture',password});
    assert.equal(login.status,200);
    const cookie=login.headers.get('set-cookie').split(';')[0];
    for(const [q,k] of [['工训赛有哪些奖项','awards'],['嵌入式怎么入门','tutorials'],[db.members[0].name+'是成员吗','members'],['机创赛','competitions']]){
      const response=await (await ask(q,cookie)).json();
      assert.ok(response.sources.some(s=>s.name===k),k);
    }
    await ask('工训赛获奖情况',cookie);
    const reply=await (await ask('那垃圾分类赛道呢',cookie)).json();
    assert.equal(reply.continued,true);
    assert.equal(reply.sources.reduce((n,s)=>n+s.count,0),4);
    for(const [q,count] of [['二等奖呢',3],['那2023年呢',0],['那2025年呢',3],['那全部赛道呢',7]]){
      const next=await (await ask(q,cookie)).json();
      assert.equal(next.continued,true,q);
      assert.equal(next.sources.reduce((n,s)=>n+s.count,0),count,q);
    }
    assert.equal((await ask('工训赛',cookie)).status,429);
  }finally{if(proc.exitCode===null){proc.kill();await require('node:events').once(proc,'exit')}}
});
