let cat, fiche, photo; // fiche : parfum ouvert (null = nouveau) ; photo : { url } nouvelle, { retirer } ou null

/* ----- GitHub : le catalogue et les photos sont des fichiers du dépôt ----- */
let acces; // { depot, cle }
let branche;
const DELAI = 'Visible sur le site dans une à deux minutes';
async function gh(methode, chemin, corps) {
  let r;
  try { r = await fetch(`https://api.github.com/repos/${acces.depot}${chemin}`, { method: methode, cache: 'no-store', headers: { Authorization: 'Bearer ' + acces.cle, Accept: 'application/vnd.github+json' }, body: corps && JSON.stringify(corps) }); }
  catch { throw new Error('Connexion impossible. Vérifiez internet et réessayez.'); }
  if (r.ok) return r.json();
  if (r.status === 401) { oublier(); throw new Error('Clé d’accès refusée ou expirée. Créez-en une nouvelle sur GitHub.'); }
  const e = new Error(r.status === 403 ? 'Cette clé n’a pas le droit de modifier le site (droit « Contents : Read and write »), ou GitHub limite les demandes.' : r.status === 404 ? 'Dépôt ou fichier introuvable avec cette clé.' : `GitHub a répondu par une erreur (${r.status}). Réessayez.`);
  e.code = r.status; throw e;
}
const lireCatalogue = async ref => { const f = await gh('GET', '/contents/catalogue.json?ref=' + ref); return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(f.content.replace(/\s/g, '')), c => c.charCodeAt(0)))); };
// Relit la dernière version, applique la modification, puis enregistre le tout en une seule fois.
async function publier(message, modifier, nouvelle) {
  const blob = nouvelle && await gh('POST', '/git/blobs', { content: nouvelle.url.split(',')[1], encoding: 'base64' });
  for (let essai = 0; ; essai++) {
    const tete = (await gh('GET', '/git/ref/heads/' + branche)).object.sha;
    const avant = await lireCatalogue(tete), apres = structuredClone(avant);
    modifier(apres); recaler(avant, apres);
    const arbre = [{ path: 'catalogue.json', mode: '100644', type: 'blob', content: JSON.stringify(apres, null, 2) + '\n' }];
    if (blob) arbre.push({ path: 'photos/' + nouvelle.nom, mode: '100644', type: 'blob', sha: blob.sha });
    const images = c => [...c.parfums.map(p => p.photo), c.boutique.logo].filter(Boolean), gardees = new Set(images(apres));
    for (const f of images(avant)) if (!gardees.has(f)) arbre.push({ path: 'photos/' + f, mode: '100644', type: 'blob', sha: null });
    const base = await gh('GET', '/git/commits/' + tete);
    const t = await gh('POST', '/git/trees', { base_tree: base.tree.sha, tree: arbre });
    const c = await gh('POST', '/git/commits', { message, tree: t.sha, parents: [tete], author: { name: 'Boutique', email: 'boutique@localhost' } });
    try { await gh('PATCH', '/git/refs/heads/' + branche, { sha: c.sha }); }
    catch (e) { if (e.code === 422 && essai < 2) continue; throw e; }
    cat = apres; afficher(); return;
  }
}
const oublier = () => { for (const s of [localStorage, sessionStorage]) s.removeItem('acces-boutique'); if ($('#fiche').open) $('#fiche').close(); ecran(false); };
let minuteur;
const info = t => { $('#info').textContent = t; $('#info').hidden = false; clearTimeout(minuteur); minuteur = setTimeout(() => $('#info').hidden = true, 3000); };
const ecran = oui => { $('#espace').hidden = !oui; $('#entree').hidden = oui; };
// Envoi d'un formulaire : bloque le bouton, affiche l'erreur dans le formulaire.
const envoi = (sel, f) => $(sel).addEventListener('submit', async e => {
  e.preventDefault(); const form = e.target, b = form.querySelector('.btn.plein:not(label)'), err = form.querySelector('.erreur');
  err.textContent = ''; b.disabled = true;
  try { await f(form); } catch (x) { err.textContent = x.message; } finally { b.disabled = false; }
});

async function ouvrir() {
  branche = (await gh('GET', '')).default_branch; cat = await lireCatalogue(branche);
  dossierPhotos = `https://raw.githubusercontent.com/${acces.depot}/${branche}/photos/`; ecran(true); afficher(); $('#b-nom').value = cat.boutique.nom; $('#b-wa').value = cat.boutique.whatsapp && '+' + cat.boutique.whatsapp; $('#b-ex').checked = cat.boutique.exemples; $('#b-avec').checked = !cat.boutique.sansNom; logo = null; apercuLogo(); }
