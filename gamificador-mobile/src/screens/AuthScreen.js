import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { C, s, Button, Field, Feedback, Loading } from '../components/ui';
import { validateAuth } from '../lib/validate';
import { authenticate } from '../lib/auth';
const initial = { name: '', email: '', password: '', confirm: '' };
export default function AuthScreen({ onLogin }) { const [register, setRegister] = useState(false), [v, setV] = useState(initial), [errors, setErrors] = useState({}), [error, setError] = useState(''), [busy, setBusy] = useState(false); const set = k => value => setV(old => ({ ...old, [k]: value })); async function submit() { if (busy)
    return; const e = validateAuth(v, register); setErrors(e); setError(''); if (Object.keys(e).length)
    return; setBusy(true); try {
    onLogin(await authenticate(v, register));
}
catch (err) {
    setError(err.message);
    setErrors(err.errors || {});
}
finally {
    setBusy(false);
} } return <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[s.content, { flexGrow: 1, justifyContent: 'center' }]}><View style={{ alignItems: 'center', gap: 8, marginBottom: 8 }}><View style={{ backgroundColor: C.accent, width: 66, height: 66, borderRadius: 19, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: 'white', fontSize: 33 }}>✓</Text></View><Text style={[s.title, { textAlign: 'center' }]}>Gamificador de Rotina</Text><Text style={s.muted}>Transforme pequenas ações em grandes hábitos.</Text></View><View style={s.card}><View style={s.row}>{[false, true].map(r => <Button key={String(r)} label={r ? 'Cadastrar' : 'Entrar'} kind="ghost" selected={r === register} disabled={busy} style={{ flex: 1 }} onPress={() => { setRegister(r); setErrors({}); setError(''); }}/>)}</View><Feedback error={error}/>{register && <Field label="Nome" value={v.name} onChangeText={set('name')} error={errors.name} editable={!busy}/>}<Field label="E-mail" value={v.email} onChangeText={set('email')} error={errors.email} keyboardType="email-address" autoCapitalize="none" editable={!busy}/><Field label="Senha" value={v.password} onChangeText={set('password')} error={errors.password} secureTextEntry autoCapitalize="none" autoCorrect={false} editable={!busy}/>{register && <Field label="Confirmar senha" value={v.confirm} onChangeText={set('confirm')} error={errors.confirm} secureTextEntry autoCapitalize="none" autoCorrect={false} editable={!busy}/>}<Button label={register ? 'Criar conta' : 'Entrar'} onPress={submit} disabled={busy}/>{busy && <Loading label="Verificando…"/>}<Text style={s.muted}>Conta individual. Use uma senha fictícia na demonstração.</Text></View></ScrollView>; }
