const {run}=require('./agent');
const test=require('node:test'),assert=require('node:assert/strict');
const db=require('./data/database.json');
test('日常对话不查赛事，模型断开时也能自然回应',async t=>{
 const {augment}=require('./agent');
 t.mock.method(global,'fetch',async()=>{throw Error('offline')});
 for(const q of ['你好啊','哈喽！','Hi 👋','在吗？','谢谢你','你能做什么？','再见']){
   const r=await run(q,()=>assert.fail());
   await augment(q,r);
   assert.equal(r.audit.outcome,'conversation');
   assert.equal(r.audit.generation.status,'fallback');
   assert.doesNotMatch(r.answer,/未查到/);
 }
});
test('带附加问题的 Python 入门能匹配到站内教程',async()=>{
 const r=await run('Python入门，怎样验证自己写的程序是对的？',async()=>require('./agent').lessons());
 assert.deepEqual(r.sources.map(s=>s.title),['Python 编程基础']);
});
test('本机模型仅选择有效记录编号，不转发云端密钥或改写奖项',async t=>{
 const {augment}=require('./agent');
 const saved={...process.env};
 t.after(()=>{process.env=saved});
 Object.assign(process.env,{AGENT_API_URL:'http://127.0.0.1:8345/v1/chat/completions',AGENT_MODEL:'fixture',AGENT_API_KEY:'fixture'});
 let content='99';
 t.mock.method(global,'fetch',async(url,opts)=>{
   assert.equal(opts.headers.Authorization,undefined);
   return Response.json({choices:[{message:{content}}],usage:{total_tokens:12}});
 });
 const result=await run('工训赛',async()=>db.competitions);
 await augment('工训赛',result);
 assert.equal(result.explanation,undefined);
 assert.equal(result.audit.generation.status,'invalid_reference');
 content='1';
 await augment('工训赛',result);
 assert.equal(result.explanation,'相关记录 [1] '+result.sources[0].text);
 assert.equal(result.audit.generation.tokens,12);
});
test('无结果和成员查询不送入本地生成',async t=>{
 const {augment}=require('./agent');
 let calls=0;
 t.mock.method(global,'fetch',async()=>{calls++;throw Error()});
 for(const q of ['火星锦标赛','成员测试甲']){
   const r=await run(q,async()=>[{name:'测试甲',role:'队员'}]);
   await augment(q,r);
 }
 assert.equal(calls,0);
});
test('教程标题优先，标题未命中时用正文证据回答',async()=>{
 const read=async()=>require('./agent').lessons();
 for(const [q,title,term] of [['定时器怎么学','STM32','定时器'],['PID控制入门','机器人运动控制','PID控制']]){
   const r=await run(q,read);
   assert.ok(r.sources.some(s=>s.title.includes(title)&&s.text.includes(term)));
 }
 const python=await run('Python入门',read);
 assert.ok(python.sources.length&&python.sources.every(s=>s.title.includes('Python')));
});
test('缺少方向或赛事时先澄清，不发起工具和模型调用',async()=>{
 let calls=0;
 for(const q of ['怎么入门？','2025年获奖记录','怎么备赛']){
   const r=await run(q,()=>calls++,()=>calls++);
   assert.equal(r.audit.outcome,'clarify');
   assert.equal(r.sources.length,0);
 }
 assert.equal(calls,0);
});
test('站内资讯',async()=>{
 const r=await run('最新资讯',async()=>db.news);
 assert.ok(r.sources.length && r.sources[0].name==='news');
});
test('工具不可用时提示',async()=>{
 const r=await run('工训赛',async()=>{throw Error()});
 assert.match(r.answer,/不可用/);
 assert.doesNotMatch(r.answer,/未查到/);
 assert.equal(r.audit.outcome,'failed');
});
test('短暂超时只重试一次，同一资源的并行工具共享重试',async()=>{
 let reads=0;
 const r=await run('嵌入式入门',async()=>{
   if(++reads===1)throw new DOMException('fixture','TimeoutError');
   return require('./agent').lessons();
 });
 assert.equal(reads,2);
 assert.equal(r.audit.retries,1);
 assert.equal(r.audit.outcome,'matched');
 assert.equal(r.sources.length,4);
});
test('持续故障达到上限，不泄露异常文本',async()=>{
 const r=await run('工训赛',async()=>{throw Object.assign(Error('secret'),{status:503})});
 assert.equal(r.audit.reads,2);
 assert.equal(r.trace[0].error,'unavailable');
 assert.ok(!JSON.stringify(r).includes('secret'));
});
test('依赖拒绝不重试，不查奖项详情，独立教程仍能返回',async()=>{
 const urls=[];
 const r=await run('机创赛怎么准备，得过什么奖',async url=>{
   urls.push(url);
   if(url==='/api/tutorials')return require('./agent').lessons();
   throw Object.assign(Error(),{status:403});
 });
 assert.equal(urls.length,2);
 assert.equal(r.audit.retries,0);
 assert.equal(r.audit.outcome,'partial');
 assert.match(r.answer,/无访问权限/);
 assert.ok(r.sources.length&&r.sources.every(s=>s.name==='tutorials'));
});
test('两轮追踪保留调用顺序、用量和重复终止原因，日志不含查询原文',async()=>{
 const r=await run('工训赛测试字串',async()=>db.competitions,async()=>({
   usage:{total_tokens:23},tool_calls:[{id:'fixture',function:{name:'competitions',arguments:'{"keyword":"工训"}'}}]
 }));
 assert.deepEqual(r.trace.map(t=>t.callId),['1-1','2-1']);
 assert.equal(r.audit.stop,'duplicate');
 assert.deepEqual(r.audit.decisions.map(d=>d.tokens),[23,23]);
 assert.doesNotMatch(JSON.stringify([r.trace,r.audit]),/测试字串|工训/);
});
test('成员字段最小化',async()=>{
 const r=await run('成员测试甲',async()=>[{name:'测试甲',role:'队员',resume:'secret'}]);
 assert.equal(r.sources.length,1);
 assert.ok(!JSON.stringify(r).includes('secret'));
});
test('过期时间不展示',async()=>{
 const r=await run('赛事倒计时',async()=>({data:[{title:'测试',targetDate:'2020-10-01T08:00'}]}));
 assert.equal(r.sources.length,0);
});
test('兼容接口请求和工具结果回传，不发送真实网络请求',async t=>{
 const {decide}=require('./agent');
 const saved={...process.env};
 Object.assign(process.env,{AGENT_MODEL:'fixture',AGENT_API_URL:'https://example.invalid/v1/chat/completions',AGENT_API_KEY:'fixture'});
 t.after(()=>{process.env=saved});
 let n=0;
 t.mock.method(global,'fetch',async (url,opts)=>{
   const input=JSON.parse(opts.body);
   assert.equal(input.tools.length,6);
   if(++n===2)assert.equal(input.messages.at(-1).role,'tool');
   return Response.json({choices:[{message:n===1?{tool_calls:[{id:'call1',type:'function',function:{name:'competitions',arguments:JSON.stringify({keyword:'工训'})}}]}:{content:'此处的无依据文本不得展示'}}]});
 });
 const r=await run('工训赛',async()=>db.competitions,decide);
 assert.equal(n,2); assert.ok(r.sources.length);
 assert.ok(!r.answer.includes('无依据文本'));
});