function afficher() {
  $('#semaine').innerHTML = cat.parfums.length ? '<b>Parfums du jour à venir</b><br>' + programme(cat).map(({ p, date }, i) => `${i ? esc(dateFr(date, { weekday: 'long' })) : 'aujourd’hui'} : ${esc(p.nom)}`).join(', ') : 'Aucun parfum pour le moment. Ajoutez le premier.';
  $('#cats').innerHTML = categories(cat).map(c => { const n = cat.parfums.filter(p => p.style === c.id).length; return `<div class="rang cat"><div><h3>${esc(c.nom)}</h3><span class="aide">${n ? n + (n > 1 ? ' parfums' : ' parfum') : 'aucun parfum'}</span></div><div><button type="button" class="btn" data-ren="${esc(c.id)}">Renommer</button><button type="button" class="btn" data-ote="${esc(c.id)}">Supprimer</button></div></div>`; }).join('');
  $('#rangs').innerHTML = cat.parfums.map(p => `<div class="rang"><div ${habit('vignette', p.couleur)}>${image(p)}</div><div><h3>${esc(p.nom)}</h3><span class="aide">${esc([p.marque, p.prix || 'prix sur WhatsApp', p.dispo ? 'en stock' : 'épuisé'].filter(Boolean).join(', '))}</span></div><div><button class="btn" data-mod="${esc(p.id)}">Modifier</button><button class="btn" data-sup="${esc(p.id)}">Supprimer</button></div></div>`).join('');
}

/* ----- fiche parfum ----- */
const TEXTES = ['nom', 'marque', 'style', 'resume', 'tete', 'coeur', 'fond', 'prix', 'couleur', 'flacon'], COCHES = ['dispo', 'vedette', 'detoure'];
const saisie = () => Object.fromEntries([...TEXTES.map(k => [k, $('#f-' + k).value]), ...COCHES.map(k => [k, $('#f-' + k).checked])]);
function apercu() {
  const p = { ...saisie(), photo: photo ? '' : fiche?.photo, apercu: photo?.url }, a = !!(p.photo || p.apercu);
  habiller($('#fiche'), p.couleur); $('#f-vue').innerHTML = image(p);
  $('#f-retirer').hidden = $('#f-det-l').hidden = !a; $('#f-fl-l').hidden = a;
}
function editer(p) {
  fiche = p; photo = null; $('#edition').reset(); $('#edition .erreur').textContent = '';
  const cs = categories(cat);
  $('#f-style').innerHTML = [...cs, { id: '', nom: 'Sans catégorie' }].map(c => `<option value="${esc(c.id)}">${esc(c.nom)}</option>`).join('');
  const v = p || { style: cs[0]?.id, couleur: '#c98755', flacon: 'carre', dispo: true, vedette: true };
  TEXTES.forEach(k => $('#f-' + k).value = v[k] || ''); COCHES.forEach(k => $('#f-' + k).checked = !!v[k]);
  $('#f-titre').textContent = p ? 'Modifier ' + p.nom : 'Nouveau parfum';
  apercu(); $('#fiche').showModal(); $('#fiche').scrollTop = 0;
}

