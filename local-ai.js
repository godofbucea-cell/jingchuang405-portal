const path=require('node:path');
const fs=require('node:fs');
const crypto=require('node:crypto');
const {spawn}=require('node:child_process');
const {setTimeout:delay}=require('node:timers/promises');
const dir=path.resolve(__dirname,'../本地模型405');
const small=process.argv.includes('--small');
const mid=process.argv.includes('--1.7b')||process.argv.includes('--mid');
const model=small?'Qwen2.5-0.5B-Instruct':(mid?'Qwen3-1.7B':'Qwen3-8B');
const file=small?'qwen.gguf':(mid?'qwen3.gguf':'qwen3-8b.gguf');
const expected=small?'7671c0c304e6ce5a7fc577bcb12aba01e2c155cc2efd29b2213c95b18edaf6ed':
  (mid?'b139949c5bd74937ad8ed8c8cf3d9ffb1e99c866c823204dc42c0d91fa181897':
  'd98cdcbd03e17ce47681435b5150e34c1417f50b5c0019dd560e4882c5745785');
const base='http://127.0.0.1:8345';
const gpuExe=path.join(dir,'gpu/llama-server.exe');
const cpuExe=path.join(dir,'cpu/llama-server.exe');
const useGpu=fs.existsSync(gpuExe);
let child;
async function ready(){
  try{
    const r=await fetch(base+'/v1/models',{signal:AbortSignal.timeout(1500),redirect:'error'});
    return r.ok&&(await r.json()).data.some(m=>m.id===model);
  }catch{return false}
}
async function main(){
  if(!await ready()){
    const hash=crypto.createHash('sha256');
    for await(const chunk of fs.createReadStream(path.join(dir,file)))hash.update(chunk);
    if(hash.digest('hex')!==expected)
      throw Error('本地模型校验失败');
    const exe=useGpu?gpuExe:cpuExe;
    const args=['-m',file,'--alias',model,'--host','127.0.0.1','--port','8345',
      '-ngl',useGpu?'99':'0','-t',small||mid?'3':'6','-c',small||mid?'2048':'4096',
      '-np','1','-b',small||mid?'128':'256','-ub',small||mid?'64':'128','--no-webui',
      ...(small?[]:['--reasoning','off'])];
    child=spawn(exe,args,{cwd:dir,stdio:'ignore',windowsHide:true});
    child.on('error',()=>{console.error('无法启动本地模型服务');process.exit(1)});
    process.on('exit',()=>{if(child.exitCode===null)child.kill()});
    for(let i=0;i<90&&child.exitCode===null&&!await ready();i++)await delay(500);
    if(!await ready())throw Error('本地模型未就绪，请检查 8345 端口是否已被其他模型占用');
  }
  Object.assign(process.env,{AGENT_API_KEY:'',AGENT_MODEL:model,AGENT_API_URL:base+'/v1/chat/completions'});
  console.log(model,useGpu?'GPU':'CPU','· http://127.0.0.1:3405/');
  require('./demo');
}
main().catch(e=>{console.error(e.message);process.exit(1)});
