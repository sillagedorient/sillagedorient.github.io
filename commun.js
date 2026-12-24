// Partagé entre le site et l'admin : dessin des flacons, couleurs, parfum du jour.
const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

// Couleur #rrggbb -> teinte et saturation ; toute la palette CSS en découle.
function teinte(hex) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  const M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m, l = (M + m) / 2;
  const h = !d ? 0 : M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4;
  const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  return { h: Math.round(h * 60), s: Math.round(Math.min(s * Math.min(1, d * 4), .7) * 100), nuit: l < .3 };
}
// Applique la palette d'une couleur : à un élément, ou en attributs dans du HTML. Couleur sombre = thème nuit.
const habiller = (el, hex) => { const t = teinte(hex); el.style.setProperty('--h', t.h); el.style.setProperty('--s', t.s + '%'); el.classList.toggle('nuit', t.nuit); };
const habit = (classes, hex) => { const t = teinte(hex); return `class="${classes} t${t.nuit ? ' nuit' : ''}" style="--h:${t.h};--s:${t.s}%"`; };

const FORMES = {
  carre: 'M40 118q0-20 20-20h80q20 0 20 20v122q0 18-18 18H58q-18 0-18-18Z',
  rond: 'M100 92c52 0 76 36 76 82 0 44-30 84-76 84s-76-40-76-84c0-46 24-82 76-82Z',
  haut: 'M56 112q0-18 18-18h52q18 0 18 18v130q0 16-16 16H72q-16 0-16-16Z',
  facette: 'M66 96h68q6 0 10 5l28 38q4 5 3 11l-15 97q-2 11-13 11H53q-11 0-13-11L25 150q-1-6 3-11l28-38q4-5 10-5Z'
};
let nFlacon = 0;
function flacon(p) {
  const n = 'f' + ++nFlacon, d = FORMES[p.flacon] || FORMES.carre, c = (s, l) => `hsl(var(--h) calc(var(--s)*${s}) ${l}%)`, jus = teinte(p.couleur).nuit ? [46, 24, 10] : [74, 54, 36];
  return `<svg class="flacon" viewBox="0 0 200 270" aria-hidden="true"><defs>
<linearGradient id="${n}j" x1="0" y1="0" x2=".9" y2="1"><stop stop-color="${c(1.15, jus[0])}"/><stop offset=".55" stop-color="${c(1.1, jus[1])}"/><stop offset="1" stop-color="${c(1, jus[2])}"/></linearGradient>
<linearGradient id="${n}v" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#fff" stop-opacity=".75"/><stop offset=".16" stop-color="#fff" stop-opacity=".12"/><stop offset=".78" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".45"/></linearGradient>
<linearGradient id="${n}b" x1="0" y1="0" x2="1" y2="0"><stop stop-color="${c(.35, 94)}"/><stop offset=".45" stop-color="${c(.5, 82)}"/><stop offset="1" stop-color="${c(.6, 60)}"/></linearGradient>
<clipPath id="${n}c"><path d="${d}"/></clipPath></defs>
<path d="M86 74h28v28H86z" fill="${c(.6, 56)}"/><rect x="70" y="16" width="60" height="62" rx="14" fill="url(#${n}b)"/><rect x="78" y="23" width="8" height="46" rx="4" fill="#fff" opacity=".7"/>
<g clip-path="url(#${n}c)"><path d="M0 80h200v190H0z" fill="${c(.5, 93)}"/><path d="M0 134q50-12 100 0t100 0v136H0z" fill="url(#${n}j)"/><path d="M0 80h200v190H0z" fill="url(#${n}v)"/><path d="M0 246h200v24H0z" fill="#fff" opacity=".22"/></g>
<path d="M82 222v-32c0-12 12-15 18-23 6 8 18 11 18 23v32Z" fill="none" stroke="#fff" stroke-width="2.5" stroke-linejoin="round" opacity=".9"/><circle cx="100" cy="200" r="4" fill="#fff" opacity=".9"/></svg>`;
}
let dossierPhotos = 'photos/'; // l'admin lit les photos directement dans le dépôt
const image = p => p.photo || p.apercu
  ? `<img class="${p.detoure ? 'detoure' : 'pleine'}" src="${esc(p.apercu || dossierPhotos + p.photo)}" alt="${esc(p.nom)}">` : flacon(p);

// Logo et nom de la boutique. Sans logo envoyé : un emblème dessiné, qui suit la couleur du jour.
const marque = b => (b.logo || b.apercu
  ? `<img class="logo ${esc(b.logoFond)}" src="${esc(b.apercu || dossierPhotos + b.logo)}" alt="${b.sansNom ? esc(b.nom) : ''}">`
  : '<svg class="logo" viewBox="0 0 48 56" aria-hidden="true"><path fill="var(--fort)" d="M4 54V27C4 14 17 12 24 2c7 10 20 12 20 25v27Z"/><path fill="none" stroke="var(--voile)" stroke-width="1.5" d="M8.5 49.5V28C8.5 18 18 16 24 8.5 30 16 39.5 18 39.5 28v21.5Z"/><path fill="var(--voile)" d="M24 21c4.5 7 8 11 8 16a8 8 0 0 1-16 0c0-5 3.5-9 8-16Z"/></svg>')
  + (b.sansNom && (b.logo || b.apercu) ? '' : `<span>${esc(b.nom)}</span>`);

// Catégories : celles de l'admin, ou ces deux-là tant qu'aucune n'a été modifiée.
const categories = c => c.categories || [{ id: 'oriental', nom: 'Parfums orientaux' }, { id: 'francais', nom: 'Marques françaises' }];

// Un parfum par jour, à tour de rôle : le même pour tous les visiteurs.
const vitrine = liste => { const d = liste.filter(p => p.dispo), v = d.filter(p => p.vedette); return v.length ? v : d.length ? d : liste; };
const jourNo = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
const programme = ({ parfums, decalage = 0 }, max = 7) => {
  const v = vitrine(parfums), j = jourNo() + decalage;
  return Array.from({ length: Math.min(v.length, max) }, (_, k) => { const d = new Date(); d.setDate(d.getDate() + k); return { p: v[(j + k) % v.length], date: d }; });
};
const dateFr = (d, o) => d.toLocaleDateString('fr-FR', o);
// Garde le parfum du jour en place quand la liste change.
function recaler(avant, apres) {
  const a = vitrine(avant.parfums), b = vitrine(apres.parfums), n = b.length, j = jourNo();
  if (!a.length || !n) return;
  const rang = (j + (avant.decalage || 0)) % a.length, garde = b.findIndex(p => p.id === a[rang].id);
  apres.decalage = (((garde < 0 ? rang : garde) - j) % n + n) % n;
}
