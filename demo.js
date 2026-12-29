// Local, disposable and loopback-only. Never write accounts to tracked data.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {randomBytes}=require('node:crypto');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'jc405-demo-'));
const password=randomBytes(12).toString('hex');
const source=JSON.parse(fs.readFileSync(path.join(__dirname,'data/database.json'),'utf8'));
const {competitions,members,news,countdowns}=source;
fs.writeFileSync(path.join(dir,'database.json'),JSON.stringify({
  competitions,members:members.map(({id,name,role,category})=>({id,name,role,category})),
  news,countdowns,admins:[],messages:[]
}));
Object.assign(process.env,{SESSION_SECRET:randomBytes(32).toString('hex'),ADMIN_USERNAME:'demo',
  ADMIN_PASSWORD:password,NODE_ENV:'development',PORT:'3405'});
process.on('exit',()=>fs.rmSync(dir,{recursive:true,force:true}));
process.on('SIGINT',()=>process.exit(0));
console.log('仅供本机测试，临时数据随退出清除。登录 http://127.0.0.1:3405/admin/login');
console.log('账号 demo ，本次密码',password);
global.jcDemoDir=dir;
require('./server');
