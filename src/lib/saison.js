// Fruits et légumes de saison en France, mois par mois, pour mettre en avant les recettes du moment.
import { cleIngredient } from './courses.js';

const HIVER = ['poireau', 'chou', 'chou-fleur', 'chou de bruxelles', 'carotte', 'celeri', 'endive', 'mache', 'navet', 'panais', 'topinambour', 'betterave', 'epinard', 'potiron', 'potimarron', 'courge', 'butternut', 'orange', 'clementine', 'mandarine', 'pamplemousse', 'kiwi', 'pomme', 'poire'];
const AUTOMNE = ['potiron', 'potimarron', 'courge', 'butternut', 'champignon', 'poireau', 'chou', 'chou-fleur', 'brocoli', 'celeri', 'carotte', 'epinard', 'fenouil', 'betterave', 'patate douce', 'pomme', 'poire', 'raisin', 'coing', 'chataigne', 'figue', 'noix'];
const ETE = ['tomate', 'courgette', 'aubergine', 'poivron', 'concombre', 'haricot vert', 'mais', 'fenouil', 'salade', 'laitue', 'basilic', 'melon', 'pasteque', 'peche', 'nectarine', 'abricot', 'prune', 'framboise', 'myrtille', 'cerise', 'fraise'];

export const SAISON = [
  /* janvier */ [...HIVER],
  /* février */ [...HIVER],
  /* mars */ ['poireau', 'chou', 'carotte', 'endive', 'epinard', 'radis', 'navet', 'mache', 'betterave', 'pomme', 'poire', 'kiwi', 'orange', 'pamplemousse'],
  /* avril */ ['asperge', 'radis', 'epinard', 'artichaut', 'poireau', 'carotte', 'oignon nouveau', 'petit poi', 'laitue', 'rhubarbe', 'fraise', 'pomme', 'kiwi'],
  /* mai */ ['asperge', 'petit poi', 'radis', 'artichaut', 'epinard', 'laitue', 'salade', 'concombre', 'oignon nouveau', 'feve', 'rhubarbe', 'fraise', 'cerise'],
  /* juin */ ['courgette', 'tomate', 'concombre', 'haricot vert', 'petit poi', 'aubergine', 'poivron', 'fenouil', 'laitue', 'salade', 'radis', 'basilic', 'fraise', 'cerise', 'abricot', 'melon', 'framboise'],
  /* juillet */ [...ETE],
  /* août */ [...ETE],
  /* septembre */ ['tomate', 'courgette', 'aubergine', 'poivron', 'haricot vert', 'concombre', 'mais', 'champignon', 'potimarron', 'butternut', 'courge', 'patate douce', 'fenouil', 'raisin', 'pomme', 'poire', 'prune', 'figue', 'mure'],
  /* octobre */ [...AUTOMNE],
  /* novembre */ [...AUTOMNE.filter((x) => !['figue', 'raisin', 'fenouil'].includes(x)), 'endive', 'mache', 'navet', 'panais', 'topinambour', 'clementine', 'kiwi'],
  /* décembre */ [...HIVER, 'champignon', 'chataigne', 'brocoli'],
];

// Toujours disponibles, ni bonus ni malus.
const TOUJOURS = ['pomme de terre', 'carotte', 'oignon', 'oignon rouge', 'echalote', 'ail', 'citron', 'citron vert', 'gingembre', 'persil', 'coriandre', 'ciboulette', 'aneth', 'menthe', 'champignon de pari', 'banane', 'avocat', 'piment', 'pousse', 'bouquet garni', 'mangue', 'ananas', 'cerise tomate'];

const norm = (x) => ' ' + cleIngredient(x).replace(/-/g, ' ') + ' ';
const CONNUS = [...new Set([...SAISON.flat(), ...TOUJOURS])].map((k) => ({ k, n: norm(k).trim() })).sort((a, b) => b.n.length - a.n.length);
const NOMS_LISIBLES = { 'petit poi': 'petits pois', 'oignon nouveau': 'oignons nouveaux', 'chou de bruxelles': 'choux de Bruxelles', celeri: 'céleri', mache: 'mâche', epinard: 'épinards', clementine: 'clémentine', chataigne: 'châtaigne', feve: 'fèves', pasteque: 'pastèque', peche: 'pêche', mure: 'mûres', mais: 'maïs', 'haricot vert': 'haricots verts' };

/** Le produit de saison reconnu dans un nom d'ingrédient (le plus précis gagne), ou null. */
export function produitDe(nom) {
  const n = norm(nom);
  const t = CONNUS.find(({ n: k }) => n.includes(' ' + k + ' ') || n.includes(' ' + k));
  return t ? t.k : null;
}

/** Note de saison d'une recette pour un mois (0 = janvier). Positive = de saison. */
export function noteSaison(r, mois) {
  const du = new Set(SAISON[mois]);
  const toujours = new Set(TOUJOURS);
  let note = 0;
  let deSaison = [];
  for (const i of r.ingredients || []) {
    if (i.rayon && i.rayon !== 'fruits-legumes') continue; // conserves et surgelés : toute l'année
    const p = produitDe(i.nom);
    if (!p || toujours.has(p)) continue;
    if (du.has(p)) { note += 2; deSaison.push(p); } else note -= 3;
  }
  const tags = r.etiquettes || [];
  if ([10, 11, 0, 1].includes(mois)) { if (tags.includes('Réconfort')) note += 1; if (tags.includes('Léger')) note -= 1; }
  if ([5, 6, 7].includes(mois)) { if (tags.includes('Léger')) note += 1; if (tags.includes('Réconfort')) note -= 2; }
  return { note, deSaison: [...new Set(deSaison)].map((p) => NOMS_LISIBLES[p] || p) };
}

/** Les recettes les plus de saison ce mois-ci, plats d'abord puis un ou deux desserts. */
export function recettesDeSaison(recettes, mois, n = 8) {
  const notees = recettes.map((r) => ({ r, ...noteSaison(r, mois) })).filter((x) => x.note >= 2 && x.deSaison.length);
  notees.sort((a, b) => b.note - a.note || a.r.nom.localeCompare(b.r.nom, 'fr'));
  const plats = notees.filter((x) => !x.r.etiquettes?.includes('Dessert')).slice(0, n - 2);
  const desserts = notees.filter((x) => x.r.etiquettes?.includes('Dessert')).slice(0, n - plats.length);
  return [...plats, ...desserts];
}

/** Fruits et légumes du mois, lisibles. */
export function produitsDuMois(mois) {
  return [...new Set(SAISON[mois])].filter((p) => p !== 'salade' && p !== 'noix').map((p) => NOMS_LISIBLES[p] || p);
}
