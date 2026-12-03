import { createServer } from 'node:http';
import { randomUUID, randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync, renameSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { validateTask, validateAuth, payload } from '../src/lib/validate.js';
const digest = value => createHash('sha256').update(value).digest('hex');
const norm = value => value.trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const publicUser = ({id,name,email}) => ({id,name,email});
const publicTask = ({ownerId,...task}) => task;
const bad = (status,message,errors) => Object.assign(new Error(message),{status,errors});
async function body(req) {
  let size=0; const chunks=[];
  for await(const chunk of req){size+=chunk.length;if(size>32768)throw bad(413,'Dados muito grandes.');chunks.push(chunk);}
  try {const data=JSON.parse(Buffer.concat(chunks).toString());if(!data||typeof data!=='object'||Array.isArray(data))throw Error();return data;}catch{throw bad(400,'JSON inválido.');}
}
function passwordHash(password,salt){return scryptSync(password,salt,64).toString('hex');}
function taskInput(b){return {name:typeof b.name==='string'?b.name:'',category:b.category,frequency:typeof b.frequency==='string'?b.frequency:'',target:typeof b.target==='number'||typeof b.target==='string'?b.target:NaN,time:typeof b.time==='string'?b.time:'',plan:typeof b.plan==='string'?b.plan:'',days:b.days===undefined?[]:b.days};}
export function createApi({file=resolve('server/data/db.json')}={}) {
  let db=existsSync(file)?JSON.parse(readFileSync(file,'utf8')):{users:[],tasks:[]};
  const sessions=new Map();
  function persist(next){mkdirSync(dirname(file),{recursive:true});const tmp=file+'.tmp';writeFileSync(tmp,JSON.stringify(next,null,2),{mode:0o600});renameSync(tmp,file);db=next;}
  function issue(user){const token=randomBytes(32).toString('hex');sessions.set(digest(token),{id:user.id,expires:Date.now()+86400000});return {user:publicUser(user),token};}
  function auth(req){const token=/^Bearer ([a-f0-9]{64})$/.exec(req.headers.authorization||'')?.[1];const key=token&&digest(token);const session=key&&sessions.get(key);if(!session||session.expires<Date.now()){if(key)sessions.delete(key);throw bad(401,'Sessão inválida. Entre novamente.');}return {id:session.id,key};}
  return createServer(async(req,res)=>{
    const send=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(status===204?undefined:JSON.stringify(data));};
    try{
      const url=new URL(req.url,'http://localhost');const path=url.pathname;const method=req.method;
      if(path==='/health'&&method==='GET')return send(200,{status:'ok'});
      if(method==='POST'&&(path==='/api/auth/register'||path==='/api/auth/login')){
        const b=await body(req);const register=path.endsWith('/register');const v={name:typeof b.name==='string'?b.name:'',email:typeof b.email==='string'?b.email:'',password:typeof b.password==='string'?b.password:'',confirm:typeof b.confirm==='string'?b.confirm:''};
        const errors=validateAuth(v,register);if(v.password.length>128)errors.password='Use até 128 caracteres.';if(v.email.length>254)errors.email='E-mail muito longo.';if(v.name.length>100)errors.name='Nome muito longo.';if(Object.keys(errors).length)throw bad(400,'Revise os campos.',errors);
        const email=v.email.trim().toLowerCase();let user=db.users.find(u=>u.email===email);
        if(register){if(user)throw bad(409,'Este e-mail já foi cadastrado.');const salt=randomBytes(16).toString('hex');user={id:randomUUID(),name:v.name.trim(),email,salt,passwordHash:passwordHash(v.password,salt)};persist({...db,users:[...db.users,user]});}
        else {const candidate=passwordHash(v.password,user?.salt||'0'.repeat(32));if(!user||!timingSafeEqual(Buffer.from(candidate,'hex'),Buffer.from(user.passwordHash,'hex')))throw bad(401,'E-mail ou senha incorretos.');}
        return send(register?201:200,issue(user));
      }
      if(path==='/api/auth/logout'&&method==='POST'){sessions.delete(auth(req).key);return send(204);}
      if(path==='/api/tasks'||path.startsWith('/api/tasks/')){
        const {id:ownerId}=auth(req);const id=path==='/api/tasks'?null:decodeURIComponent(path.slice('/api/tasks/'.length));
        if(!id&&method==='GET')return send(200,db.tasks.filter(t=>t.ownerId===ownerId).map(publicTask));
        if((!id&&method==='POST')||(id&&method==='PUT')){
          const b=taskInput(await body(req));const errors=validateTask(b);if(!['daily','weekly','monthly'].includes(b.frequency))errors.frequency='Escolha a frequência.';if(Object.keys(errors).length)throw bad(400,'Dados inválidos.',errors);
          const existing=id?db.tasks.find(t=>t.id===id&&t.ownerId===ownerId):null;if(id&&!existing)throw bad(404,'Tarefa não encontrada.');
          if(db.tasks.some(t=>t.ownerId===ownerId&&t.id!==id&&norm(t.name)===norm(b.name)))throw bad(409,'Nome de tarefa já utilizado.',{name:'Já existe uma tarefa com esse nome.'});
          const task={...payload(b),id:id||randomUUID(),ownerId,checkins:existing?.checkins||[]};persist({...db,tasks:existing?db.tasks.map(t=>t.id===id?task:t):[...db.tasks,task]});return send(existing?200:201,publicTask(task));
        }
        if(id){const b=method==='PATCH'?await body(req):null;const task=db.tasks.find(t=>t.id===id&&t.ownerId===ownerId);if(!task)throw bad(404,'Tarefa não encontrada.');
          if(method==='GET')return send(200,publicTask(task));
          if(method==='DELETE'){persist({...db,tasks:db.tasks.filter(t=>t.id!==id)});return send(204);}
          if(method==='PATCH'){const date=b.date;if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)throw bad(400,'Data inválida.');const updated={...task,checkins:task.checkins.includes(date)?task.checkins.filter(d=>d!==date):[...task.checkins,date]};persist({...db,tasks:db.tasks.map(t=>t.id===id?updated:t)});return send(200,publicTask(updated));}
        }
      }
      return send(404,{message:'Rota não encontrada.'});
    }catch(e){return send(e.status||500,{message:e.status?e.message:'Erro interno do servidor.',...(e.errors?{errors:e.errors}:{})});}
  });
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){const port=Number(process.env.PORT||3001);createApi().listen(port,'0.0.0.0',()=>console.log(`API local: http://localhost:${port}/health`));}
