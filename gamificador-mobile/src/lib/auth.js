// Token e dados públicos protegidos pelo armazenamento nativo. Senha nunca persistida.
import * as SecureStore from 'expo-secure-store';
import {authApi,setToken,BASE_URL} from './api';
const KEY='rotina.session.v3';
let session=null;
export async function getSession(){
 const raw=await SecureStore.getItemAsync(KEY);if(!raw)return null;
 let saved;try{saved=JSON.parse(raw);}catch{await SecureStore.deleteItemAsync(KEY);return null;}
 if(saved.base!==BASE_URL||saved.expires<=Date.now()||!saved.user?.id||!saved.token){await SecureStore.deleteItemAsync(KEY);setToken(null);return null;}
 session=saved.user;setToken(saved.token);return session;
}
export async function authenticate(v,register){
 const data=await (register?authApi.register(v):authApi.login({email:v.email,password:v.password}));
 setToken(data.token);session=data.user;
 // Local v2 compatibility: its sessions are invalidated on server restart.
 try{await SecureStore.setItemAsync(KEY,JSON.stringify({base:BASE_URL,user:data.user,token:data.token,expires:data.expires||Date.now()+86400000}));}catch{ /* continue in memory if storage fails */ }
 return session;
}
export async function logout(){
 try{await authApi.logout();}catch{}finally{setToken(null);session=null;await SecureStore.deleteItemAsync(KEY);}
}
