// Calculs purs de l'appli : semaines, menu, liste de courses. Testés par `npm test`.

export const JOURS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
export const MOMENTS = [['midi', 'Midi'], ['soir', 'Soir']];

/** Repas « spéciaux » : ne demandent aucun ingrédient. */
export const SPECIAUX = {
  restes: { label: 'Restes', emoji: '🥡' },
  resto: { label: 'Resto / livraison', emoji: '🍕' },
  solo: { label: 'Chacun de son côté', emoji: '🙌' },
  rien: { label: 'Pas de repas ici', emoji: '➖' },
};

export const RAYONS = [
  ['fruits-legumes', 'Fruits et légumes', '🥕'],
  ['frais', 'Frais et crèmerie', '🧀'],
  ['boucherie', 'Viande et poisson', '🥩'],
  ['boulangerie', 'Boulangerie', '🥖'],
  ['epicerie', 'Épicerie', '🥫'],
  ['surgeles', 'Surgelés', '🧊'],
  ['boissons', 'Boissons', '🧃'],
  ['maison', 'Maison et hygiène', '🧻'],
  ['chats', 'Chats', '🐈'],
  ['autre', 'Autre', '🛒'],
];
export const NOM_RAYON = Object.fromEntries(RAYONS.map(([k, l]) => [k, l]));

export const ETIQUETTES = ['Rapide', 'Végé', 'Gros batch', 'Léger', 'Réconfort', 'Week-end', 'Poisson', 'Dessert'];
export const UNITES = ['', 'g', 'kg', 'ml', 'cl', 'l', 'c. à s.', 'c. à c.', 'pincée', 'boîte', 'bocal', 'sachet', 'tranche', 'gousse', 'botte', 'branche', 'tige', 'carré', 'dose', 'tube'];

/* ---------- Dates et semaines ---------- */
const deux = (n) => String(n).padStart(2, '0');
export const versISO = (d) => `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`;
export const depuisISO = (s) => { const [a, m, j] = s.split('-').map(Number); return new Date(a, m - 1, j); };

/** Lundi de la semaine qui contient la date, au format AAAA-MM-JJ : c'est la clé d'une semaine. */
export function lundiDe(date = new Date()) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return versISO(d);
}
export function decalerSemaine(cle, n) {
  const d = depuisISO(cle);
  d.setDate(d.getDate() + 7 * n);
  return versISO(d);
}
export function dateDuJour(cle, jour) {
  const d = depuisISO(cle);
  d.setDate(d.getDate() + jour);
  return d;
}
export function titreSemaine(cle, aujourdHui = new Date()) {
  const ici = lundiDe(aujourdHui);
  if (cle === ici) return 'Cette semaine';
  if (cle === decalerSemaine(ici, 1)) return 'Semaine prochaine';
  if (cle === decalerSemaine(ici, -1)) return 'Semaine dernière';
  return 'Semaine du ' + depuisISO(cle).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
}
export const cleCase = (jour, moment) => `${jour}-${moment}`;

