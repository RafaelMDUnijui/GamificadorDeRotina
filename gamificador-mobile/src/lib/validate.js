// Adaptado de lib/validate.js do projeto web. Validações adicionais de hora e nome.
export const CATEGORIES = ['Saúde', 'Trabalho', 'Estudos', 'Lazer', 'Casa'];
export const PLAN_MAX = 300;
export const WEEKDAYS = [{ key: 'sun', label: 'Dom' }, { key: 'mon', label: 'Seg' }, { key: 'tue', label: 'Ter' }, { key: 'wed', label: 'Qua' }, { key: 'thu', label: 'Qui' }, { key: 'fri', label: 'Sex' }, { key: 'sat', label: 'Sáb' }];
export const FREQUENCIES = [{ key: 'daily', label: 'Diária' }, { key: 'weekly', label: 'Semanal' }, { key: 'monthly', label: 'Mensal' }];
const MAX = { daily: 1, weekly: 7, monthly: 31 };
export const EMPTY = { name: '', category: '', frequency: 'daily', target: '1', time: '', plan: '', days: [] };
export function validateTask(b) {
    const e = {};
    if (!b.name || b.name.trim().length < 3 || b.name.trim().length > 80)
        e.name = 'Informe um nome de 3 a 80 caracteres.';
    if (!CATEGORIES.includes(b.category))
        e.category = 'Escolha uma categoria.';
    if (!Object.hasOwn(MAX, b.frequency))
        e.frequency = 'Escolha a frequência.';
    const t = Number(b.target);
    if (!Number.isInteger(t) || t < 1)
        e.target = 'Informe um número inteiro a partir de 1.';
    else if (Object.hasOwn(MAX, b.frequency) && t > MAX[b.frequency])
        e.target = `O máximo para esta frequência é ${MAX[b.frequency]}.`;
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(b.time || ''))
        e.time = 'Informe um horário válido (HH:MM).';
    if ((b.plan || '').length > PLAN_MAX)
        e.plan = `O planejamento aceita até ${PLAN_MAX} caracteres.`;
    if (b.days !== undefined && (!Array.isArray(b.days) || b.days.some(d => !WEEKDAYS.some(w => w.key === d))))
        e.days = 'Dias inválidos.';
    return e;
}
export function validateAuth(v, register) {
    const e = {};
    if (register && v.name.trim().length < 2)
        e.name = 'Informe pelo menos 2 caracteres.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim()))
        e.email = 'Informe um e-mail válido.';
    if (v.password.length < 6)
        e.password = 'A senha precisa de pelo menos 6 caracteres.';
    if (register && v.password !== v.confirm)
        e.confirm = 'As senhas não coincidem.';
    return e;
}
export function payload(v) { return { name: v.name.trim(), category: v.category, frequency: v.frequency, target: Number(v.target), time: v.time, plan: v.plan.trim(), days: v.days }; }
