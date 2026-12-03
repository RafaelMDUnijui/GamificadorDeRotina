import {randomUUID,randomBytes,scrypt,timingSafeEqual,createHash} from 'node:crypto';
import {promisify} from 'node:util';
import {validateTask,validateAuth,payload} from './validate.js';
const derive=promisify(scrypt);
const digest=s=>createHash('sha256').update(s).digest('hex');
const hash=async(p,s)=>(await derive(p,s,64)).toString('hex');
const norm=s=>s.trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const bad=(status,message,errors)=>Object.assign(new Error(message),{status,errors});
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const str=v=>typeof v==='string'?v:'';
const publicUser=({id,name,email})=>({id,name,email});
async function body(req){
 let raw=req.body;
 if(raw===undefined){let size=0;const chunks=[];for await(const chunk of req){const b=Buffer.from(chunk);size+=b.length;if(size>32768)throw bad(413,'Dados muito grandes.');chunks.push(b);}raw=Buffer.concat(chunks).toString();}
 try{if(Buffer.isBuffer(raw))raw=raw.toString();if(typeof raw==='string'){if(Buffer.byteLength(raw)>32768)throw bad(413,'Dados muito grandes.');raw=JSON.parse(raw);}if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error();if(Buffer.byteLength(JSON.stringify(raw))>32768)throw bad(413,'Dados muito grandes.');return raw;}catch(e){if(e.status)throw e;throw bad(400,'JSON inválido.');}
}
export function createHandler(store){
 async function auth(req){const token=/^Bearer ([a-f0-9]{64})$/.exec(req.headers.authorization||'')?.[1];if(!token)throw bad(401,'Sessão inválida. Entre novamente.');const key=digest(token),session=await store.session(key);if(!session)throw bad(401,'Sessão expirada. Saia e entre novamente.');return {id:session.id,key};}
 async function issue(user){const token=randomBytes(32).toString('hex'),expires=Date.now()+86400000;await store.issue(digest(token),user.id,expires);return {user:publicUser(user),token,expires};}
 return async(req,res)=>{
 const send=(status,data)=>{res.statusCode=status;res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store');res.end(status===204?undefined:JSON.stringify(data));};
 try{
 const url=new URL(req.url,'http://localhost');const path=url.pathname==='/api/handler'?(typeof req.query?.route==='string'?req.query.route:url.searchParams.get('route')):url.pathname;const method=req.method;
 if((path==='/health'||path==='/api/health')&&method==='GET'){await store.health();return send(200,{status:'ok'});}
 if(method==='POST'&&(path==='/api/auth/register'||path==='/api/auth/login')){
 const b=await body(req),register=path.endsWith('/register');const v={name:str(b.name),email:str(b.email),password:str(b.password),confirm:str(b.confirm)};const errors=validateAuth(v,register);if(v.password.length>128)errors.password='Use até 128 caracteres.';if(v.email.length>254)errors.email='E-mail muito longo.';if(v.name.length>100)errors.name='Nome muito longo.';if(Object.keys(errors).length)throw bad(400,'Revise os campos.',errors);
 const email=v.email.trim().toLowerCase();let user=await store.userByEmail(email);
 if(register){if(user)throw bad(409,'Este e-mail já foi cadastrado.');const salt=randomBytes(16).toString('hex');try{user=await store.createUser({id:randomUUID(),name:v.name.trim(),email,salt,passwordHash:await hash(v.password,salt)});}catch(e){if(e.code==='23505')throw bad(409,'Este e-mail já foi cadastrado.');throw e;}}
 else{const candidate=await hash(v.password,user?.salt||'0'.repeat(32));if(!user||!timingSafeEqual(Buffer.from(candidate,'hex'),Buffer.from(user.passwordHash,'hex')))throw bad(401,'E-mail ou senha incorretos.');}
 return send(register?201:200,await issue(user));}
 if(path==='/api/auth/logout'&&method==='POST'){await store.revoke((await auth(req)).key);return send(204);}
 if(path==='/api/tasks'||path?.startsWith('/api/tasks/')){
 const {id:owner}=await auth(req);const id=path==='/api/tasks'?null:path.slice('/api/tasks/'.length);if(id!==null&&!uuid.test(id))throw bad(404,'Tarefa não encontrada.');
 if(!id&&method==='GET')return send(200,await store.list(owner));
 if((!id&&method==='POST')||(id&&method==='PUT')){
 const raw=await body(req);const b={name:str(raw.name),category:raw.category,frequency:str(raw.frequency),target:typeof raw.target==='number'||typeof raw.target==='string'?raw.target:NaN,time:str(raw.time),plan:str(raw.plan),days:raw.days??[]};const errors=validateTask(b);if(Object.keys(errors).length)throw bad(400,'Dados inválidos.',errors);let task;try{task=id?await store.update(owner,id,norm(b.name),payload(b)):await store.create(owner,randomUUID(),norm(b.name),payload(b));}catch(e){if(e.code==='23505')throw bad(409,'Nome de tarefa já utilizado.',{name:'Já existe uma tarefa com esse nome.'});throw e;}if(!task)throw bad(404,'Tarefa não encontrada.');return send(id?200:201,task);}
 if(id){if(method==='GET'){const task=await store.get(owner,id);if(!task)throw bad(404,'Tarefa não encontrada.');return send(200,task);}if(method==='DELETE'){if(!await store.remove(owner,id))throw bad(404,'Tarefa não encontrada.');return send(204);}if(method==='PATCH'){const {date}=await body(req);if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)throw bad(400,'Data inválida.');const task=await store.toggle(owner,id,date);if(!task)throw bad(404,'Tarefa não encontrada.');return send(200,task);}}
 }
 return send(404,{message:'Rota não encontrada.'});
 }catch(e){if(!e.status)console.error('API error:',e.code||e.name);return send(e.status||500,{message:e.status?e.message:'Erro interno do servidor.',...(e.errors?{errors:e.errors}:{})});}
 };
}
