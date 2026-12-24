import { describe, it, expect } from 'vitest';
import {
  lundiDe, decalerSemaine, titreSemaine, cleIngredient, devinerRayon, listeDuMenu, parRayon,
  derniersRepas, depuisQuand, aRessortir, texteQuantite, nombre, lireArticle, duree,
} from './courses.js';

describe('semaines', () => {
  it('donne le lundi de la semaine', () => {
    expect(lundiDe(new Date(2026, 11, 20))).toBe('2026-12-14'); // dimanche
    expect(lundiDe(new Date(2026, 11, 21))).toBe('2026-12-21'); // lundi
    expect(lundiDe(new Date(2027, 0, 1))).toBe('2026-12-28');
  });
  it('avance et recule', () => {
    expect(decalerSemaine('2026-12-28', 1)).toBe('2027-01-04');
    expect(decalerSemaine('2026-12-28', -1)).toBe('2026-12-21');
  });
  it('nomme les semaines proches', () => {
    const auj = new Date(2026, 11, 20);
    expect(titreSemaine('2026-12-14', auj)).toBe('Cette semaine');
    expect(titreSemaine('2026-12-21', auj)).toBe('Semaine prochaine');
    expect(titreSemaine('2026-12-07', auj)).toBe('Semaine dernière');
    expect(titreSemaine('2027-01-04', auj)).toBe('Semaine du 4 janvier');
  });
});

describe('ingrédients', () => {
  it('regroupe pluriels, majuscules et accents', () => {
    expect(cleIngredient('Oignons')).toBe(cleIngredient('oignon'));
    expect(cleIngredient('Œufs ')).toBe(cleIngredient('œuf'));
    expect(cleIngredient('Tomates cerises')).toBe(cleIngredient('tomate cerise'));
    expect(cleIngredient('Riz')).toBe('riz');
    expect(cleIngredient('Bœuf')).toBe('boeuf');
    expect(cleIngredient('Lait 1.5% / bio')).toBe('lait 1 5 bio');
  });
  it('devine le rayon', () => {
    expect(devinerRayon('Oignon')).toBe('fruits-legumes');
    expect(devinerRayon('Lait de coco')).toBe('epicerie');
    expect(devinerRayon('Lait demi-écrémé')).toBe('frais');
    expect(devinerRayon('Croquettes Willow')).toBe('chats');
    expect(devinerRayon('Papier toilette')).toBe('maison');
    expect(devinerRayon('Bœuf haché')).toBe('boucherie');
    expect(devinerRayon('Tomates concassées')).toBe('epicerie');
    expect(devinerRayon('Cocktail')).toBe('autre');
    expect(devinerRayon('Truc inconnu')).toBe('autre');
  });
  it('lit les quantités', () => {
    expect(nombre('1,5')).toBe(1.5);
    expect(nombre('1/2')).toBe(0.5);
    expect(nombre('')).toBe(null);
    expect(nombre('un peu')).toBe(null);
  });
  it('écrit les quantités', () => {
    expect(texteQuantite({ masse: 1500 })).toBe('1,5 kg');
    expect(texteQuantite({ volume: 250 })).toBe('25 cl');
    expect(texteQuantite({ masse: 200, unites: { '': 2 } })).toBe('200 g + 2');
    expect(texteQuantite({ unites: { 'boîte': 0.5, 'c. à s.': 2 } })).toBe('1 boîte');
    expect(texteQuantite({ unites: { gousse: 3 } })).toBe('3 gousses');
  });
});

