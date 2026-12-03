import {iso,progress} from './streak.js';
const weekdays=['sun','mon','tue','wed','thu','fri','sat'];
// Rolling window; local calendar dates (not UTC). Keep under iOS's pending limit.
export function planReminders(tasks,now=new Date(),limit=60,days=14){
 const result=[];const today=iso(now);
 for(const t of tasks){
  if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(t.time)||!t.id)continue;
  const [hour,minute]=t.time.split(':').map(Number);
  for(let n=0;n<days;n++){
   const date=new Date(now);date.setDate(date.getDate()+n);date.setHours(hour,minute,0,0);
   const day=iso(date);
   if(date<=now||t.days?.length&&!t.days.includes(weekdays[date.getDay()])||t.checkins?.includes(day))continue;
   // Suppress today's reminder when the goal for this period is already fulfilled.
   if(day===today&&progress(t,today)>=t.target)continue;
   result.push({taskId:t.id,name:t.name,at:date.getTime(),key:`${t.id}:${date.getTime()}`});
  }
 }
 result.sort((a,b)=>a.at-b.at||a.key.localeCompare(b.key));return result.slice(0,limit);
}
