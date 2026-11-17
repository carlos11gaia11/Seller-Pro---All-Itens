export const effects = Object.freeze([
  ['glitch', 'Glitch RGB'], ['code', 'Códigos na tela'], ['names', 'Nomes trocados'],
  ['freeze', 'Tela congelada'], ['mouse', 'Mouse invertido'], ['scan', 'Linhas de monitor'],
  ['gray', 'Sem cores'], ['negative', 'Cores negativas'], ['blur', 'Foco perdido'],
  ['shake', 'Tela tremendo'], ['tilt', 'Tela inclinada'], ['mirror', 'Tela espelhada'],
  ['upside', 'Tela de cabeça para baixo'], ['zoom', 'Zoom desregulado'],
  ['spacing', 'Letras afastadas'], ['font', 'Fonte corrompida'], ['ghost', 'Texto fantasma'],
  ['missing', 'Cards desaparecendo'], ['loading', 'Carregamento travado'], ['offline', 'Conexão perdida']
].map(([id, name]) => Object.freeze({ id, name })));
export const isAdmin = role => ['adm', 'admin', 'administrador'].includes(String(role || '').trim().toLowerCase());
export function validateState(value, now = Date.now()) {
  if (!value || !Array.isArray(value.effects) || !Number.isFinite(value.expiresAt)) return null;
  if (value.expiresAt <= now || value.expiresAt > now + 900000 || value.effects.length > 20) return null;
  if (value.effects.some(id => !effects.some(effect => effect.id === id))) return null;
  return { effects: [...new Set(value.effects)], expiresAt: value.expiresAt };
}

