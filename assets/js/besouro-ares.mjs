import { effects, isAdmin, validateState } from './besouro-catalog.mjs';
import { createEffectsRenderer } from './besouro-effects.mjs';

const app = await window.SellerProApp.ready;
const base = (window.BesouroAresConfig?.serviceUrl || '').replace(/\/$/, '');
const allowedUrl = base && (new URL(base, location.href).protocol === 'https:' || /^http:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(base));
async function request(path, options = {}, authenticated = false) {
  if (!allowedUrl) throw new Error('Configure a URL HTTPS do serviço Besouro Ares para habilitar o controle global.');
  const headers = { ...options.headers };
  if (authenticated) {
    const { data, error } = await app.supabase.auth.getSession();
    if (error || !data?.session?.access_token) throw new Error('Entre novamente para validar sua sessão.');
    headers.Authorization = `Bearer ${data.session.access_token}`;
  }
  const response = await fetch(`${base}${path}`, { ...options, headers, cache: 'no-store', signal: AbortSignal.timeout(15000) });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || 'Serviço indisponível.');
  return body;
}

if (location.pathname.endsWith('/ares.html') && allowedUrl) {
  const source = document.querySelector('body > .app');
  const renderer = source && createEffectsRenderer(source);
  let stopped = false, timer;
  async function poll() {
    try {
      const value = await request('/state', {}, true);
      if (stopped) return;
      const state = validateState(value, value.serverTime);
      if (state) renderer?.apply(state.effects, state.expiresAt - value.serverTime);
      else renderer?.clear();
    } catch { renderer?.clear(); }
    if (!stopped) timer = setTimeout(poll, 2500);
  }
  void poll();
  window.addEventListener('pagehide', () => { stopped = true; clearTimeout(timer); renderer?.clear(); });
  window.addEventListener('pageshow', event => { if (event.persisted) { stopped = false; void poll(); } });
}

const workspace = document.getElementById('leaderWorkspace');
if (workspace && isAdmin(app.profile?.authorization_role)) {
  const button = document.createElement('button');
  button.type = 'button'; button.className = 'sp-button'; button.textContent = '🪲 Besouro Ares';
  workspace.prepend(button);
  const dialog = document.createElement('dialog');
  dialog.style.cssText = 'width:min(760px,90vw);max-height:85vh;overflow:auto;border:1px solid #526078;border-radius:18px;background:#121a29;color:#eaf1ff;padding:24px';
  dialog.innerHTML = `<form method="dialog"><button style="float:right" aria-label="Fechar">✕</button></form><h2>🪲 Besouro Ares</h2>
    <p>20 efeitos visuais para todos os usuários do Ares. A tela fica temporariamente sem interação para proteger os dados. Nenhum efeito grava no Supabase.</p>
    <fieldset style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px"><legend>Efeitos</legend>${effects.map(e => `<label><input type="checkbox" value="${e.id}"> ${e.name}</label>`).join('')}</fieldset>
    <p><label>Duração <select id="besouroDuration"><option value="30">30 segundos</option><option value="60" selected>1 minuto</option><option value="300">5 minutos</option><option value="900">15 minutos</option></select></label></p>
    <p><button type="button" data-apply>Ativar para todos</button> <button type="button" data-stop>Desligar todos</button></p><p role="status" data-status></p>`;
  document.body.append(dialog);
  const status = dialog.querySelector('[data-status]');
  const apply = dialog.querySelector('[data-apply]'), stop = dialog.querySelector('[data-stop]');
  function showState(value) {
    dialog.querySelectorAll('input').forEach(input => { input.checked = value.effects.includes(input.value); });
    status.textContent = value.effects.length ? `${value.effects.length} efeito(s) ativo(s), até ${new Date(value.expiresAt).toLocaleTimeString('pt-BR')}. Sincronização em até alguns segundos.` : 'Todos os efeitos desligados.';
  }
  let refreshTimer;
  async function refresh() {
    try { showState(await request('/admin', {}, true)); apply.disabled = false; stop.disabled = false; }
    catch (error) { status.textContent = error.message; apply.disabled = true; stop.disabled = true; }
  }
  button.onclick = async () => { dialog.showModal(); apply.disabled = stop.disabled = true; await refresh(); };
  dialog.addEventListener('close', () => clearTimeout(refreshTimer));
  async function publish(disable) {
    apply.disabled = stop.disabled = true;
    try {
      const selected = disable ? [] : [...dialog.querySelectorAll('input:checked')].map(input => input.value);
      const value = await request('/state', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ effects: selected, durationSeconds: Number(dialog.querySelector('select').value) }) }, true);
      showState(value);
      clearTimeout(refreshTimer);
      if (value.effects.length) refreshTimer = setTimeout(refresh, Math.max(0, value.expiresAt - value.serverTime) + 100);
    } catch (error) { status.textContent = error.message; }
    finally { apply.disabled = stop.disabled = false; }
  }
  apply.onclick = () => publish(false); stop.onclick = () => publish(true);
}

