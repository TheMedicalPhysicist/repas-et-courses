import { describe, it, expect } from 'vitest';
import { CATALOGUE } from './catalogue.js';
import { produitDe, noteSaison, recettesDeSaison, produitsDuMois } from './saison.js';

const nom = (n) => CATALOGUE.find((r) => r.nom === n);

describe('saison', () => {
  it('reconnaît le produit le plus précis', () => {
    expect(produitDe('Pommes de terre')).toBe('pomme de terre');
    expect(produitDe('Pommes')).toBe('pomme');
    expect(produitDe('Haricots verts')).toBe('haricot vert');
    expect(produitDe('Courge butternut')).toBe('butternut');
    expect(produitDe('Petits pois surgelés')).toBe('petit poi');
  });
  it("met en avant l'hiver en décembre et l'été en juillet", () => {
    expect(noteSaison(nom('Velouté de potimarron'), 11).note).toBeGreaterThan(0);
    expect(noteSaison(nom('Salade grecque'), 11).note).toBeLessThan(0);
    expect(noteSaison(nom('Salade grecque'), 6).note).toBeGreaterThan(0);
    const dec = recettesDeSaison(CATALOGUE, 11).map((x) => x.r.nom);
    expect(dec.length).toBeGreaterThanOrEqual(6);
    expect(dec).not.toContain('Ratatouille');
    const juil = recettesDeSaison(CATALOGUE, 6).map((x) => x.r.nom);
    expect(juil).not.toContain('Velouté de potimarron');
  });
  it('a assez de recettes chaque mois', () => {
    for (let m = 0; m < 12; m++) {
      expect(recettesDeSaison(CATALOGUE, m).length, `mois ${m}`).toBeGreaterThanOrEqual(6);
      expect(produitsDuMois(m).length).toBeGreaterThan(8);
    }
  });
});
