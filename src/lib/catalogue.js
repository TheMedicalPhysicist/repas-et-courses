// Catalogue intégré : plats classiques du quotidien, rédigés pour l'appli (voir catalogue.txt).
// Format : « # Nom | emoji | parts | minutes | étiquettes », « - quantité unité ingrédient », « > étape ».
import texte from './catalogue.txt?raw';
import { UNITES, devinerRayon, cleIngredient } from './courses.js';

const unitesTriees = UNITES.filter(Boolean).sort((a, b) => b.length - a.length);

export function lireIngredient(ligne) {
  let reste = ligne.trim();
  let qte = '';
  const m = reste.match(/^(\d+(?:[.,]\d+)?(?:\/\d+)?)\s+(.*)$/);
  if (m) { qte = m[1]; reste = m[2]; }
  let unite = '';
  if (qte) {
    const u = unitesTriees.find((x) => reste.startsWith(x + ' '));
    if (u) { unite = u; reste = reste.slice(u.length + 1); }
  }
  return { qte, unite, nom: reste, rayon: devinerRayon(reste) };
}

export function lireCatalogue(source) {
  const recettes = [];
  let r = null;
  for (const brut of source.split('\n')) {
    const l = brut.trim();
    if (l.startsWith('# ')) {
      const [nom, emoji, parts, temps, etiquettes] = l.slice(2).split('|').map((x) => x.trim());
      r = { cat: cleIngredient(nom).replace(/ /g, '-'), nom, emoji, parts: Number(parts) || 2, temps: Number(temps) || '', etiquettes: etiquettes ? etiquettes.split(',').map((e) => e.trim()) : [], ingredients: [], etapes: [] };
      recettes.push(r);
    } else if (r && l.startsWith('- ')) r.ingredients.push(lireIngredient(l.slice(2)));
    else if (r && l.startsWith('> ')) r.etapes.push(l.slice(2));
  }
  return recettes.map((x) => ({ ...x, etapes: x.etapes.join('\n') }));
}

export const CATALOGUE = lireCatalogue(texte);

/** Recherche par nom, étiquette ou ingrédient ; les noms qui commencent par le texte passent en premier. */
export function chercherCatalogue(q, liste = CATALOGUE) {
  const c = cleIngredient(q);
  if (!c) return liste;
  const score = (r) => {
    const n = cleIngredient(r.nom);
    if (n.startsWith(c)) return 0;
    if (n.split(' ').some((m) => m.startsWith(c))) return 1;
    if (n.includes(c)) return 2;
    if (r.etiquettes.some((e) => cleIngredient(e).startsWith(c))) return 3;
    if (r.ingredients.some((i) => cleIngredient(i.nom).includes(c))) return 4;
    return 9;
  };
  return liste.map((r) => [score(r), r]).filter(([s]) => s < 9).sort((a, b) => a[0] - b[0] || a[1].nom.localeCompare(b[1].nom, 'fr')).map(([, r]) => r);
}

/** Recette du catalogue prête à ranger dans le carnet (sans la clé interne). */
export const versCarnet = ({ cat, ...r }) => ({ ...r, source: cat });
