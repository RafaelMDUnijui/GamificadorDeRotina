import { useCallback, useRef, useState } from 'react';
import { api } from './api';
import { today } from './streak';
export function useTasks() {
    const [tasks, setTasks] = useState([]), [busy, setBusy] = useState(false), [loaded, setLoaded] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState('');
    const lock = useRef(false);
    const run = useCallback(async (fn, success) => { if (lock.current)
        return false; lock.current = true; setBusy(true); setError(''); setNotice(''); try {
        await fn();
        setNotice(success);
        return true;
    }
    catch (e) {
        setError(e.message || 'Erro inesperado.');
        return false;
    }
    finally {
        lock.current = false;
        setBusy(false);
    } }, []);
    const refresh = useCallback(() => run(async () => { const data = await api.list(); if (!Array.isArray(data))
        throw new Error('Resposta inválida da lista.'); setTasks(data); setLoaded(true); }, 'Lista atualizada.'), [run]);
    const toggle = task => run(async () => { const changed = await api.toggle(task.id, today()); setTasks(old => old.map(t => t.id === changed.id ? changed : t)); }, 'Check-in atualizado!');
    const remove = task => run(async () => { await api.remove(task.id); setTasks(old => old.filter(t => t.id !== task.id)); }, 'Tarefa excluída.');
    const saved = task => { setTasks(old => old.some(t => t.id === task.id) ? old.map(t => t.id === task.id ? task : t) : [...old, task]); setNotice('Tarefa salva com sucesso!'); setError(''); };
    const clear = () => { setTasks([]); setLoaded(false); setError(''); setNotice(''); };
    return { tasks, busy, loaded, error, notice, refresh, toggle, remove, saved, clear };
}
