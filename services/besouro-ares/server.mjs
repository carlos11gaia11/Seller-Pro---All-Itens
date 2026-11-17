import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { isAdmin, validateState } from '../../assets/js/besouro-catalog.mjs';

export function createBesouroServer({ origin, supabaseUrl, publishableKey, fetchImpl = fetch, now = Date.now }) {
  if (!origin || !supabaseUrl || !publishableKey) throw new Error('Configure APP_ORIGIN, SUPABASE_URL e SUPABASE_PUBLISHABLE_KEY.');
  let state = { effects: [], expiresAt: 0 };
  async function authorize(req) {
    const authorization = req.headers.authorization;
    if (!/^Bearer [^\s]+$/.test(authorization || '')) return false;
    const headers = { authorization, apikey: publishableKey };
    const response = await fetchImpl(`${supabaseUrl}/auth/v1/user`, { headers, signal: AbortSignal.timeout(5000) });
    if (!response.ok) return false;
    const user = await response.json();
    if (!user.id || user.is_anonymous) return false;
    const meta = user.app_metadata || {};
    const role = meta.cargo || meta.role || meta.funcao;
    if (role) return isAdmin(role);
    // Read only, with the user's token and existing RLS; no service-role key.
    const profile = await fetchImpl(`${supabaseUrl}/rest/v1/support_profiles?select=cargo&user_id=eq.${encodeURIComponent(user.id)}&limit=2`, { headers, signal: AbortSignal.timeout(5000) });
    if (!profile.ok) return false;
    const rows = await profile.json();
    return Array.isArray(rows) && rows.length === 1 && isAdmin(rows[0].cargo);
  }
  return createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Vary', 'Origin');
    const send = (status, body) => { res.writeHead(status); res.end(JSON.stringify(body)); };
    if (req.headers.origin && req.headers.origin !== origin) return send(403, { error: 'Origem não autorizada.' });
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    res.setHeader('Access-Control-Allow-Methods', 'GET, PUT, OPTIONS');
    if (req.method === 'OPTIONS') return send(204, null);
    if (req.url !== '/state' && req.url !== '/admin') return send(404, { error: 'Não encontrado.' });
    if (state.expiresAt <= now()) state = { effects: [], expiresAt: 0 };
    // Only effect identifiers and expiry are public; no user or operational data.
    if (req.method === 'GET' && req.url === '/state') return send(200, { ...state, serverTime: now() });
    try {
      if (!await authorize(req)) return send(403, { error: 'Acesso exclusivo de ADM.' });
      if (req.method === 'GET' && req.url === '/admin') return send(200, { ...state, serverTime: now() });
      if (req.method !== 'PUT' || req.url !== '/state') return send(405, { error: 'Método não permitido.' });
      if (!req.headers['content-type']?.startsWith('application/json')) return send(415, { error: 'Envie JSON.' });
      let body = '';
      for await (const chunk of req) {
        body += chunk;
        if (Buffer.byteLength(body) > 4096) return send(413, { error: 'Pedido muito grande.' });
      }
      let input;
      try { input = JSON.parse(body); } catch { return send(400, { error: 'JSON inválido.' }); }
      const next = validateState({ effects: input.effects, expiresAt: now() + input.durationSeconds * 1000 }, now());
      if (!Number.isInteger(input.durationSeconds) || input.durationSeconds < 10 || !next) return send(400, { error: 'Efeitos inválidos ou duração fora de 10–900 segundos.' });
      state = next.effects.length ? next : { effects: [], expiresAt: 0 };
      return send(200, { ...state, serverTime: now() });
    } catch {
      return send(503, { error: 'Não foi possível validar a sessão. Tente novamente.' });
    }
  });
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  createBesouroServer({ origin: process.env.APP_ORIGIN, supabaseUrl: process.env.SUPABASE_URL?.replace(/\/$/, ''), publishableKey: process.env.SUPABASE_PUBLISHABLE_KEY })
    .listen(Number(process.env.PORT || 8787), '0.0.0.0', () => console.log('Besouro Ares iniciado; efeitos desligados.'));
}

