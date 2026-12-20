import { describe, it, expect } from 'vitest';
import { CATALOGUE, lireIngredient, chercherCatalogue } from './catalogue.js';
import { ETIQUETTES, UNITES, RAYONS, listeDuMenu } from './courses.js';

describe('catalogue', () => {
  it('lit les ingrédients', () => {
    expect(lireIngredient('2 c. à s. Huile d\'olive')).toMatchObject({ qte: '2', unite: 'c. à s.', nom: "Huile d'olive" });
    expect(lireIngredient('1,2 kg Pommes de terre')).toMatchObject({ qte: '1,2', unite: 'kg', nom: 'Pommes de terre', rayon: 'fruits-legumes' });
    expect(lireIngredient('3 Œufs')).toMatchObject({ qte: '3', unite: '', nom: 'Œufs', rayon: 'frais' });
    expect(lireIngredient('Poivre')).toMatchObject({ qte: '', unite: '', nom: 'Poivre' });
  });
  it('contient plus de 100 recettes complètes et cohérentes', () => {
    expect(CATALOGUE.length).toBeGreaterThan(100);
    const noms = new Set();
    for (const r of CATALOGUE) {
      expect(noms.has(r.nom), r.nom).toBe(false);
      noms.add(r.nom);
      expect(r.emoji, r.nom).toBeTruthy();
      expect(r.parts, r.nom).toBeGreaterThan(0);
      expect(r.ingredients.length, r.nom).toBeGreaterThan(1);
      expect(r.etapes.length, r.nom).toBeGreaterThan(10);
      for (const e of r.etiquettes) expect(ETIQUETTES, `${r.nom} : ${e}`).toContain(e);
      for (const i of r.ingredients) {
        expect(UNITES, `${r.nom} : ${i.unite}`).toContain(i.unite);
        expect(RAYONS.map((x) => x[0])).toContain(i.rayon);
        expect(i.nom, r.nom).not.toMatch(/^\d/);
      }
    }
  });
  it('range presque tous les ingrédients dans un vrai rayon', () => {
    const tous = CATALOGUE.flatMap((r) => r.ingredients);
    const autres = [...new Set(tous.filter((i) => i.rayon === 'autre').map((i) => i.nom))];
    expect(autres, autres.join(', ')).toHaveLength(0);
  });
  it('cherche par nom, étiquette et ingrédient', () => {
    expect(chercherCatalogue('carbonara')[0].nom).toBe('Pâtes carbonara');
    expect(chercherCatalogue('lasagne').map((r) => r.nom)).toContain('Lasagnes aux légumes du soleil');
    expect(chercherCatalogue('poisson').length).toBeGreaterThan(8);
    expect(chercherCatalogue('reblochon').map((r) => r.nom)).toContain('Tartiflette');
  });
  it('adapte les courses au nombre de parts', () => {
    const r = CATALOGUE.find((x) => x.nom === 'Pâtes carbonara'); // écrite pour 4
    const l = listeDuMenu({ '0-soir': { type: 'recette', recette: 'c', parts: 2 } }, { c: r }, 2);
    expect(l.find((x) => x.nom === 'Spaghetti').quantite).toBe('200 g');
  });
});