async function charger(fichier) {
  const url = URL.createObjectURL(fichier), im = new Image();
  try { im.src = url; await im.decode(); return im; } catch { throw new Error('Image illisible. Essayez un fichier JPG ou PNG.'); } finally { URL.revokeObjectURL(url); }
}
const nommer = url => crypto.randomUUID() + '.' + /^data:image\/(\w+)/.exec(url)[1].replace('jpeg', 'jpg');
// Réduit la photo, repère un fond blanc ou transparent, et trouve la couleur dominante.
async function preparer(fichier) {
  const im = await charger(fichier);
  const k = Math.min(1, 1200 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
  c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
  const N = 80, m = document.createElement('canvas'); m.width = m.height = N;
  const g = m.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, N, N);
  const d = g.getImageData(0, 0, N, N).data, bacs = Array.from({ length: 24 }, () => [0, 0, 0, 0]), gris = [0, 0, 0, 0];
  let alpha = false, bord = 0, clair = 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = (y * N + x) * 4, [r, v, b, a] = d.subarray(i, i + 4), M = Math.max(r, v, b), mi = Math.min(r, v, b), vide = a < 40;
    if (a < 250) alpha = true;
    if (x < 3 || y < 3 || x > N - 4 || y > N - 4) { bord++; if (vide || mi > 232) clair++; }
    if (vide || mi > 225) continue;
    const s = M - mi, centre = 1 - Math.hypot(x - N / 2, y - N / 2) / N;
    const cible = s < 28 ? gris : bacs[Math.floor((M === r ? ((v - b) / s + 6) % 6 : M === v ? (b - r) / s + 2 : (r - v) / s + 4) * 4) % 24];
    const w = centre * (s < 28 ? 1 : s); cible[0] += r * w; cible[1] += v * w; cible[2] += b * w; cible[3] += w;
  }
  const top = bacs.reduce((a, b) => b[3] > a[3] ? b : a), t = top[3] > gris[3] * 2 ? top : gris;
  const couleur = t[3] ? '#' + [0, 1, 2].map(i => Math.round(t[i] / t[3]).toString(16).padStart(2, '0')).join('') : null;
  return { url: c.toDataURL(alpha ? 'image/webp' : 'image/jpeg', .86), couleur, detoure: clair / bord > .85 };
}
$('#f-photo').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return; const err = $('#edition .erreur'); err.textContent = '';
  try { photo = await preparer(f); if (photo.couleur) $('#f-couleur').value = photo.couleur; $('#f-detoure').checked = photo.detoure; apercu(); } catch (x) { err.textContent = x.message; }
});
$('#f-retirer').addEventListener('click', () => { photo = { retirer: true }; apercu(); });
['#f-couleur', '#f-flacon', '#f-detoure'].forEach(s => $(s).addEventListener('input', apercu));
$('#f-annuler').addEventListener('click', () => $('#fiche').close());
envoi('#edition', async () => {
  const v = saisie(), id = fiche?.id || crypto.randomUUID();
  for (const k of TEXTES) v[k] = v[k].trim();
  if (!v.nom) throw new Error('Le nom du parfum est obligatoire.');
  const nouvelle = photo?.url && { url: photo.url, nom: nommer(photo.url) };
  await publier((fiche ? 'Modifier ' : 'Ajouter ') + v.nom, c => {
    const i = c.parfums.findIndex(p => p.id === id), ancien = c.parfums[i];
    if (fiche && !ancien) throw new Error('Ce parfum a été supprimé entre-temps.');
    const p = { id, ...v, photo: nouvelle ? nouvelle.nom : photo?.retirer ? '' : ancien?.photo || '' };
    if (!p.photo) p.detoure = false;
    ancien ? c.parfums[i] = p : c.parfums.unshift(p);
  }, nouvelle);
  $('#fiche').close(); info('Enregistré. ' + DELAI);
});

$('#ajouter').addEventListener('click', () => editer(null));
$('#rangs').addEventListener('click', async e => {
  const { mod, sup } = e.target.dataset, p = cat.parfums.find(x => x.id === (mod || sup)); if (!p) return;
  if (mod) return editer(p);
  if (!confirm(`Supprimer ${p.nom} du site ?`)) return;
  try { e.target.disabled = true; await publier('Supprimer ' + p.nom, c => { c.parfums = c.parfums.filter(x => x.id !== p.id); }); info('Supprimé. ' + DELAI); } catch (x) { e.target.disabled = false; info(x.message); }
});
/* ----- catégories ----- */
function nomLibre(c, nom, id) {
  if (!nom) throw new Error('Donnez un nom à la catégorie.');
  if (categories(c).some(x => x.id !== id && x.nom.toLowerCase() === nom.toLowerCase())) throw new Error('Cette catégorie existe déjà.');
}
envoi('#categories', async () => {
  const nom = $('#c-nom').value.trim(), id = crypto.randomUUID();
  await publier('Ajouter la catégorie ' + nom, c => { nomLibre(c, nom); c.categories = [...categories(c), { id, nom }]; });
  $('#c-nom').value = ''; info('Catégorie ajoutée. Choisissez-la dans la fiche d’un parfum.');
});
$('#cats').addEventListener('click', async e => {
  const { ren, ote } = e.target.dataset, k = categories(cat).find(c => c.id === (ren || ote)); if (!k) return;
  const err = $('#categories .erreur'); err.textContent = '';
  const nom = ren && prompt('Nouveau nom de la catégorie', k.nom)?.trim().slice(0, 40);
  if (ren && (nom === undefined || nom === k.nom)) return;
  const n = cat.parfums.filter(p => p.style === k.id).length;
  if (ote && !confirm(`Supprimer la catégorie « ${k.nom} » ?` + (n ? ` Les parfums concernés (${n}) restent sur le site, sans catégorie.` : ''))) return;
  e.target.disabled = true;
  try {
    await publier((ren ? 'Renommer' : 'Supprimer') + ' la catégorie ' + k.nom, c => {
      if (ren) { nomLibre(c, nom, k.id); c.categories = categories(c).map(x => x.id === k.id ? { ...x, nom } : x); }
      else { c.categories = categories(c).filter(x => x.id !== k.id); for (const p of c.parfums) if (p.style === k.id) p.style = ''; }
    });
    info('Enregistré. ' + DELAI);
  } catch (x) { err.textContent = x.message; e.target.disabled = false; }
});

