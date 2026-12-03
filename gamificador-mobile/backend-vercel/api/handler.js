import pg from 'pg';
import {createStore} from '../lib/store.js';
import {createHandler} from '../lib/handler.js';
let handler;
export default async function(req,res){
 if(!process.env.DATABASE_URL){res.statusCode=503;res.setHeader('Content-Type','application/json');return res.end(JSON.stringify({message:'Banco não configurado.'}));}
 if(!handler){const pool=new pg.Pool({connectionString:process.env.DATABASE_URL,max:3,idleTimeoutMillis:10000,connectionTimeoutMillis:10000});pool.on('error',()=>console.error('Conexão ociosa encerrada.'));handler=createHandler(createStore((sql,params)=>pool.query(sql,params)));}
 return handler(req,res);
}
