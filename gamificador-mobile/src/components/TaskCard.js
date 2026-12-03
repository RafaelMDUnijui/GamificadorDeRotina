import React from 'react';
import { Text, View } from 'react-native';
import { C, s, Button } from './ui';
import { progress, streak, bestStreak, today, weekDays, UNIT } from '../lib/streak';
export default function TaskCard({ task, onToggle, onEdit, onDelete, busy }) {
    const p = progress(task), done = task.checkins.includes(today()), n = streak(task);
    return <View style={s.card}>
  <View style={[s.row, { justifyContent: 'space-between', alignItems: 'flex-start' }]}><View style={{ flex: 1, gap: 4 }}><Text style={s.h2}>{task.name}</Text><Text style={s.muted}>{task.category} · {task.time} · {task.target}x/{UNIT[task.frequency]}</Text></View><View style={{ backgroundColor: C.flameBg, padding: 10, borderRadius: 12, alignItems: 'center' }}><Text style={{ color: C.flame, fontWeight: '800', fontSize: 22 }}>🔥 {n}</Text><Text style={{ color: C.flame, fontSize: 12 }}>Recorde {bestStreak(task)}</Text></View></View>
  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>{weekDays(task).map(d => <View key={d.date} style={{ alignItems: 'center', gap: 4 }}><View accessibilityLabel={`${d.label}: ${d.done ? 'feito' : 'não feito'}`} style={{ width: 30, height: 30, borderRadius: 15, borderWidth: d.isToday ? 2 : 1, borderColor: d.isToday ? C.ink : C.border, backgroundColor: d.done ? C.accent : C.card, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: C.card, fontWeight: '800' }}>{d.done ? '✓' : ''}</Text></View><Text style={s.muted}>{d.label}</Text></View>)}</View>
  <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: task.target, now: Math.min(p, task.target) }} style={{ height: 8, borderRadius: 8, backgroundColor: C.line, overflow: 'hidden' }}><View style={{ height: 8, width: `${Math.min(100, p / task.target * 100)}%`, backgroundColor: C.accent }}/></View>
  <Text style={s.muted}>{p}/{task.target} no período {p >= task.target ? '· Meta cumprida!' : ''}</Text>{!!task.plan && <Text style={s.body}>{task.plan}</Text>}
  <Button label={done ? 'Desfazer check-in' : '✓ Fiz hoje'} kind={done ? 'ghost' : 'primary'} disabled={busy} onPress={() => onToggle(task)}/><View style={s.row}><Button label="Editar" kind="ghost" style={{ flex: 1 }} disabled={busy} onPress={() => onEdit(task)}/><Button label="Excluir" kind="danger" style={{ flex: 1 }} disabled={busy} onPress={() => onDelete(task)}/></View></View>;
}
