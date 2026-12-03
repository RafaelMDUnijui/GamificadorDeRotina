import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { createApi } from '../server/index.js';

test('HTTP real: autenticação, isolamento de todos os métodos e persistência', async () => {
  const dir=await mkdtemp(join(tmpdir(),'rotina-test-')); const file=join(dir,'db.json');
  let server; let base;
  async function start(){server=createApi({file});server.listen(0,'127.0.0.1');await once(server,'listening');base=`http://127.0.0.1:${server.address().port}`;}
  async function stop(){if(server?.listening)await new Promise(resolve=>server.close(resolve));}
  async function request(path,method='GET',data,token){const r=await fetch(base+path,{method,headers:{...(data!==undefined?{'Content-Type':'application/json'}:{}),...(token?{Authorization:`Bearer ${token}`}:{})},...(data!==undefined?{body:JSON.stringify(data)}:{})});return {status:r.status,data:r.status===204?null:await r.json()};}
  const user1={name:'Aluno A',email:'a@example.test',password:'senha-ficticia-A',confirm:'senha-ficticia-A'};
  const user2={name:'Aluno B',email:'b@example.test',password:'senha-ficticia-B',confirm:'senha-ficticia-B'};
  const task={name:'Estudar inglês',category:'Estudos',frequency:'weekly',target:3,time:'19:00',plan:'',days:[]};
  try {
    await start();
    assert.equal((await request('/health')).status,200);
    assert.equal((await request('/api/tasks')).status,401);
    const a=await request('/api/auth/register','POST',user1); const b=await request('/api/auth/register','POST',user2);
    assert.equal(a.status,201);assert.equal(b.status,201);assert.notEqual(a.data.user.id,b.data.user.id);
    assert.deepEqual(Object.keys(a.data.user).sort(),['email','id','name']);
    assert.equal((await request('/api/auth/register','POST',user1)).status,409);
    assert.equal((await request('/api/auth/login','POST',{email:user1.email,password:'senha-errada'})).status,401);
    const at=a.data.token,bt=b.data.token;
    assert.deepEqual((await request('/api/tasks','GET',undefined,at)).data,[]);
    const created=await request('/api/tasks','POST',{...task,ownerId:b.data.user.id},at);assert.equal(created.status,201);
    const id=created.data.id;const path='/api/tasks/'+id;
    assert.equal((await request('/api/tasks','GET',undefined,at)).data.length,1);
    assert.deepEqual((await request('/api/tasks','GET',undefined,bt)).data,[]);
    for(const [method,data] of [['GET',undefined],['PUT',task],['PATCH',{date:'2026-12-02'}],['DELETE',undefined]]) assert.equal((await request(path,method,data,bt)).status,404,method);
    assert.equal((await request('/api/tasks','POST',task,at)).status,409);
    assert.equal((await request('/api/tasks','POST',task,bt)).status,201);
    assert.equal((await request(path,'PUT',{...task,name:'Novo nome'},at)).data.name,'Novo nome');
    assert.deepEqual((await request(path,'PATCH',{date:'2026-12-02'},at)).data.checkins,['2026-12-02']);
    assert.equal((await request(path,'GET',undefined,at)).data.name,'Novo nome');
    const disk=await readFile(file,'utf8');assert.ok(!disk.includes(user1.password)&&!disk.includes(user2.password)&&!disk.includes(at));const saved=JSON.parse(disk);assert.equal(saved.users[0].passwordHash.length,128);assert.notEqual(saved.users[0].salt,saved.users[1].salt);
    assert.equal((await request('/api/auth/logout','POST',undefined,at)).status,204);assert.equal((await request('/api/tasks','GET',undefined,at)).status,401);
    await stop();await start();
    const login=await request('/api/auth/login','POST',{email:user1.email,password:user1.password});assert.equal(login.status,200);
    assert.equal((await request('/api/tasks','GET',undefined,login.data.token)).data.length,1);
    assert.equal((await request(path,'DELETE',undefined,login.data.token)).status,204);
    assert.deepEqual((await request('/api/tasks','GET',undefined,login.data.token)).data,[]);
    const other=await request('/api/auth/login','POST',{email:user2.email,password:user2.password});assert.equal((await request('/api/tasks','GET',undefined,other.data.token)).data.length,1);
  }finally{await stop();await rm(dir,{recursive:true,force:true});}
});
