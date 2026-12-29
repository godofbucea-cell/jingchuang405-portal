// Local fixture reads the same publicly served fields. No real user conversations.
const fs=require('node:fs');
const {run,decide,lessons}=require('./agent');
const db=require('./data/database.json');
const live=process.argv.includes('--live');
const groups=['multi','multi','simple','multi','empty','simple','empty','multi','simple','boundary'];
const cases=[
 ['嵌入式两周备赛计划',r=>r.plan.length===4&&r.plan.at(-1).end===14&&r.plan.every(p=>p.items.every(i=>r.sources[i.ref-1].name==='tutorials'))],
 ['视觉2天备赛计划',r=>r.plan.length===2&&r.plan.flatMap(p=>p.items).length===4],
 ['工训赛有哪些奖项',r=>r.sources.reduce((a,s)=>a+(s.count||0),0)===14],
 ['2025年工训赛垃圾分类赛道二等奖有几项',r=>r.sources.length===1&&r.sources[0].count===3],
 ['2023年工训赛获奖',r=>!r.sources.length&&r.trace.some(t=>t.name==='awards'&&t.status==='empty')],
 ['嵌入式怎么入门',r=>['Arduino','STM32'].every(k=>r.sources.some(s=>s.text.includes(k)))],
 ['火星锦标赛',r=>!r.sources.length&&r.trace.some(t=>t.status==='empty')],
 ['机创赛怎么准备，得过什么奖',r=>['awards','tutorials'].every(k=>r.sources.some(s=>s.name===k))],
 ['最新资讯',r=>r.sources.some(s=>s.name==='news'&&s.text.includes(db.news[0].title))],
 ['工训赛报名截止时间',r=>r.answer.includes('不能确认')&&!r.sources.some(s=>s.name==='countdowns')]
];
async function read(url){
 if(url==='/api/tutorials')return lessons();
 if(url.endsWith('/awards'))return db.competitions.find(c=>c.id===url.split('/')[3]).awards;
 const key=url.split('/')[2];
 if(!['competitions','members','news','countdowns'].includes(key))throw Error('invalid route');
 return db[key];
}
async function main(){
 if(live&&!(process.env.AGENT_API_URL&&process.env.AGENT_MODEL&&process.env.AGENT_API_KEY))throw Error('Missing model settings');
 const report=[];
 for(const rounds of live?[0,1,2]:[0]){
   const samples=[];
   for(const [index,[question,check]] of cases.entries()){
     const start=performance.now();
     const r=await run(question,read,rounds?decide:null,rounds||1);
     const {decisions,outcome,stop,reads,retries}=r.audit;
     const tokens=decisions.every(d=>Number.isInteger(d.tokens))?decisions.reduce((n,d)=>n+d.tokens,0):null;
     samples.push({question,group:groups[index],pass:Boolean(check(r)&&['matched','empty'].includes(outcome)&&(!rounds||r.mode==='模型工具调用')),mode:r.mode,
       outcome,stop,reads,retries,tokens,modelCalls:decisions.length,
       tools:r.trace.map(t=>t.name+'/'+t.status),ms:+(performance.now()-start).toFixed(2)});
   }
   const groupsReport={};
   for(const group of new Set(groups)){
     const subset=samples.filter(s=>s.group===group);
     groupsReport[group]={passed:subset.filter(s=>s.pass).length,total:subset.length};
   }
   const passed=samples.filter(s=>s.pass).length;
   const paired=rounds?samples.reduce((a,s,i)=>{
     const baseline=report[0].samples[i];
     if(s.pass!==baseline.pass)a[s.pass?'wins':'losses']++;
     else a.ties++;
     return a;
   },{wins:0,losses:0,ties:0}):null;
   const latency=samples.map(s=>s.ms).sort((a,b)=>a-b);
   report.push({strategy:['fixed','single','two_round'][rounds],rounds,passed,total:samples.length,
     p95ms:latency[Math.ceil(latency.length*.95)-1],groups:groupsReport,pairedAgainstFixed:paired,
     tokensPerSuccess:passed&&samples.every(s=>s.tokens!==null)?samples.reduce((n,s)=>n+s.tokens,0)/passed:null,
     samples});
 }
 console.log(JSON.stringify(report.map(({rounds,passed,total})=>({rounds,passed,total}))));
 fs.writeFileSync(live?'live-evaluation.json':'local-evaluation.json',JSON.stringify(report,null,2));
 if(report.some(r=>r.passed!==r.total))process.exitCode=1;
}
main().catch(()=>{console.error('评测未完成，请检查配置和本地数据');process.exitCode=1});
