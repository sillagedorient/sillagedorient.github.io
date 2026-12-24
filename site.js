fetch('catalogue.json', { cache: 'no-cache' }).then(r => { if (!r.ok) throw 0; return r.json(); }).then(demarrer, () => {
  $('#jour').innerHTML = '<div><h1>Le catalogue ne s’affiche pas</h1><p class="resume">Vérifiez votre connexion, puis rechargez la page.</p></div>';
}).finally(() => document.documentElement.classList.add('pret'));

function demarrer(catalogue) {
const { boutique, parfums } = catalogue;
$$('[data-nom]').forEach(e => e.textContent = boutique.nom); document.title = boutique.nom;
$('#marque').innerHTML = marque(boutique); if (boutique.logo) $('link[rel=icon]').href = dossierPhotos + boutique.logo;
const wa = t => `https://wa.me/${boutique.whatsapp}?text=${encodeURIComponent(t)}`;
const nomComplet = p => p.marque ? `${p.nom} (${p.marque})` : p.nom;
const demande = p => wa(`Bonjour, je suis intéressé(e) par le parfum ${nomComplet(p)}. Est-il disponible, et à quel prix ?`);
const notes = p => [['Tête', p.tete], ['Cœur', p.coeur], ['Fond', p.fond]].filter(n => n[1]).map(n => `<dt>${n[0]}</dt><dd>${esc(n[1])}</dd>`).join('');

/* ----- parfum du jour : change tout seul à minuit ----- */
function montrer() {
  const p = programme(catalogue, 1)[0]?.p;
  if (!p) { $('#jour').innerHTML = `<div><h1>${esc(boutique.nom)}</h1><p class="resume">Les parfums arrivent bientôt.</p></div>`; return; }
  habiller(document.documentElement, p.couleur);
  $('#jour').innerHTML = `<div class="entre"><p class="quand">Le parfum du jour, ${esc(dateFr(new Date(), { weekday: 'long', day: 'numeric', month: 'long' }))}</p><h1>${esc(p.nom)}</h1><p class="maison">${esc(p.marque)}</p><p class="resume">${esc(p.resume)}</p><dl>${notes(p)}</dl><div class="actes"><a class="btn plein" target="_blank" rel="noopener" href="${esc(demande(p))}">Commander sur WhatsApp</a><a class="btn" href="#parfums">Voir tous les parfums</a></div></div><div class="scene"><div class="arche"><div class="entre" style="display:contents">${image(p)}</div></div></div>`;
}
let jour = jourNo();
montrer();
setInterval(() => { if (jourNo() !== jour) { jour = jourNo(); montrer(); } }, 30000);

/* ----- catalogue et sélection ----- */
const choisis = new Set(); let filtre = '';
const etat = b => { const oui = choisis.has(b.dataset.id); b.setAttribute('aria-pressed', oui); b.textContent = oui ? 'Ajouté' : 'Ajouter'; };
function dessiner() {
  $('#liste').innerHTML = parfums.filter(p => !filtre || p.style === filtre).map(p => `<article><div ${habit('vue', p.couleur)}>${image(p)}${p.dispo ? '' : '<span class="badge">Épuisé</span>'}</div><div class="ligne"><h3>${esc(p.nom)}</h3><b>${esc(p.prix)}</b></div><small>${esc([p.marque, p.prix ? '' : 'prix sur WhatsApp'].filter(Boolean).join(', '))}</small><p>${esc(p.resume)}</p>${notes(p) ? `<details><summary>Voir les notes</summary><dl>${notes(p)}</dl></details>` : ''}<div class="pied">${p.dispo ? `<a class="btn plein" target="_blank" rel="noopener" href="${esc(demande(p))}">Commander</a><button class="btn plus" data-id="${esc(p.id)}" aria-label="Ajouter ${esc(p.nom)} à ma sélection"></button>` : `<a class="btn" target="_blank" rel="noopener" href="${esc(wa(`Bonjour, quand le parfum ${nomComplet(p)} sera-t-il de nouveau disponible ?`))}">Demander son retour</a>`}</div></article>`).join('');
  $$('.plus').forEach(etat);
}
function panier() {
  const n = choisis.size; $('#panier').hidden = !n; document.body.classList.toggle('choix', !!n);
  $('#compte').textContent = n + (n > 1 ? ' parfums choisis' : ' parfum choisi');
  $('#envoyer').href = wa('Bonjour, je suis intéressé(e) par :\n' + parfums.filter(p => choisis.has(p.id)).map(p => '- ' + nomComplet(p)).join('\n') + '\nEst-ce disponible, et à quel prix ?');
}
$('#liste').addEventListener('click', e => { const b = e.target.closest('.plus'); if (!b) return; const id = b.dataset.id; choisis.has(id) ? choisis.delete(id) : choisis.add(id); etat(b); panier(); });
$('#vider').addEventListener('click', () => { choisis.clear(); $$('.plus').forEach(etat); panier(); });
const utiles = categories(catalogue).filter(c => parfums.some(p => p.style === c.id)); // pas de bouton pour une catégorie vide
$('#filtres').innerHTML = [{ id: '', nom: 'Tous' }, ...utiles].map(c => `<button class="btn" data-f="${esc(c.id)}" aria-pressed="${!c.id}">${esc(c.nom)}</button>`).join('');
$('#filtres').hidden = !utiles.length;
$$('[data-f]').forEach(b => b.addEventListener('click', () => { filtre = b.dataset.f; $$('[data-f]').forEach(x => x.setAttribute('aria-pressed', x === b)); dessiner(); }));
$('#ecrire').href = wa('Bonjour, je vous écris depuis votre site de parfums.');
$('#numero').textContent = boutique.whatsapp ? '+' + boutique.whatsapp : '';
$('#exemples').hidden = !boutique.exemples;
dessiner();
}