/* ----- logo ----- */
let logo = null; // { url, fond } nouveau, { retirer } ou null
function apercuLogo() {
  const b = cat.boutique, a = logo ? !!logo.url : !!b.logo;
  $('#b-marque').innerHTML = marque({ nom: $('#b-nom').value, sansNom: !$('#b-avec').checked, apercu: logo?.url, logo: logo ? '' : b.logo, logoFond: logo ? logo.fond : b.logoFond });
  $('#b-logo-non').hidden = $('#b-avec').parentElement.hidden = !a;
}
// Réduit le logo, coupe les marges vides, et choisit un fond lisible s'il est transparent.
async function preparerLogo(fichier) {
  const im = await charger(fichier), l = im.naturalWidth || 600, h = im.naturalHeight || 600, k = Math.min(1, 800 / Math.max(l, h));
  const c = document.createElement('canvas'), L = c.width = Math.max(1, Math.round(l * k)), H = c.height = Math.max(1, Math.round(h * k));
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, L, H);
  const d = g.getImageData(0, 0, L, H).data, transparent = d[3] < 40;
  let x0 = L, y0 = H, x1 = -1, y1 = -1, lum = 0, n = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < L; x++) {
    const i = (y * L + x) * 4;
    if (transparent ? d[i + 3] < 40 : Math.abs(d[i] - d[0]) + Math.abs(d[i + 1] - d[1]) + Math.abs(d[i + 2] - d[2]) < 40) continue;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    lum += .3 * d[i] + .59 * d[i + 1] + .11 * d[i + 2]; n++;
  }
  if (!n) throw new Error('Ce logo est vide. Choisissez une autre image.');
  const m = transparent ? 0 : Math.round(Math.max(x1 - x0, y1 - y0) * .06);
  x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m); x1 = Math.min(L - 1, x1 + m); y1 = Math.min(H - 1, y1 + m);
  const s = document.createElement('canvas'); s.width = x1 - x0 + 1; s.height = y1 - y0 + 1;
  s.getContext('2d').drawImage(c, -x0, -y0);
  return { url: s.toDataURL('image/webp', .92), fond: !transparent ? '' : lum / n > 170 ? 'sombre' : 'clair' };
}
$('#b-logo').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return; const err = $('#boutique .erreur'); err.textContent = '';
  try { logo = await preparerLogo(f); apercuLogo(); } catch (x) { err.textContent = x.message; }
});
$('#b-logo-non').addEventListener('click', () => { logo = { retirer: true }; apercuLogo(); });
['#b-nom', '#b-avec'].forEach(s => $(s).addEventListener('input', apercuLogo));

envoi('#boutique', async () => {
  const whatsapp = $('#b-wa').value.replace(/\D/g, '').replace(/^00/, '');
  if (whatsapp && !/^[1-9]\d{7,14}$/.test(whatsapp)) throw new Error('Numéro WhatsApp : commencez par l’indicatif du pays, par exemple +33 6 12 34 56 78.');
  const nouvelle = logo?.url && { url: logo.url, nom: nommer(logo.url) };
  await publier('Modifier la boutique', c => { 
    c.boutique = { ...c.boutique, nom: $('#b-nom').value.trim() || 'Ma boutique', whatsapp, exemples: $('#b-ex').checked, sansNom: !$('#b-avec').checked };
    if (logo) { c.boutique.logo = nouvelle ? nouvelle.nom : ''; c.boutique.logoFond = logo.fond || ''; }
  }, nouvelle);
  logo = null; apercuLogo();
  info('Enregistré. ' + DELAI);
});
envoi('#entree', async f => {
  acces = { depot: $('#e-depot').value.trim(), cle: $('#e-cle').value.trim() };
  await ouvrir();
  ($('#e-rester').checked ? localStorage : sessionStorage).setItem('acces-boutique', JSON.stringify(acces));
  $('#e-cle').value = '';
});
$('#sortir').addEventListener('click', oublier);

// Sur compte.github.io/depot, le dépôt se déduit de l'adresse.
const hote = location.hostname.match(/^([\w-]+)\.github\.io$/);
if (hote) $('#e-depot').value = hote[1] + '/' + (location.pathname.split('/').filter(x => x && !x.endsWith('.html') && x !== 'admin')[0] || location.hostname);
const garde = localStorage.getItem('acces-boutique') || sessionStorage.getItem('acces-boutique');
if (garde) { acces = JSON.parse(garde); $('#e-depot').value = acces.depot; ouvrir().catch(e => { ecran(false); $('#entree .erreur').textContent = e.message; }); } else ecran(false);