/* ---------- Noms d'ingrédients ---------- */
const sansAccents = (s) => s.replace(/œ/g, 'oe').replace(/Œ/g, 'Oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
/** Clé de regroupement : « Oignons » et « oignon » donnent la même ligne. */
export function cleIngredient(nom) {
  // Uniquement lettres, chiffres, espaces, tirets et apostrophes : la clé sert aussi de nom de champ Firestore.
  return sansAccents(String(nom || '').toLowerCase())
    .replace(/[^a-z0-9' -]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .map((m) => (m.length > 3 && /[sx]$/.test(m) && !/(ss|us|is)$/.test(m) ? m.slice(0, -1) : m))
    .join(' ');
}

// Mots-clés pour deviner le rayon d'un article (le premier rayon qui correspond gagne).
const MOTS_RAYONS = [
  // Exceptions d'abord : ces mots contiennent un mot-clé d'un autre rayon (« laitue » et « lait »…).
  ['fruits-legumes', ['laitue', 'haricots verts', 'haricot vert', 'pousse', 'oignons jaunes', 'oignon jaune', 'poivron jaune']],
  ['frais', ['jaune d oeuf', 'jaunes d oeuf', 'pate sablee']],
  ['surgeles', ['surgele']],
  ['boucherie', ['noix de saint jacques', 'saint jacques']],
  ['epicerie', ['tomates pelee', 'tomate pelee', 'beurre de cacahuete', 'sauce poisson', 'piments rouges seche', 'piment seche', 'lait de coco', 'creme de coco', 'pois chiche', 'cube de bouillon', 'bouillon', 'tomates concassee', 'tomate concassee', 'concentre de tomate', 'pate a tartiner', 'sauce tomate', 'coulis de tomate', 'thon en boite', 'mais en boite', 'piment en poudre', 'piment d espelette', 'petits pois', 'nouilles', 'pesto', 'petits oignons au vinaigre', 'gingembre en poudre', 'graines', 'citrons confits', 'citron confit', 'vinaigre', 'fleur d oranger', 'sucre']],
  ['chats', ['croquette', 'patee', 'litiere', 'chat', 'friandise chat']],
  ['surgeles', ['edamame', 'surgele', 'glace', 'frite', 'poelee']],
  ['maison', ['papier toilette', 'pq', 'essuie', 'sopalin', 'lessive', 'liquide vaisselle', 'pastille lave', 'eponge', 'sac poubelle', 'dentifrice', 'shampo', 'gel douche', 'savon', 'deodorant', 'mouchoir', 'coton', 'rasoir', 'javel', 'nettoyant', 'aluminium', 'film']],
  ['boissons', ['eau ', 'eau gazeuse', 'jus', 'soda', 'coca', 'biere', 'rhum', 'vin ', 'sirop', 'cafe', 'the ', 'tisane', 'lait d avoine', 'limonade']],
  ['boulangerie', ['pain', 'baguette', 'brioche', 'croissant', 'tortilla', 'wrap', 'pita', 'burger bun']],
  ['boucherie', ['palourde', 'plat de cote', 'paleron', 'os a moelle', 'entrecote', 'gambas', 'rumsteck', 'poitrine', 'lard', 'lapin', 'morue', 'charcuterie', 'poulet', 'boeuf', 'porc', 'veau', 'agneau', 'dinde', 'canard', 'steak', 'hache', 'saucisse', 'merguez', 'jambon', 'lardon', 'chorizo', 'bacon', 'poisson', 'saumon', 'cabillaud', 'thon frais', 'crevette', 'moule', 'colin', 'filet', 'escalope', 'roti']],
  ['frais', ['pecorino', 'burrata', 'saindoux', 'cheddar', 'reblochon', 'gnocchi', 'lait', 'beurre', 'creme', 'yaourt', 'fromage', 'emmental', 'gruyere', 'parmesan', 'mozzarella', 'feta', 'chevre', 'comte', 'raclette', 'oeuf', 'pate feuillete', 'pate brisee', 'pate a pizza', 'skyr', 'mascarpone', 'ricotta', 'tofu', 'houmous']],
  ['fruits-legumes', ['potimarron', 'asperge', 'feuilles de sauge', 'sauge', 'aneth', 'piment', 'bouquet garni', 'cerise', 'oignon', 'echalote', 'ail', 'carotte', 'tomate', 'courgette', 'aubergine', 'poivron', 'salade', 'laitue', 'epinard', 'chou', 'brocoli', 'poireau', 'pomme de terre', 'patate', 'champignon', 'concombre', 'avocat', 'citron', 'pomme', 'poire', 'banane', 'orange', 'clementine', 'fraise', 'raisin', 'kiwi', 'mangue', 'persil', 'basilic', 'coriandre', 'ciboulette', 'menthe', 'gingembre', 'radis', 'betterave', 'courge', 'potiron', 'butternut', 'haricot vert', 'petits pois frais', 'fenouil', 'celeri', 'navet', 'endive', 'mache', 'roquette', 'fruit', 'legume']],
  ['epicerie', ['cassonade', 'ananas en', 'linguine', 'pignon', 'garam masala', 'maizena', 'girofle', 'harissa', 'capre', 'miso', 'boulgour', 'genievre', 'pesto', 'lasagne', 'muscade', 'coquillette', 'tagliatelle', 'macaroni', 'fusilli', 'crozet', 'chapelure', 'sesame', 'ras el', 'safran', 'cacahuete', 'cannelle', 'gelatine', 'pate', 'spaghetti', 'penne', 'riz', 'semoule', 'quinoa', 'lentille', 'pois chiche', 'haricot', 'farine', 'sucre', 'sel', 'poivre', 'huile', 'vinaigre', 'moutarde', 'ketchup', 'mayonnaise', 'sauce', 'bouillon', 'epice', 'curry', 'paprika', 'cumin', 'curcuma', 'origan', 'thym', 'laurier', 'herbes de provence', 'conserve', 'coulis', 'concentre', 'lait de coco', 'chocolat', 'cereale', 'biscuit', 'confiture', 'miel', 'levure', 'noix', 'amande', 'olive', 'cornichon', 'thon', 'sardine', 'mais', 'compote', 'gateau', 'chips', 'apero', 'vanille', 'cacao', 'soja', 'nouille']],
];
export function devinerRayon(nom) {
  // Un mot-clé doit commencer un mot : « ail » ne reconnaît pas « cocktail ».
  const n = ' ' + sansAccents(String(nom || '').toLowerCase()).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
  for (const [rayon, mots] of MOTS_RAYONS) {
    if (mots.some((m) => n.includes(' ' + m))) return rayon;
  }
  return 'autre';
}

/**
 * Lit un article tapé à la main : « 2 kg de pommes » ou « pommes x3 » -> { nom, qte }.
 * La quantité est gardée à part du nom.
 */
export function lireArticle(texte) {
  const t = String(texte || '').trim();
  const devant = t.match(/^(\d+[.,]?\d*\s*(?:kg|g|l|cl|ml)?)\s+(?:de\s+|d['’]\s*)?(.+)$/i);
  const derriere = !devant && t.match(/^(.+?)\s+[x×](\d+)$/i);
  const [nom, qte] = devant ? [devant[2], devant[1]] : derriere ? [derriere[1], derriere[2]] : [t, ''];
  return { nom: nom.charAt(0).toUpperCase() + nom.slice(1), qte };
}

/** Durée lisible : 45 -> « 45 min », 135 -> « 2 h 15 ». */
export function duree(minutes) {
  const n = Number(minutes);
  if (!n) return '';
  if (n < 60) return `${n} min`;
  return `${Math.floor(n / 60)} h${n % 60 ? ' ' + deux(n % 60) : ''}`;
}

/* ---------- Quantités ---------- */
const FAMILLES = { g: ['masse', 1], kg: ['masse', 1000], ml: ['volume', 1], cl: ['volume', 10], l: ['volume', 1000] };
export const nombre = (v) => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  const t = String(v ?? '').trim().replace(',', '.');
  if (/^\d+\/\d+$/.test(t)) { const [a, b] = t.split('/').map(Number); return b ? a / b : null; }
  return t !== '' && /^\d*\.?\d+$/.test(t) ? Number(t) : null;
};
const arrondi = (x) => {
  if (x >= 100) return Math.round(x / 5) * 5;
  if (x >= 10) return Math.round(x);
  return Math.round(x * 4) / 4; // au quart près : 1,5 oignon, 0,25 l
};
const ENTIERES = ['', 'boîte', 'bocal', 'sachet', 'gousse', 'botte', 'branche', 'tige', 'tranche', 'pièce', 'paquet', 'carré', 'dose', 'tube'];
const PETITES = ['c. à s.', 'c. à c.', 'pincée'];
const fr = (x) => String(arrondi(x)).replace('.', ',');

/** Texte d'une quantité regroupée : { masse: 450 } -> « 450 g », { unites: {'': 2} } -> « 2 ». */
export function texteQuantite(q) {
  const morceaux = [];
  if (q.masse) morceaux.push(q.masse >= 1000 ? fr(q.masse / 1000) + ' kg' : fr(q.masse) + ' g');
  if (q.volume) morceaux.push(q.volume >= 1000 ? fr(q.volume / 1000) + ' l' : q.volume >= 100 ? fr(q.volume / 10) + ' cl' : fr(q.volume) + ' ml');
  for (const [u, n] of Object.entries(q.unites || {})) {
    // En magasin, on n'achète pas une demi-boîte ni une cuillère de sel : arrondi au-dessus, ou rien.
    if (PETITES.includes(u)) continue;
    const x = ENTIERES.includes(u) ? Math.ceil(n - 0.01) : n;
    const pluriel = x > 1 && ['boîte', 'sachet', 'gousse', 'botte', 'branche', 'tige', 'tranche', 'pièce', 'paquet', 'carré', 'dose', 'tube'].includes(u) ? 's' : u === 'bocal' && x > 1 ? '' : '';
    morceaux.push(fr(x) + (u ? ' ' + u + pluriel : ''));
  }
  return morceaux.join(' + ');
}

function ajouterQuantite(q, qte, unite) {
  const n = nombre(qte);
  if (n == null) { q.sansQte = true; return; }
  const u = String(unite || '').trim().toLowerCase();
  if (FAMILLES[u]) {
    const [fam, mult] = FAMILLES[u];
    q[fam] = (q[fam] || 0) + n * mult;
  } else {
    q.unites = q.unites || {};
    q.unites[u] = (q.unites[u] || 0) + n;
  }
}

/** Les repas du menu qui demandent des courses : [{ cle, recette, parts }]. */
export function repasAvecRecette(semaine, recettes) {
  return Object.entries(semaine || {})
    .filter(([, r]) => r?.type === 'recette' && recettes[r.recette])
    .map(([cle, r]) => ({ cle, recette: recettes[r.recette], id: r.recette, parts: nombre(r.parts) || null }));
}

/**
 * Liste générée à partir du menu d'une semaine.
 * Les quantités sont ajustées au nombre de parts de chaque repas, puis additionnées par ingrédient.
 * Renvoie [{ cle, nom, rayon, quantite, plats: [noms] }].
 */
export function listeDuMenu(semaine, recettes, partsParDefaut = 2) {
  const lignes = new Map();
  for (const { recette, parts } of repasAvecRecette(semaine, recettes)) {
    const base = nombre(recette.parts) || partsParDefaut;
    const facteur = (parts || partsParDefaut) / base;
    for (const ing of recette.ingredients || []) {
      if (!String(ing.nom || '').trim()) continue;
      const cle = cleIngredient(ing.nom);
      if (!lignes.has(cle)) lignes.set(cle, { cle, nom: ing.nom.trim(), rayon: ing.rayon || devinerRayon(ing.nom), q: {}, plats: [] });
      const l = lignes.get(cle);
      const n = nombre(ing.qte);
      ajouterQuantite(l.q, n == null ? ing.qte : n * facteur, ing.unite);
      if (!l.plats.includes(recette.nom)) l.plats.push(recette.nom);
    }
  }
  return [...lignes.values()].map(({ q, ...l }) => ({ ...l, quantite: texteQuantite(q) }));
}

/** Regroupe des articles par rayon, dans l'ordre du magasin. */
export function parRayon(articles) {
  return RAYONS.map(([k, label, emoji]) => ({ k, label, emoji, articles: articles.filter((a) => (NOM_RAYON[a.rayon] ? a.rayon : 'autre') === k) }))
    .filter((g) => g.articles.length);
}

/**
 * Dernière fois que chaque recette a été au menu (jusqu'à aujourd'hui inclus) :
 * { idRecette: Date }.
 */
export function derniersRepas(semaines, aujourdHui = new Date()) {
  const fin = new Date(aujourdHui.getFullYear(), aujourdHui.getMonth(), aujourdHui.getDate());
  const res = {};
  for (const [cle, semaine] of Object.entries(semaines || {})) {
    for (const [c, r] of Object.entries(semaine || {})) {
      if (r?.type !== 'recette') continue;
      const d = dateDuJour(cle, Number(c.split('-')[0]));
      if (d > fin) continue;
      if (!res[r.recette] || d > res[r.recette]) res[r.recette] = d;
    }
  }
  return res;
}

/** « Mangé il y a 3 semaines », « Jamais au menu »… */
export function depuisQuand(date, aujourdHui = new Date()) {
  if (!date) return 'Jamais au menu';
  const jours = Math.round((new Date(aujourdHui.getFullYear(), aujourdHui.getMonth(), aujourdHui.getDate()) - date) / 864e5);
  if (jours <= 0) return "Au menu aujourd'hui";
  if (jours === 1) return 'Mangé hier';
  if (jours < 7) return `Mangé il y a ${jours} jours`;
  const s = Math.floor(jours / 7);
  if (s < 9) return `Pas mangé depuis ${s} semaine${s > 1 ? 's' : ''}`;
  return `Pas mangé depuis ${Math.floor(jours / 30)} mois`;
}

/** Recettes à ressortir : jamais au menu ou pas mangées depuis au moins `semaines` semaines, les plus anciennes d'abord. */
export function aRessortir(recettes, derniers, aujourdHui = new Date(), semaines = 4) {
  const limite = new Date(aujourdHui.getFullYear(), aujourdHui.getMonth(), aujourdHui.getDate() - semaines * 7);
  return Object.entries(recettes)
    .filter(([id]) => !derniers[id] || derniers[id] <= limite)
    .sort(([a], [b]) => (derniers[a]?.getTime() || 0) - (derniers[b]?.getTime() || 0))
    .map(([id]) => id);
}
