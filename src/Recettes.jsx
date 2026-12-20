import { useMemo, useState } from 'react';
import {
  ETIQUETTES, UNITES, RAYONS, EXEMPLES, JOURS, MOMENTS, cleCase, devinerRayon, derniersRepas, depuisQuand,
  aRessortir, cleIngredient, nombre, titreSemaine,
} from './lib/courses.js';
import { SUPPR, nouvelId } from './useCuisine.js';
import { IC, Icone, Feuille, Compteur, vibrer } from './ui.jsx';

const EMOJIS = ['🍝', '🍛', '🥘', '🍲', '🥗', '🥧', '🍕', '🍔', '🌮', '🍗', '🥩', '🐟', '🍣', '🍜', '🥣', '🍳', '🥞', '🧀', '🥦', '🍰'];

export default function Recettes({ d, ecrire, semaine, montrer }) {
  const [q, setQ] = useState('');
  const [filtre, setFiltre] = useState('');
  const [vue, setVue] = useState(null); // id
  const [edition, setEdition] = useState(null); // id ou 'nouvelle'
  const auj = new Date();
  const derniers = useMemo(() => derniersRepas(d.semaines, auj), [d.semaines]); // eslint-disable-line
  const ids = Object.keys(d.recettes);
  const liste = Object.entries(d.recettes)
    .filter(([, r]) => !q || cleIngredient(r.nom).includes(cleIngredient(q)) || (r.ingredients || []).some((i) => cleIngredient(i.nom).includes(cleIngredient(q))))
    .filter(([, r]) => !filtre || (r.etiquettes || []).includes(filtre))
    .sort(([, a], [, b]) => a.nom.localeCompare(b.nom, 'fr'));
  const ressortir = aRessortir(d.recettes, derniers, auj).slice(0, 6);

  const ajouterExemples = () => {
    ecrire(Object.fromEntries(EXEMPLES.map((r) => [`recettes.${nouvelId()}`, r])));
    montrer('6 recettes ajoutées. Modifiez-les ou supprimez-les à votre goût.');
  };

  if (!ids.length) {
    return (
      <div className="carte vide">
        <span className="grand-emoji" aria-hidden="true">📖</span>
        <b>Votre carnet de recettes est vide</b>
        <p className="muet">Ajoutez vos plats avec leurs ingrédients : la liste de courses se fera toute seule à partir du menu.</p>
        <button className="btn-noir" onClick={() => setEdition('nouvelle')}><Icone d={IC.plus} taille={18} /> Nouvelle recette</button>
        <button className="lien" onClick={ajouterExemples}>Commencer avec 6 recettes d'exemple</button>
        {edition && <EditionRecette d={d} id={edition} ecrire={ecrire} onFermer={() => setEdition(null)} />}
      </div>
    );
  }

  return (
    <div className="pile large">
      <div className="barre-recettes">
        <label className="recherche">
          <Icone d={IC.chercher} taille={18} />
          <input className="in" placeholder="Chercher un plat ou un ingrédient" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Chercher une recette" />
        </label>
        <button className="btn-noir" onClick={() => setEdition('nouvelle')}><Icone d={IC.plus} taille={18} /> Nouvelle recette</button>
      </div>
      <div className="puces defile">
        <button className={'puce' + (!filtre ? ' active' : '')} onClick={() => setFiltre('')}>Toutes ({ids.length})</button>
        {ETIQUETTES.filter((e) => Object.values(d.recettes).some((r) => (r.etiquettes || []).includes(e))).map((e) => (
          <button key={e} className={'puce' + (filtre === e ? ' active' : '')} onClick={() => setFiltre(filtre === e ? '' : e)}>{e}</button>
        ))}
      </div>

      {!q && !filtre && ressortir.length > 0 && Object.keys(derniers).length > 0 && (
        <section className="pile">
          <h2>À ressortir</h2>
          <div className="ressortir defile">
            {ressortir.map((id) => {
              const r = d.recettes[id];
              return (
                <button key={id} className="carte mini-recette" onClick={() => setVue(id)}>
                  <span className="emoji-grand">{r.emoji || '🍽️'}</span>
                  <b>{r.nom}</b>
                  <span className="petit muet">{depuisQuand(derniers[id], auj)}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      <div className="grille-recettes">
        {liste.map(([id, r]) => (
          <button key={id} className="carte carte-recette" onClick={() => { vibrer(); setVue(id); }}>
            <span className="emoji-grand">{r.emoji || '🍽️'}</span>
            <span className="pile serre">
              <b className="recette-nom">{r.nom}</b>
              <span className="petit muet">
                {[r.temps && `${r.temps} min`, `${(r.ingredients || []).length} ingrédients`].filter(Boolean).join(' · ')}
              </span>
              <span className="petit muet">{depuisQuand(derniers[id], auj)}</span>
            </span>
            {(r.etiquettes || []).length > 0 && <span className="etiquettes">{r.etiquettes.map((e) => <span key={e} className="etiquette">{e}</span>)}</span>}
          </button>
        ))}
        {!liste.length && <p className="muet">Aucune recette ne correspond.</p>}
      </div>

      {vue && d.recettes[vue] && (
        <FicheRecette d={d} id={vue} semaine={semaine} ecrire={ecrire} derniers={derniers}
          onModifier={() => { setEdition(vue); setVue(null); }}
          onSupprimer={() => {
            const r = d.recettes[vue];
            const id = vue;
            ecrire({ [`recettes.${id}`]: SUPPR });
            setVue(null);
            montrer(`${r.nom} supprimée.`, () => ecrire({ [`recettes.${id}`]: r }));
          }}
          montrer={montrer}
          onFermer={() => setVue(null)} />
      )}
      {edition && <EditionRecette d={d} id={edition} ecrire={ecrire} onFermer={(id) => { setEdition(null); if (id) setVue(id); }} />}
    </div>
  );
}

function FicheRecette({ d, id, semaine, ecrire, derniers, onModifier, onSupprimer, onFermer, montrer }) {
  const r = d.recettes[id];
  const base = nombre(r.parts) || d.reglages.parts || 2;
  const [parts, setParts] = useState(d.reglages.parts || base);
  const [planifier, setPlanifier] = useState(false);
  const menu = d.semaines[semaine] || {};
  const qte = (i) => {
    const n = nombre(i.qte);
    if (n == null) return i.qte;
    const x = (n * parts) / base;
    return String(x >= 10 ? Math.round(x) : Math.round(x * 4) / 4).replace('.', ',');
  };
  const etapes = String(r.etapes || '').split('\n').map((e) => e.trim()).filter(Boolean);

  return (
    <Feuille titre={r.nom} onFermer={onFermer} large
      pied={<>
        <button className="lien rouge" onClick={onSupprimer}>Supprimer</button>
        <button className="btn-blanc" onClick={onModifier}><Icone d={IC.crayon} taille={18} /> Modifier</button>
        <button className="btn-noir" onClick={() => setPlanifier(!planifier)}><Icone d={IC.semaine} taille={18} /> Mettre au menu</button>
      </>}>
      <div className="fiche-tete">
        <span className="emoji-geant">{r.emoji || '🍽️'}</span>
        <div className="pile serre">
          <span className="muet">{[r.temps && `${r.temps} min`, depuisQuand(derniers[id])].filter(Boolean).join(' · ')}</span>
          {(r.etiquettes || []).length > 0 && <span className="etiquettes">{r.etiquettes.map((e) => <span key={e} className="etiquette">{e}</span>)}</span>}
        </div>
      </div>

      {planifier && (
        <div className="carte-interne">
          <b>{titreSemaine(semaine)} : choisissez le repas</b>
          <div className="mini-semaine">
            {JOURS.map((j, i) => (
              <div key={j} className="mini-jour">
                <span className="petit muet">{j.slice(0, 3)}</span>
                {MOMENTS.map(([m, l]) => {
                  const pris = menu[cleCase(i, m)];
                  return (
                    <button key={m} className={'mini-case' + (pris ? ' prise' : '')} title={pris ? 'Déjà un repas : il sera remplacé' : ''}
                      onClick={() => {
                        ecrire({ [`semaines.${semaine}.${cleCase(i, m)}`]: { type: 'recette', recette: id, ...(parts !== (d.reglages.parts || 2) ? { parts } : {}) } });
                        onFermer();
                        montrer(`${r.nom} : ${j.toLowerCase()} ${l.toLowerCase()}.`, () => ecrire({ [`semaines.${semaine}.${cleCase(i, m)}`]: pris || SUPPR }));
                      }}>{l}</button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="titre-ligne">
        <h3>Ingrédients</h3>
        <Compteur valeur={parts} onChange={setParts} label="Nombre de parts" />
      </div>
      <p className="petit muet">Pour {parts} part{parts > 1 ? 's' : ''} (recette écrite pour {base}).</p>
      <ul className="ingredients">
        {(r.ingredients || []).map((i, k) => (
          <li key={k}><span className="ing-qte">{[qte(i), i.unite].filter(Boolean).join(' ')}</span> <span>{i.nom}</span></li>
        ))}
      </ul>
      {etapes.length > 0 && (
        <>
          <h3>Préparation</h3>
          <ol className="etapes-recette">{etapes.map((e, k) => <li key={k}>{e}</li>)}</ol>
        </>
      )}
    </Feuille>
  );
}

const ingVide = () => ({ qte: '', unite: '', nom: '', rayon: '' });

function EditionRecette({ d, id, ecrire, onFermer }) {
  const existante = id !== 'nouvelle' ? d.recettes[id] : null;
  const [r, setR] = useState(() => ({
    nom: '', emoji: '🍽️', parts: d.reglages.parts || 2, temps: '', etiquettes: [], etapes: '',
    ...(existante || {}),
    ingredients: [...(existante?.ingredients || []), ingVide()],
  }));
  const maj = (k, v) => setR((x) => ({ ...x, [k]: v }));
  const majIng = (k, champ, v) => setR((x) => {
    const ingredients = x.ingredients.map((i, n) => (n === k ? { ...i, [champ]: v } : i));
    // Une ligne vide reste toujours en bas pour taper l'ingrédient suivant.
    if (ingredients.at(-1).nom.trim()) ingredients.push(ingVide());
    return { ...x, ingredients };
  });
  const enregistrer = () => {
    const propre = {
      ...r,
      nom: r.nom.trim(),
      parts: nombre(r.parts) || 2,
      temps: nombre(r.temps) || '',
      ingredients: r.ingredients.filter((i) => i.nom.trim()).map((i) => ({ ...i, nom: i.nom.trim(), rayon: i.rayon || devinerRayon(i.nom) })),
    };
    const cle = existante ? id : nouvelId();
    ecrire({ [`recettes.${cle}`]: propre });
    onFermer(cle);
  };

  return (
    <Feuille titre={existante ? 'Modifier la recette' : 'Nouvelle recette'} onFermer={() => onFermer()} large
      pied={<>
        <button className="btn-blanc" onClick={() => onFermer()}>Annuler</button>
        <button className="btn-noir" disabled={!r.nom.trim()} onClick={enregistrer}>Enregistrer</button>
      </>}>
      <label className="champ"><span className="lbl">Nom du plat</span>
        <input data-focus className="in" value={r.nom} placeholder="ex. Lasagnes de Laura" onChange={(e) => maj('nom', e.target.value)} /></label>
      <div className="champ"><span className="lbl">Icône</span>
        <div className="puces">
          {EMOJIS.map((e) => <button key={e} type="button" className={'puce emoji-puce' + (r.emoji === e ? ' active' : '')} aria-label={e} onClick={() => maj('emoji', e)}>{e}</button>)}
        </div>
      </div>
      <div className="deux-champs">
        <div className="champ"><span className="lbl">Pour combien de parts ?</span>
          <Compteur valeur={nombre(r.parts) || 2} onChange={(n) => maj('parts', n)} label="Parts" /></div>
        <label className="champ"><span className="lbl">Temps total (min)</span>
          <input className="in" inputMode="numeric" value={r.temps} onChange={(e) => maj('temps', e.target.value)} /></label>
      </div>
      <div className="champ"><span className="lbl">Étiquettes</span>
        <div className="puces">
          {ETIQUETTES.map((e) => {
            const on = r.etiquettes.includes(e);
            return <button key={e} type="button" className={'puce' + (on ? ' active' : '')} aria-pressed={on} onClick={() => maj('etiquettes', on ? r.etiquettes.filter((x) => x !== e) : [...r.etiquettes, e])}>{e}</button>;
          })}
        </div>
      </div>
      <div className="champ"><span className="lbl">Ingrédients</span>
        <div className="lignes-ing">
          {r.ingredients.map((i, k) => (
            <div key={k} className="ligne-ing">
              <input className="in qte" inputMode="decimal" placeholder="Qté" aria-label="Quantité" value={i.qte} onChange={(e) => majIng(k, 'qte', e.target.value)} />
              <select className="in unite" aria-label="Unité" value={i.unite} onChange={(e) => majIng(k, 'unite', e.target.value)}>
                {UNITES.map((u) => <option key={u} value={u}>{u || 'pièce'}</option>)}
              </select>
              <input className="in nom" placeholder={k === r.ingredients.length - 1 ? 'Ajouter un ingrédient' : 'Ingrédient'} aria-label="Ingrédient" value={i.nom}
                onChange={(e) => majIng(k, 'nom', e.target.value)} onBlur={() => i.nom.trim() && !i.rayon && majIng(k, 'rayon', devinerRayon(i.nom))} />
              {i.nom.trim() ? (
                <select className="in rayon" aria-label="Rayon" title="Rayon du magasin" value={i.rayon || devinerRayon(i.nom)} onChange={(e) => majIng(k, 'rayon', e.target.value)}>
                  {RAYONS.map(([rk, l, em]) => <option key={rk} value={rk}>{em} {l}</option>)}
                </select>
              ) : <span className="rayon" />}
              {k < r.ingredients.length - 1
                ? <button type="button" className="rond discret" aria-label={`Retirer ${i.nom}`} onClick={() => setR((x) => ({ ...x, ingredients: x.ingredients.filter((_, n) => n !== k) }))}><Icone d={IC.poubelle} taille={18} /></button>
                : <span className="rond-vide" />}
            </div>
          ))}
        </div>
      </div>
      <label className="champ"><span className="lbl">Préparation (une étape par ligne)</span>
        <textarea className="in zone" rows={6} value={r.etapes} onChange={(e) => maj('etapes', e.target.value)} /></label>
    </Feuille>
  );
}
