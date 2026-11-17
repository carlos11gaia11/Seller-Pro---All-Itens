// Private Sites credential exists only in Vercel's server environment.
const SERVICE = 'https://sellerpro-besouro-ares.suportesellerprogpt.chatgpt.site';
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const operation = req.query.operation;
  if (!['state', 'admin'].includes(operation)) return res.status(404).json({ error: 'Não encontrado.' });
  if (!['GET', 'PUT'].includes(req.method)) return res.status(405).json({ error: 'Método não permitido.' });
  if (!/^Bearer [^\s]+$/.test(req.headers.authorization || '')) return res.status(401).json({ error: 'Entre novamente no Seller Pro.' });
  const token = process.env.BESOURO_SITES_TOKEN;
  if (!token) return res.status(503).json({ error: 'Serviço privado aguardando configuração na Vercel.' });
  const body = req.method === 'PUT' ? JSON.stringify(req.body) : undefined;
  if (body && Buffer.byteLength(body) > 4096) return res.status(413).json({ error: 'Pedido muito grande.' });
  try {
    const upstream = await fetch(`${SERVICE}/${operation}`, {
      method: req.method,
      headers: { Authorization: req.headers.authorization, 'OAI-Sites-Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
      body, redirect: 'error', signal: AbortSignal.timeout(12000)
    });
    const value = await upstream.json();
    return res.status(upstream.status).json(value);
  } catch { return res.status(503).json({ error: 'Não foi possível conectar ao serviço privado.' }); }
}

