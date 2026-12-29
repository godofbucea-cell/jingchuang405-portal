import { useState } from 'react';
import { Link } from 'react-router-dom';
import './Agent.css';

export default function Agent(){
  const [open,toggle]=useState(false), [question,set]=useState('');
  const [fresh,reset]=useState(true);
  const [busy,wait]=useState(false), [messages,save]=useState([]);
  async function ask(q){
    if(!q.trim()||busy)return;
    wait(true);set('');
    let data;
    try{
      const r=await fetch('/api/agent/chat',{method:'POST',credentials:'same-origin',
        headers:{'Content-Type':'application/json'},body:JSON.stringify({question:q,reset:fresh})});
      data=await r.json();
      if(r.ok)reset(false);
      if(!r.ok)data={answer:data.message||'请求失败，请稍后重试'};
    }catch{ data={answer:'暂时无法连接站内服务，请稍后重试。'} }
    save(old=>[{q,...data},...old].slice(0,8));wait(false);
  }
  return <aside className="jc-agent">
    {open&&<section aria-label="竞赛助手">
      <header>精创405 · 竞赛助手<button onClick={()=>toggle(false)} aria-label="关闭">×</button></header>
      <div className="agent-control"><small>{messages[0]?.topic||'聊聊竞赛、学习和备赛'}</small>
      <button disabled={busy} onClick={()=>{save([]);set('');reset(true)}}>新对话</button></div>
      <div>{(messages[0]?.topic?.includes('工训赛')?['那垃圾分类赛道呢','那2025年呢']:['工训赛获奖情况','嵌入式两周备赛计划']).map(q=><button key={q} disabled={busy} onClick={()=>ask(q)}>{q}</button>)}</div>
      <form onSubmit={e=>{e.preventDefault();ask(question)}}>
        <input aria-label="消息内容" maxLength={500} value={question} onChange={e=>set(e.target.value)} placeholder="想聊点什么？"/>
        <button disabled={busy||!question.trim()}>发送</button>
      </form>
      <div aria-live="polite">{busy&&'正在回复…'}
      {messages.map((m,i)=><article key={i}>
        <strong>{m.q}</strong>{m.continued&&<small>沿用上次赛事 · {m.topic||'未找到匹配记录'}</small>}<p>{m.answer}</p>
        {m.explanation&&<div className="agent-stage"><b>{m.mode}</b><p style={{whiteSpace:'pre-line'}}>{m.explanation}</p></div>}
        {m.audit?.generation&& !m.explanation&&<small>{m.mode}</small>}
        {m.plan?.map(stage=><div className="agent-stage" key={stage.start}>
          <b>第 {stage.start===stage.end?stage.start:stage.start+'–'+stage.end} 天</b>
          {stage.items.map(({ref,task})=><p key={ref}><Link to={m.sources[ref-1].href} onClick={()=>toggle(false)}>[{ref}] {m.sources[ref-1].title}</Link><br/>{task}</p>)}
        </div>)}
        {m.sources?.map((s,j)=>m.plan?.length&&s.name==='tutorials'?null:<p key={j}><Link to={s.href} onClick={()=>toggle(false)}>{j+1}. {s.text}</Link>{s.count&&<b> × {s.count}</b>}</p>)}
        {!!m.trace?.length&&<details><summary>{m.mode} · 核对来源与查询过程</summary>
        {m.audit&&<small>查询用时 {m.audit.ms} ms · 站内请求 {m.audit.reads} 次 · 重试 {m.audit.retries} 次</small>}
        {m.trace.map((t,j)=><small key={j}>第 {t.round} 轮 · {t.name} · {t.error||t.status} · {t.ms} ms</small>)}
        {m.sources.map((s,j)=><small key={j}>[{j+1}] {s.url} {s.ids?.join('、')}</small>)}
        <small>请求编号 {m.id}</small></details>}
      </article>)}</div>
    </section>}
    {!open&&<button onClick={()=>toggle(true)}>✦ 竞赛助手</button>}
  </aside>;
}
