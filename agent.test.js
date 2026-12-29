const test=require('node:test'), assert=require('node:assert/strict');
const {run,lessons,mount}=require('./agent');
const db=require('./data/database.json');
const call=(name,keyword)=>({id:'a',function:{name,arguments:JSON.stringify({keyword})}});
const get=async url=>{
  if(url==='/api/tutorials')return lessons();
  if(url.endsWith('/awards'))return db.competitions.find(x=>x.id===url.split('/')[3]).awards;
  return db[url.split('/')[2]];
};
test('真实赛事和奖项',async()=>{
  const r=await run('工训赛获得哪些奖项',get);
  assert.ok(r.sources.some(s=>s.text.includes('北京市一等奖')));
});
test('学习资源来自网页',async()=>{
  const r=await run('嵌入式怎么入门',get);
  assert.ok(r.sources.some(x=>x.text.includes('STM32')));
});
test('查无结果',async()=>assert.equal((await run('火星锦标赛',get)).sources.length,0));
test('口语化的赛事介绍能定位赛事和算法教程，保留查奖与入门意图',async()=>{
  for(const q of ['我想了解一下ACM是什么东西','acm是啥？','介绍一下 ICPC','ACM-ICPC']){
    const r=await run(q,get);
    assert.match(r.answer,/国际大学生程序设计竞赛/);
    assert.match(r.answer,/最短距离/);
    assert.deepEqual(r.sources.map(s=>s.name),['competitions','tutorials']);
  }
  assert.match((await run('CCPC是什么',get)).answer,/中国大学生程序设计竞赛/);
  assert.equal((await run('MACM是什么',get)).sources.length,0);
  assert.ok((await run('ACM获奖情况',get)).sources.every(s=>s.name==='awards'));
  assert.ok((await run('ACM怎么入门',get)).sources.some(s=>s.name==='tutorials'));
});
test('备赛时间分配覆盖全部天数，教程链接与引用逐条对应',async()=>{
  for(const [duration,days] of [['两周',14],['十四天',14],['2天',2],['1天',1],['十周',70]]){
    const r=await run('嵌入式'+duration+'备赛计划',get);
    let cursor=1;
    const refs=[];
    for(const {start,end,items} of r.plan){
      assert.equal(start,cursor);
      assert.ok(end>=start);
      cursor=end+1;
      for(const {ref,task} of items){
        const s=r.sources[ref-1];
        assert.equal(s.name,'tutorials');
        assert.equal(new URL(s.href,'https://example.invalid').searchParams.get('lesson'),s.title);
        assert.ok(task);
        refs.push(ref);
      }
    }
    assert.equal(cursor,days+1);
    assert.deepEqual(refs,[1,2,3,4]);
  }
});
test('缺少教程、天数无效或工具失败时不编造计划',async()=>{
  for(const q of ['未知方向两周备赛计划','视觉0天备赛','嵌入式400天备赛','嵌入式入门']){
    assert.deepEqual((await run(q,get)).plan,[]);
  }
  assert.deepEqual((await run('视觉两周备赛',async()=>{throw Error()})).plan,[]);
});
test('隔离非法工具和重复调用',async()=>{
  let count=0;
  const r=await run('工训赛',async u=>{count++;return get(u)},async()=>({tool_calls:[call('competitions','工训'),call('delete','x')]}));
  assert.equal(count,1);assert.equal(r.trace.filter(t=>t.status==="ok").length,1);assert.ok(r.trace.some(t=>t.status==="invalid"));
});
test('两轮工具调用，先查赛再查奖',async()=>{
  const agent=async(q,h)=>({tool_calls:[call(h.length?'awards':'competitions','工训')]});
  const a=await run('工训赛',get,agent,1),b=await run('工训赛',get,agent,2);
  assert.equal(a.trace.length,1);assert.ok(b.sources.some(x=>x.name==='awards'));
});
test('模型超时回退',async()=>assert.equal((await run('工训赛',get,async()=>{throw Error()})).mode,'站内检索'));
test('HTTP 访客查询、内部请求、参数和限流',async t=>{
  const app=require('express')();app.use(require('express').json());
  const server=app.listen(0,'127.0.0.1');
  await require('events').once(server,'listening');t.after(()=>server.close());
  const port=server.address().port;
  app.get('/api/competitions',(_,res)=>res.json(db.competitions));
  mount(app,port,async()=>({tool_calls:[call('competitions','工训')]}));
  const send=(question)=>fetch('http://127.0.0.1:'+port+'/api/agent/chat',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({question})});
  assert.equal((await send('')).status,400);
  assert.ok((await (await send('工训')).json()).sources.length);
  for(let i=0;i<8;i++)await send('');
  assert.equal((await send('x')).status,429);
});
test('保留同级奖项的真实条数，赛道与年份筛选',async()=>{
 const r=await run('2025年工训赛垃圾分类赛道获奖',get);
 assert.equal(r.sources.length,2);
 assert.equal(r.sources.reduce((n,s)=>n+s.count,0),4);
 assert.equal(r.sources.find(s=>s.text.includes('二等奖')).ids.length,3);
 assert.equal((await run('2023年工训赛获奖',get)).sources.length,0);
});
test('会话主题继承与过期',async()=>{
 const {followup}=require('./agent');
 const ctx={title:db.competitions[0].title,year:'2025',at:Date.now()};
 const q=followup('那垃圾分类赛道呢',ctx);
 assert.ok(q.includes('2025'));
 assert.equal((await run(q,get)).sources.length,2);
 assert.equal(followup('那2024年呢',{...ctx,at:1}),'那2024年呢');
 assert.equal(followup('那机创赛呢',ctx),'那机创赛呢');
});
test('模型选错赛事时不展示其他赛事的获奖记录',async()=>{
 const planner=async()=>({tool_calls:[{id:'wrong',function:{name:'awards',arguments:JSON.stringify({keyword:'机创赛'})}}]});
 const r=await run('工训赛获奖',get,planner);
 assert.equal(r.sources.length,0);
 assert.equal(r.trace[0].status,'empty');
});
