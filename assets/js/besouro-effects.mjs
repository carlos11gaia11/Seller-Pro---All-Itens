// This renderer only edits a disposable, inert Shadow DOM snapshot.
// It has no database client and never changes application state or form values.
export function createEffectsRenderer(source) {
  let host, shadow, scene, cursor, expiry, previousInert, focused;
  const block = event => { if (host) { event.preventDefault(); event.stopImmediatePropagation(); } };
  const events = ['click', 'dblclick', 'pointerdown', 'pointerup', 'mousedown', 'mouseup', 'keydown', 'keyup', 'submit', 'dragstart', 'drop', 'paste', 'touchstart'];
  function clear() {
    clearTimeout(expiry);
    if (!host) return;
    host.remove(); host = null;
    source.inert = previousInert;
    events.forEach(type => window.removeEventListener(type, block, true));
    window.removeEventListener('pointermove', move, true);
    focused?.focus?.({ preventScroll: true });
  }
  function move(event) {
    if (!cursor) return;
    cursor.style.left = `${innerWidth - event.clientX}px`;
    cursor.style.top = `${innerHeight - event.clientY}px`;
  }
  function apply(ids, duration) {
    if (!ids.length || duration <= 0) return clear();
    if (!host) {
      focused = document.activeElement;
      focused?.blur?.();
      previousInert = source.inert;
      const clone = source.cloneNode(true);
      clone.querySelectorAll('script,iframe,object,embed,audio,video').forEach(el => el.remove());
      clone.querySelectorAll('*').forEach(el => {
        [...el.attributes].filter(a => a.name.startsWith('on')).forEach(a => el.removeAttribute(a.name));
      });
      clone.inert = true;
      host = document.createElement('div');
      host.style.cssText = 'position:fixed;inset:0;z-index:2147483646;background:#0b1020;overflow:hidden';
      host.setAttribute('aria-label', 'Ares temporariamente indisponível');
      shadow = host.attachShadow({ mode: 'closed' });
      document.querySelectorAll('style,link[rel="stylesheet"]').forEach(el => shadow.append(el.cloneNode(true)));
      const theme = document.createElement('div');
      theme.setAttribute('data-theme', document.body.dataset.theme || 'dark');
      scene = document.createElement('div');
      scene.append(clone); theme.append(scene); shadow.append(theme);
      const css = document.createElement('style');
      css.textContent = `
        :host{display:block} .scene{min-height:100vh;transform-origin:center;pointer-events:none}
        .glitch{text-shadow:3px 0 #ff346b,-3px 0 cyan}.code:after{content:'0xA3F :: render() undefined\\A > stack_frame [ERR_042]\\A const view = null;\\A [renderer] buffer mismatch';white-space:pre;position:fixed;inset:12% 8%;color:#52ff96;background:#06100dd9;padding:36px;font:22px monospace;z-index:10}
        .scan:before{content:'';position:fixed;inset:0;background:repeating-linear-gradient(0deg,#0005 0 2px,transparent 2px 6px);z-index:12}
        .gray{filter:grayscale(1)}.negative{filter:invert(1)}.blur{filter:blur(3px)}
        .shake{animation:shake 1s steps(2) infinite}.tilt{rotate:3deg}.mirror{scale:-1 1}.upside{rotate:180deg}.zoom{scale:1.3}
        .spacing{letter-spacing:7px!important}.font *{font-family:monospace!important;font-style:italic!important}
        .ghost{text-shadow:8px 5px #aab9d9aa}.missing .card:nth-child(odd){visibility:hidden}
        .loading:after,.offline:after{position:fixed;inset:35% 20%;display:grid;place-items:center;background:#101827f5;border:1px solid #53617d;border-radius:16px;color:#fff;font:22px sans-serif;z-index:20}
        .loading:after{content:'Carregando… 99%'}.offline:after{content:'Conexão interrompida. Reconectando…'}
        .freeze:after{content:'Ares não está respondendo';position:fixed;bottom:20px;right:20px;padding:16px;background:#222;color:#ddd;font:14px sans-serif}
        .cursor{position:fixed;pointer-events:none;z-index:30;font-size:28px;color:white;text-shadow:1px 1px black;display:none}
        @keyframes shake{0%,100%{translate:0}25%{translate:4px -2px}75%{translate:-4px 2px}}
        @media(prefers-reduced-motion:reduce){.shake{animation:none;translate:4px 2px}}
      `;
      shadow.append(css);
      cursor = document.createElement('span'); cursor.className = 'cursor'; cursor.textContent = '➤'; shadow.append(cursor);
      source.inert = true;
      document.body.append(host);
      events.forEach(type => window.addEventListener(type, block, { capture: true, passive: false }));
      window.addEventListener('pointermove', move, true);
      // Copies only. Original text nodes and application data remain untouched.
      scene.querySelectorAll('.card-title, .task-title, h3, h4').forEach((el, i) => { el.dataset.besouroName = `Registro ${String(i + 404).padStart(4, '0')} — indefinido`; });
    }
    scene.className = `scene ${ids.join(' ')}`;
    scene.querySelectorAll('[data-besouro-name]').forEach(el => {
      if (ids.includes('names') && !el.hasAttribute('data-besouro-original')) {
        el.dataset.besouroOriginal = el.innerHTML; el.textContent = el.dataset.besouroName;
      } else if (!ids.includes('names') && el.hasAttribute('data-besouro-original')) {
        el.innerHTML = el.dataset.besouroOriginal; delete el.dataset.besouroOriginal;
      }
    });
    host.style.cursor = ids.includes('mouse') ? 'none' : 'wait';
    cursor.style.display = ids.includes('mouse') ? 'block' : 'none';
    clearTimeout(expiry); expiry = setTimeout(clear, Math.min(duration, 900000));
  }
  window.addEventListener('pagehide', clear);
  return { apply, clear };
}

