import React,{useEffect,useState,useRef} from 'react';
import {Alert,AppState,BackHandler,StatusBar,Text,View} from 'react-native';
import {SafeAreaProvider,SafeAreaView} from 'react-native-safe-area-context';
import AuthScreen from './src/screens/AuthScreen';
import TaskList from './src/screens/TaskList';
import TaskForm from './src/screens/TaskForm';
import Progress from './src/screens/Progress';
import Connection from './src/screens/Connection';
import Reminders from './src/screens/Reminders';
import {C,s,Loading,Button} from './src/components/ui';
import {getSession,logout} from './src/lib/auth';
import {setNetworkFailure} from './src/lib/api';
import {useTasks} from './src/lib/useTasks';
import {clearReminders,reminderEnabled,enableReminders,disableReminders,syncReminders} from './src/lib/reminders';
function Root(){
 const [user,setUser]=useState(null),[ready,setReady]=useState(false),[bootError,setBootError]=useState('');
 const [screen,setScreen]=useState('list'),[editing,setEditing]=useState(null),[failure,setFailure]=useState(false);
 const [enabled,setEnabled]=useState(false),[prefReady,setPrefReady]=useState(false),[count,setCount]=useState(0),[remError,setRemError]=useState(''),[revision,setRevision]=useState(0);
 const model=useTasks();const signingOut=useRef(false);
 async function boot(){try{const u=await getSession();if(!u)await clearReminders().catch(()=>{});setUser(u);setBootError('');}catch{setBootError('Não foi possível carregar a sessão.');}finally{setReady(true);}}
 useEffect(()=>{boot();},[]);
 useEffect(()=>{if(!user)return;let active=true;setPrefReady(false);reminderEnabled(user.id).then(v=>{if(active){setEnabled(v);setPrefReady(true);}}).catch(()=>{if(active)setRemError('Não foi possível ler as preferências de lembretes.');});model.refresh();return()=>{active=false;};},[user,model.refresh]);
 useEffect(()=>{if(!user)return;const sub=AppState.addEventListener('change',state=>{if(state==='active'&&!signingOut.current){setRevision(r=>r+1);model.refresh();}});return()=>sub.remove();},[user,model.refresh]);
 useEffect(()=>{if(!user||!prefReady||!model.loaded||!enabled||signingOut.current)return;let active=true;syncReminders(user.id,model.tasks).then(n=>{if(active){setCount(n);setRemError('');}}).catch(()=>{if(active)setRemError('Não foi possível agendar todos os lembretes. Confira permissões e tente novamente.');});return()=>{active=false;};},[user,prefReady,enabled,model.loaded,model.tasks,revision]);
 useEffect(()=>{if(screen==='form')return;const sub=BackHandler.addEventListener('hardwareBackPress',()=>{if(screen!=='list'){setScreen('list');return true;}return false;});return()=>sub.remove();},[screen]);
 const changeFailure=on=>{setNetworkFailure(on);setFailure(on);};
 async function signOut(){if(signingOut.current)return;signingOut.current=true;try{changeFailure(false);await clearReminders();await logout();setUser(null);model.clear();setEnabled(false);setPrefReady(false);setCount(0);setRemError('');setScreen('list');}catch{Alert.alert('Erro','Não foi possível concluir a saída. Tente novamente.');}finally{signingOut.current=false;}}
 async function changeReminders(on){if(on){if(!await enableReminders(user.id))throw new Error('Permissão negada. Habilite as notificações nas configurações do aparelho.');setEnabled(true);setPrefReady(true);setRevision(r=>r+1);}else{await disableReminders(user.id);setEnabled(false);setCount(0);setRemError('');}}
 function openForm(task){setEditing(task);setScreen('form');}
 const back=()=>setScreen('list');
 return <SafeAreaView style={s.page}><StatusBar barStyle="dark-content" backgroundColor={C.bg}/>{!ready?<View style={s.center}><Loading label="Carregando sessão…"/></View>:bootError?<View style={s.content}><Text style={s.error}>{bootError}</Text><Button label="Tentar novamente" onPress={boot}/></View>:!user?<AuthScreen onLogin={setUser}/>:screen==='form'?<TaskForm key={editing?.id||'new'} task={editing} onBack={back} onSaved={task=>{model.saved(task);back();}}/>:screen==='progress'?<Progress tasks={model.tasks} onBack={back}/>:screen==='connection'?<Connection failure={failure} onFailure={changeFailure} model={model} onBack={back}/>:screen==='reminders'?<Reminders user={user} enabled={enabled} count={count} error={remError} loaded={model.loaded} onChange={changeReminders} onBack={back}/>:<TaskList user={user} model={model} onNew={()=>openForm(null)} onEdit={openForm} onProgress={()=>setScreen('progress')} onSettings={()=>setScreen('connection')} onReminders={()=>setScreen('reminders')} onLogout={signOut}/>}</SafeAreaView>;
}
export default function App(){return <SafeAreaProvider><Root/></SafeAreaProvider>;}
