// Run once for each local server. No external requests or user conversations.
const {run,augment,lessons}=require('./agent');
const fs=require('node:fs');
const db=require('./data/database.json');
const questions=['定时器怎么学','嵌入式两周备赛计划','我没有开发板，只能用电脑，嵌入式怎么入门？','Python入门，怎样验证自己写的程序是对的？','工训赛获奖情况'];
async function main(){
  const base='http://127.0.0.1:8345/v1';
  const model=(await (await fetch(base+'/models')).json()).data[0].id;
  if(!['Qwen2.5-0.5B-Instruct','Qwen3-1.7B','Qwen3-8B'].includes(model))throw Error('Unexpected model');
  Object.assign(process.env,{AGENT_MODEL:model,AGENT_API_URL:base+'/chat/completions'});
  const samples=[];
  for(const question of questions){
    const r=await run(question,async url=>{
      if(url==='/api/tutorials')return lessons();
      if(url==='/api/competitions')return db.competitions;
      return db.competitions.find(c=>c.id===url.split('/')[3]).awards;
    });
    await augment(question,r);
    const sample={question,...r.audit.generation,answer:r.explanation};
    console.log(sample);
    samples.push(sample);
  }
  fs.writeFileSync(model+'.json',JSON.stringify(samples,null,2)+'\n');
  if(samples.some(s=>s.status!=='ok'))process.exitCode=1;
}
main().catch(e=>{console.error(e.message);process.exitCode=1});

