// Serviço HTTP: API mobile autenticada.
export const BASE_URL = (process.env.EXPO_PUBLIC_API_URL || '').trim().replace(/\/+$/, '');
let simulateFailure = false;
let token = null;
export function setToken(value) { token = value; }
export function setNetworkFailure(on) { simulateFailure = on; }
async function request(path, method = 'GET', body) {
    if (!BASE_URL || BASE_URL.includes('SEU-PROJETO') || !/^https?:\/\//.test(BASE_URL)) throw { message: 'Configure EXPO_PUBLIC_API_URL com a URL da API antes de iniciar o aplicativo.' };
    const failing = simulateFailure && path.startsWith('/api/tasks');
    const base = failing ? 'https://gamificador-demo.invalid' : BASE_URL;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
        const response = await fetch(`${base}${path}`, { method, signal: controller.signal, headers: { Accept: 'application/json', ...(!failing && token ? { Authorization: `Bearer ${token}` } : {}), ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) }, ...(body !== undefined && !failing ? { body: JSON.stringify(body) } : {}) });
        const data = response.status === 204 ? null : await response.json().catch(() => null);
        if (!response.ok)
            throw { message: data?.message || `Erro HTTP ${response.status}. Tente novamente.`, errors: data?.errors, status: response.status };
        if (response.status !== 204 && data === null)
            throw { message: 'Resposta inválida do servidor.' };
        return data;
    }
    catch (e) {
        if (e instanceof Error || !e?.message)
            throw { message: 'Falha de comunicação com a API. Verifique a conexão e tente novamente.' };
        throw e;
    }
    finally {
        clearTimeout(timeout);
    }
}
export const authApi = { login: b => request('/api/auth/login', 'POST', b), register: b => request('/api/auth/register', 'POST', b), logout: () => request('/api/auth/logout', 'POST') };
const path = id => `/api/tasks/${encodeURIComponent(id)}`;
export const api = { list: () => request('/api/tasks'), get: id => request(path(id)), create: b => request('/api/tasks', 'POST', b), update: (id, b) => request(path(id), 'PUT', b), toggle: (id, date) => request(path(id), 'PATCH', { date }), remove: id => request(path(id), 'DELETE') };
