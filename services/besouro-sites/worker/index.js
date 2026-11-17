const EFFECTS = new Set(['glitch','code','names','freeze','mouse','scan','gray','negative','blur','shake','tilt','mirror','upside','zoom','spacing','font','ghost','missing','loading','offline']);
const EMPTY = { effects: [], expiresAt: 0 };
const isAdmin = role => ['adm','admin','administrador'].includes(String(role || '').trim().toLowerCase());
const json = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });

export async function handle(request, env, fetchImpl = fetch, now = Date.now) {
  const path = new URL(request.url).pathname;
  if (path === '/') return json({ service: 'Besouro Ares', private: true });
  if (!['/state','/admin'].includes(path)) return json({ error: 'Não encontrado.' }, 404);
  if (!['GET','PUT'].includes(request.method) || (path === '/admin' && request.method !== 'GET')) return json({ error: 'Método não permitido.' }, 405);
  const authorization = request.headers.get('Authorization');
  if (!/^Bearer [^\s]+$/.test(authorization || '')) return json({ error: 'Entre novamente no Seller Pro.' }, 401);
  try {
    const headers = { Authorization: authorization, apikey: env.SUPABASE_PUBLISHABLE_KEY };
    const response = await fetchImpl(`${env.SUPABASE_URL}/auth/v1/user`, { headers, signal: AbortSignal.timeout(5000) });
    if (!response.ok) return json({ error: 'Sessão inválida.' }, 401);
    const user = await response.json();
    if (!user.id || user.is_anonymous) return json({ error: 'Sessão inválida.' }, 401);
    if (path === '/admin' || request.method === 'PUT') {
      const meta = user.app_metadata || {};
      let role = meta.cargo || meta.role || meta.funcao;
      if (!role) {
        const profile = await fetchImpl(`${env.SUPABASE_URL}/rest/v1/support_profiles?select=cargo&user_id=eq.${encodeURIComponent(user.id)}&limit=2`, { headers, signal: AbortSignal.timeout(5000) });
        if (!profile.ok) return json({ error: 'Acesso exclusivo de ADM.' }, 403);
        const rows = await profile.json();
        role = Array.isArray(rows) && rows.length === 1 ? rows[0].cargo : null;
      }
      if (!isAdmin(role)) return json({ error: 'Acesso exclusivo de ADM.' }, 403);
    }
    if (request.method === 'PUT') {
      if (!request.headers.get('content-type')?.startsWith('application/json')) return json({ error: 'Envie JSON.' }, 415);
      const reader = request.body?.getReader();
      let size = 0, chunks = [];
      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          size += value.byteLength;
          if (size > 4096) { await reader.cancel(); return json({ error: 'Pedido muito grande.' }, 413); }
          chunks.push(value);
        }
      }
      let input;
      try { input = JSON.parse(await new Blob(chunks).text()); } catch { return json({ error: 'JSON inválido.' }, 400); }
      if (!Array.isArray(input.effects) || input.effects.length > 20 || input.effects.some(id => !EFFECTS.has(id)) || !Number.isInteger(input.durationSeconds) || input.durationSeconds < 10 || input.durationSeconds > 900) return json({ error: 'Efeitos ou duração inválidos.' }, 400);
      const state = input.effects.length ? { effects: [...new Set(input.effects)], expiresAt: now() + input.durationSeconds * 1000 } : EMPTY;
      await env.BUCKET.put('besouro/state.json', JSON.stringify(state), { httpMetadata: { contentType: 'application/json' } });
      return json({ ...state, serverTime: now() });
    }
    const object = await env.BUCKET.get('besouro/state.json');
    const saved = object ? await object.json() : EMPTY;
    const state = saved.expiresAt > now() ? saved : EMPTY;
    return json({ ...state, serverTime: now() });
  } catch { return json({ error: 'Serviço indisponível. Os efeitos serão desligados neste navegador.' }, 503); }
}
export default { fetch: (request, env) => handle(request, env) };

