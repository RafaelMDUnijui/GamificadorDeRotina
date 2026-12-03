// Lógica de lib/streak.ts do projeto web, transposta para JavaScript.
const pad = n => String(n).padStart(2, '0');
export const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => iso(new Date());
function start(s, f) { const d = new Date(s + 'T12:00:00'); if (f === 'weekly')
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); if (f === 'monthly')
    d.setDate(1); return d; }
function shift(d, f, n) { const p = new Date(d); if (f === 'daily')
    p.setDate(p.getDate() + n);
else if (f === 'weekly')
    p.setDate(p.getDate() + 7 * n);
else
    p.setMonth(p.getMonth() + n); return p; }
const count = (t, key) => t.checkins.filter(c => iso(start(c, t.frequency)) === key).length;
export const progress = (t, now = today()) => count(t, iso(start(now, t.frequency)));
export function streak(t, now = today()) { let d = start(now, t.frequency), n = 0; if (count(t, iso(d)) >= t.target)
    n++; d = shift(d, t.frequency, -1); while (count(t, iso(d)) >= t.target) {
    n++;
    d = shift(d, t.frequency, -1);
} return n; }
export function bestStreak(t, now = today()) { const met = new Set(); for (const c of t.checkins) {
    const key = iso(start(c, t.frequency));
    if (count(t, key) >= t.target)
        met.add(key);
} let best = 0; for (const key of met) {
    let d = start(key, t.frequency);
    if (met.has(iso(shift(d, t.frequency, -1))))
        continue;
    let n = 0;
    while (met.has(iso(d))) {
        n++;
        d = shift(d, t.frequency, 1);
    }
    best = Math.max(best, n);
} return Math.max(best, streak(t, now)); }
export function weekDays(t, now = today()) { const d = new Date(now + 'T12:00:00'); d.setDate(d.getDate() - d.getDay()); return Array.from({ length: 7 }, (_, i) => { const p = new Date(d); p.setDate(d.getDate() + i); const date = iso(p); return { date, label: ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'][i], done: t.checkins.includes(date), isToday: date === now }; }); }
export const UNIT = { daily: 'dia', weekly: 'semana', monthly: 'mês' };