describe('liste du menu', () => {
  const recettes = {
    a: { nom: 'Bolo', parts: 4, ingredients: [{ nom: 'Oignon', qte: '1', unite: '' }, { nom: 'Bœuf haché', qte: '400', unite: 'g' }, { nom: 'Sel', qte: '', unite: '' }] },
    b: { nom: 'Soupe', parts: 2, ingredients: [{ nom: 'oignons', qte: '2', unite: '' }, { nom: 'Crème', qte: '10', unite: 'cl' }] },
  };
  it('additionne et ajuste aux parts', () => {
    const semaine = {
      '0-soir': { type: 'recette', recette: 'a', parts: 2 }, // moitié de la recette
      '1-soir': { type: 'recette', recette: 'b' }, // 2 parts par défaut
      '2-midi': { type: 'restes' },
      '3-soir': { type: 'recette', recette: 'disparue' },
    };
    const l = listeDuMenu(semaine, recettes, 2);
    const oignon = l.find((x) => x.cle === cleIngredient('oignon'));
    expect(oignon.quantite).toBe('3'); // 2,5 oignons : on en achète 3
    expect(oignon.plats).toEqual(['Bolo', 'Soupe']);
    expect(l.find((x) => x.nom === 'Bœuf haché').quantite).toBe('200 g');
    expect(l.find((x) => x.nom === 'Crème').quantite).toBe('10 cl');
    expect(l.find((x) => x.nom === 'Sel').quantite).toBe('');
    expect(l).toHaveLength(4);
  });
  it('range par rayon dans l\'ordre du magasin', () => {
    const g = parRayon([{ nom: 'x', rayon: 'epicerie' }, { nom: 'y', rayon: 'fruits-legumes' }, { nom: 'z', rayon: 'inconnu' }]);
    expect(g.map((x) => x.k)).toEqual(['fruits-legumes', 'epicerie', 'autre']);
  });
});

describe('recettes à ressortir', () => {
  const auj = new Date(2026, 11, 20);
  const semaines = {
    '2026-12-14': { '0-soir': { type: 'recette', recette: 'a' }, '6-soir': { type: 'recette', recette: 'c' } },
    '2026-11-02': { '2-midi': { type: 'recette', recette: 'b' } },
    '2026-12-21': { '0-soir': { type: 'recette', recette: 'd' } }, // futur : ne compte pas
  };
  const d = derniersRepas(semaines, auj);
  it('trouve la dernière fois', () => {
    expect(d.a).toEqual(new Date(2026, 11, 14));
    expect(d.b).toEqual(new Date(2026, 10, 4));
    expect(d.d).toBeUndefined();
  });
  it('dit depuis quand', () => {
    expect(depuisQuand(d.c, auj)).toBe("Au menu aujourd'hui");
    expect(depuisQuand(d.a, auj)).toBe('Mangé il y a 6 jours');
    expect(depuisQuand(d.b, auj)).toBe('Pas mangé depuis 6 semaines');
    expect(depuisQuand(undefined, auj)).toBe('Jamais au menu');
  });
  it('propose les plus anciennes', () => {
    const r = { a: {}, b: {}, c: {}, d: {} };
    expect(aRessortir(r, d, auj)).toEqual(['d', 'b']);
  });
});

describe('saisie et affichage', () => {
  it('sépare la quantité du nom', () => {
    expect(lireArticle('2 kg pommes')).toEqual({ nom: 'Pommes', qte: '2 kg' });
    expect(lireArticle('2 kg de pommes')).toEqual({ nom: 'Pommes', qte: '2 kg' });
    expect(lireArticle("1 l d'huile d'olive")).toEqual({ nom: "Huile d'olive", qte: '1 l' });
    expect(lireArticle('6 œufs')).toEqual({ nom: 'Œufs', qte: '6' });
    expect(lireArticle('pommes x3')).toEqual({ nom: 'Pommes', qte: '3' });
    expect(lireArticle(' litière ')).toEqual({ nom: 'Litière', qte: '' });
    expect(lireArticle('2 desserts')).toEqual({ nom: 'Desserts', qte: '2' });
  });
  it('écrit les durées en heures', () => {
    expect(duree(45)).toBe('45 min');
    expect(duree(60)).toBe('1 h');
    expect(duree(135)).toBe('2 h 15');
    expect(duree(65)).toBe('1 h 05');
    expect(duree('')).toBe('');
  });
});
