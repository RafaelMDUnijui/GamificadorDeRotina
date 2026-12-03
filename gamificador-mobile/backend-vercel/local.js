import {createServer} from 'node:http';
import handler from './api/handler.js';
createServer(handler).listen(Number(process.env.PORT||3001),'0.0.0.0',()=>console.log('API PostgreSQL local: porta 3001'));
