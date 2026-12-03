import React, { useState, useEffect } from 'react';
import { Alert, BackHandler, ScrollView, Text, View } from 'react-native';
import { Button, Choices, Field, Feedback, Loading, s } from '../components/ui';
import { api } from '../lib/api';
import { CATEGORIES, EMPTY, FREQUENCIES, PLAN_MAX, WEEKDAYS, validateTask, payload } from '../lib/validate';
export default function TaskForm({ task, onBack, onSaved }) { const [v, setV] = useState(() => ({ ...EMPTY, ...task, target: String(task?.target ?? 1), days: task?.days || [] })), [errors, setErrors] = useState({}), [error, setError] = useState(''), [busy, setBusy] = useState(false); const [initial] = useState(() => JSON.stringify(v)); const set = k => value => setV(old => ({ ...old, [k]: value, ...(k === 'frequency' && value === 'daily' ? { target: '1' } : {}) })); function leave() { if (busy)
    return; if (JSON.stringify(v) === initial)
    onBack();
else
    Alert.alert('Sair sem salvar?', 'As alterações serão perdidas.', [{ text: 'Continuar editando', style: 'cancel' }, { text: 'Sair', style: 'destructive', onPress: onBack }]); } useEffect(() => { const sub = BackHandler.addEventListener('hardwareBackPress', () => { leave(); return true; }); return () => sub.remove(); }, [v, busy]); async function save() { if (busy)
    return; const e = validateTask(v); setErrors(e); setError(''); if (Object.keys(e).length)
    return; setBusy(true); try {
    const result = task ? await api.update(task.id, payload(v)) : await api.create(payload(v));
    onSaved(result);
}
catch (err) {
    setErrors(err.errors || {});
    setError(err.message);
}
finally {
    setBusy(false);
} } return <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.content}><Button label="‹ Voltar" kind="ghost" disabled={busy} onPress={leave}/><Text style={s.title}>{task ? 'Editar tarefa' : 'Nova tarefa'}</Text><Text style={s.muted}>Defina uma meta que combine com sua rotina. Ative os lembretes na tela Lembretes para receber notificações no horário escolhido.</Text><View style={s.card}><Feedback error={error} retry={busy ? undefined : save}/><Field label="Nome da tarefa *" placeholder="Ex.: Treinar violão" value={v.name} onChangeText={set('name')} error={errors.name} editable={!busy}/><Choices label="Categoria *" options={CATEGORIES.map(c => ({ key: c, label: c }))} value={v.category} onChange={set('category')} error={errors.category} disabled={busy}/><Choices label="Frequência *" options={FREQUENCIES} value={v.frequency} onChange={set('frequency')} error={errors.frequency} disabled={busy}/><Field label="Meta de vezes por período *" value={v.target} onChangeText={set('target')} keyboardType="number-pad" error={errors.target} editable={!busy && v.frequency !== 'daily'}/><Field label="Horário do lembrete (HH:MM) *" placeholder="07:30" value={v.time} onChangeText={set('time')} error={errors.time} maxLength={5} editable={!busy}/><Text style={s.label}>Dias da semana (opcional)</Text><View style={s.wrap}>{WEEKDAYS.map(d => <Button key={d.key} label={d.label} kind="ghost" selected={v.days.includes(d.key)} disabled={busy} onPress={() => setV(o => ({ ...o, days: o.days.includes(d.key) ? o.days.filter(x => x !== d.key) : [...o.days, d.key] }))}/>)}</View>{!!errors.days && <Text style={s.error}>{errors.days}</Text>}<Field label="Planejamento (opcional)" placeholder="Descreva seu plano" value={v.plan} onChangeText={set('plan')} error={errors.plan} multiline style={{ minHeight: 90, textAlignVertical: 'top' }} editable={!busy}/><Text style={s.muted}>{v.plan.length}/{PLAN_MAX} caracteres · * obrigatório</Text><Button label={task ? 'Salvar alterações' : 'Criar tarefa'} onPress={save} disabled={busy}/>{busy && <Loading label="Salvando na API…"/>}</View></ScrollView>; }
