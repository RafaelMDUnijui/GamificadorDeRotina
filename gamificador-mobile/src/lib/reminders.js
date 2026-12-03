import * as Notifications from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import {Platform} from 'react-native';
import {planReminders} from './reminderPlan';
const CHANNEL='rotina-lembretes';const TAG='rotina-v3';
const preference=id=>`rotina.reminders.${id}`;
let queue=Promise.resolve();
function serial(fn){const next=queue.then(fn,fn);queue=next.catch(()=>{});return next;}
if(Platform.OS!=='web')Notifications.setNotificationHandler({handleNotification:async()=>({shouldShowBanner:true,shouldShowList:true,shouldPlaySound:true,shouldSetBadge:false})});
async function channel(){if(Platform.OS==='android')await Notifications.setNotificationChannelAsync(CHANNEL,{name:'Lembretes de tarefas',importance:Notifications.AndroidImportance.HIGH,sound:'default',vibrationPattern:[0,250,150,250]});}
async function permitted(request=false){if(Platform.OS==='web')return false;await channel();let p=await Notifications.getPermissionsAsync();if(!p.granted&&request&&p.canAskAgain)p=await Notifications.requestPermissionsAsync();return p.granted||p.ios?.status===Notifications.IosAuthorizationStatus.PROVISIONAL;}
export async function reminderEnabled(id){return await SecureStore.getItemAsync(preference(id))==='yes';}
export async function enableReminders(id){if(!await permitted(true))return false;await SecureStore.setItemAsync(preference(id),'yes');return true;}
export async function disableReminders(id){await SecureStore.deleteItemAsync(preference(id));await clearReminders();}
async function owned(){return (await Notifications.getAllScheduledNotificationsAsync()).filter(n=>n.content.data?.tag===TAG);}
export function clearReminders(){return serial(async()=>{if(Platform.OS==='web')return;for(const n of await owned())await Notifications.cancelScheduledNotificationAsync(n.identifier);for(const n of await Notifications.getPresentedNotificationsAsync())if(n.request.content.data?.tag===TAG)await Notifications.dismissNotificationAsync(n.request.identifier);});}
export function syncReminders(id,tasks){return serial(async()=>{
 if(Platform.OS==='web')return 0;
 const existing=await owned();
 if(!await reminderEnabled(id)||!await permitted()){for(const n of existing)await Notifications.cancelScheduledNotificationAsync(n.identifier);return 0;}
 const desired=planReminders(tasks,new Date(),59);const map=new Map(desired.map(x=>[x.key,x]));const kept=new Set();
 for(const n of existing){const d=n.content.data;if(d.key==='test'&&d.owner===id)continue;const want=map.get(d.key);if(d.owner!==id||!want||d.name!==want.name||kept.has(d.key)){await Notifications.cancelScheduledNotificationAsync(n.identifier);}else{kept.add(d.key);}}
 for(const x of desired){if(kept.has(x.key))continue;await Notifications.scheduleNotificationAsync({content:{title:'Hora de cuidar da sua rotina! 🔥',body:`Que tal realizar sua tarefa: ${x.name}?`,sound:'default',data:{tag:TAG,owner:id,key:x.key,name:x.name,taskId:x.taskId}},trigger:{type:Notifications.SchedulableTriggerInputTypes.DATE,date:new Date(x.at),channelId:CHANNEL}});}
 return desired.length;
});}
export function testReminder(id){return serial(async()=>{if(!await reminderEnabled(id)||!await permitted())throw new Error('Ative as notificações primeiro.');for(const n of await owned())if(n.content.data?.key==='test')await Notifications.cancelScheduledNotificationAsync(n.identifier);await Notifications.scheduleNotificationAsync({content:{title:'Seu lembrete chegou! 🔥',body:'Pequenos passos constroem grandes hábitos.',sound:'default',data:{tag:TAG,owner:id,key:'test'}},trigger:{type:Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,seconds:10,channelId:CHANNEL}});});}
