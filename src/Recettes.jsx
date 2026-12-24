import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ETIQUETTES, UNITES, RAYONS, JOURS, MOMENTS, cleCase, devinerRayon, derniersRepas, depuisQuand,
  aRessortir, cleIngredient, nombre, titreSemaine, duree, SPECIAUX,
} from './lib/courses.js';
import { SUPPR, nouvelId } from './useCuisine.js';
import { IC, Icone, Feuille, Compteur, vibrer } from './ui.jsx';
import { CATALOGUE, chercherCatalogue, versCarnet } from './lib/catalogue.js';
import { recettesDeSaison, produitsDuMois } from './lib/saison.js';

const EMOJIS = ['🍝', '🍛', '🥘', '🍲', '🥗', '🥧', '🍕', '🍔', '🌮', '🍗', '🥩', '🐟', '🍣', '🍜', '🥣', '🍳', '🥞', '🧀', '🥦', '🍰'];

/** Copie une recette du catalogue dans le carnet (une seule fois) et renvoie son identifiant. */
export function ajouterDuCatalogue(d, ecrire, cat) {
  const deja = Object.entries(d.recettes).find(([, r]) => r.source === cat.cat);
  if (deja) return deja[0];
  const id = nouvelId();
  ecrire({ [`recettes.${id}`]: versCarnet(cat) });
  return id;
}

export default function Recettes({ d, ecrire, semaine, montrer }) {
  const ids = Object.keys(d.recettes);
  const [mode, setMode] = useState(ids.length ? 'nos' : 'catalogue');
  const [q, setQ] = useState('');
  const [filtre, setFiltre] = useState('');
  const [vue, setVue] = useState(null); // { id } pour le carnet, { cat } pour le catalogue
  const [edition, setEdition] = useState(null); // id ou 'nouvelle'
  const [toutSaison, setToutSaison] = useState(false);
  const auj = new Date();
  const derniers = useMemo(() => derniersRepas(d.semaines, auj), [d.semaines]); // eslint-disable-line
  const dansCarnet = useMemo(() => Object.fromEntries(Object.entries(d.recettes).filter(([, r]) => r.source).map(([id, r]) => [r.source, id])), [d.recettes]);
  const liste = Object.entries(d.recettes)
    .filter(([, r]) => !q || cleIngredient(r.nom).includes(cleIngredient(q)) || (r.ingredients || []).some((i) => cleIngredient(i.nom).includes(cleIngredient(q))))
    .filter(([, r]) => !filtre || (r.etiquettes || []).includes(filtre))
    .sort(([, a], [, b]) => a.nom.localeCompare(b.nom, 'fr'));
  const listeCat = chercherCatalogue(q).filter((r) => !filtre || r.etiquettes.includes(filtre));
  const ressortir = aRessortir(d.recettes, derniers, auj).slice(0, 6);
  const mois = auj.getMonth();
  const nomMois = auj.toLocaleDateString('fr-FR', { month: 'long' });
  const saison = useMemo(() => recettesDeSaison(CATALOGUE, mois, 10), [mois]);
  const produits = useMemo(() => produitsDuMois(mois), [mois]);
  const etiquettes = mode === 'nos'
    ? ETIQUETTES.filter((e) => Object.values(d.recettes).some((r) => (r.etiquettes || []).includes(e)))
    : ETIQUETTES;
  const changerMode = (m) => { setMode(m); setFiltre(''); };

  const fiche = vue && (vue.id ? (d.recettes[vue.id] && { r: d.recettes[vue.id], id: vue.id }) : { r: vue.cat, id: dansCarnet[vue.cat.cat] || null, cat: vue.cat });

  return (
    <div className="pile large">
      <div className="segment segment-large" role="tablist">
        <button role="tab" aria-pressed={mode === 'nos'} onClick={() => changerMode('nos')}>Nos recettes ({ids.length})</button>
        <button role="tab" aria-pressed={mode === 'catalogue'} onClick={() => changerMode('catalogue')}>Catalogue ({CATALOGUE.length})</button>
      </div>
      <div className="barre-recettes">
        <label className="recherche">
          <Icone d={IC.chercher} taille={18} />
          <input className="in" placeholder="Chercher un plat ou un ingrédient" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Chercher une recette" />
        </label>
        {mode === 'nos' && <button className="btn-noir" onClick={() => setEdition('nouvelle')}><Icone d={IC.plus} taille={18} /> Nouvelle recette</button>}
      </div>
      <div className="puces defile">
        <button className={'puce' + (!filtre ? ' active' : '')} onClick={() => setFiltre('')}>Toutes</button>
        {etiquettes.map((e) => (
          <button key={e} className={'puce' + (filtre === e ? ' active' : '')} onClick={() => setFiltre(filtre === e ? '' : e)}>{e}</button>
        ))}
      </div>

      {mode === 'nos' && !ids.length && (
        <div className="carte vide">
          <span className="grand-emoji" aria-hidden="true">📖</span>
          <b>Votre carnet de recettes est vide</b>
          <p className="muet">Piochez dans le catalogue ou ajoutez vos propres plats : la liste de courses se fera toute seule à partir du menu.</p>
          <button className="btn-noir" onClick={() => changerMode('catalogue')}>Parcourir le catalogue</button>
          <button className="lien" onClick={() => setEdition('nouvelle')}>Écrire ma propre recette</button>
        </div>
      )}

      {mode === 'nos' && !q && !filtre && ressortir.length > 0 && Object.keys(derniers).length > 0 && (
        <section className="pile">
          <h2>À ressortir</h2>
          <div className="ressortir defile">
            {ressortir.map((id) => {
              const r = d.recettes[id];
              return (
                <button key={id} className="carte mini-recette" onClick={() => setVue({ id })}>
                  <span className="emoji-grand">{r.emoji || '🍽️'}</span>
                  <b>{r.nom}</b>
                  <span className="petit muet">{depuisQuand(derniers[id], auj)}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {mode === 'nos' && ids.length > 0 && (
        <div className="grille-recettes">
          {liste.map(([id, r]) => (
            <CarteRecette key={id} r={r} sous={depuisQuand(derniers[id], auj)} onClick={() => { vibrer(); setVue({ id }); }} />
          ))}
          {!liste.length && <p className="muet">Aucune recette ne correspond. <button className="lien" onClick={() => changerMode('catalogue')}>Chercher dans le catalogue</button></p>}
        </div>
      )}

      {mode === 'catalogue' && !q && !filtre && saison.length > 0 && (
        <section className="pile saison">
          <div className="pile serre">
            <h2>De saison en {nomMois}</h2>
            <button className={'petit muet produits' + (toutSaison ? ' tout' : '')} aria-expanded={toutSaison} onClick={() => setToutSaison(!toutSaison)}>Fruits et légumes du moment : {produits.join(', ')}.</button>
          </div>
          <div className="ressortir defile">
            {saison.map(({ r, deSaison }) => (
              <button key={r.cat} className="carte mini-recette" onClick={() => { vibrer(); setVue({ cat: r }); }}>
                <span className="emoji-grand">{r.emoji || '🍽️'}</span>
                <b>{r.nom}</b>
                <span className="petit muet">{deSaison.slice(0, 2).join(', ')}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {mode === 'catalogue' && (
        <>
          <p className="petit muet">Des plats du quotidien rédigés pour l'appli. Ouvrez-en un pour l'ajouter à vos recettes ou le mettre directement au menu : les quantités suivent le nombre de parts.</p>
          <div className="grille-recettes">
            {listeCat.map((r) => (
              <CarteRecette key={r.cat} r={r} marque={dansCarnet[r.cat] ? '✓ Dans nos recettes' : ''} onClick={() => { vibrer(); setVue({ cat: r }); }} />
            ))}
            {!listeCat.length && <p className="muet">Aucune recette ne correspond.</p>}
          </div>
        </>
      )}

      {fiche && (
        <FicheRecette d={d} r={fiche.r} id={fiche.id} cat={fiche.cat} semaine={semaine} ecrire={ecrire} derniers={derniers} montrer={montrer}
          onAjouter={() => { const id = ajouterDuCatalogue(d, ecrire, fiche.cat); montrer(`« ${fiche.r.nom} » est dans vos recettes.`); return id; }}
          onModifier={() => { setEdition(fiche.id); setVue(null); }}
          onSupprimer={() => {
            const { r, id } = fiche;
            ecrire({ [`recettes.${id}`]: SUPPR });
            setVue(null);
            montrer(`Recette « ${r.nom} » supprimée.`, () => ecrire({ [`recettes.${id}`]: r }));
          }}
          onFermer={() => setVue(null)} />
      )}
      {edition && <EditionRecette d={d} id={edition} ecrire={ecrire} onFermer={(id) => { setEdition(null); if (id) { setMode('nos'); setVue({ id }); } }} />}
    </div>
  );
}

function CarteRecette({ r, sous, marque, onClick }) {
  return (
    <button className="carte carte-recette" onClick={onClick}>
      <span className="medaillon grand-medaillon" aria-hidden="true">{r.emoji || '🍽️'}</span>
      <span className="pile serre">
        <b className="recette-nom">{r.nom}</b>
        <span className="petit muet">
          {[duree(r.temps), `${(r.ingredients || []).length} ingrédient${(r.ingredients || []).length > 1 ? 's' : ''}`].filter(Boolean).join(' · ')}
        </span>
        {sous && <span className="petit muet">{sous}</span>}
        {marque && <span className="petit c-vert gras">{marque}</span>}
      </span>
      {(r.etiquettes || []).length > 0 && <span className="etiquettes">{r.etiquettes.map((e) => <span key={e} className="etiquette">{e}</span>)}</span>}
    </button>
  );
}

function FicheRecette({ d, r, id, cat, semaine, ecrire, derniers, onAjouter, onModifier, onSupprimer, onFermer, montrer }) {
  const base = nombre(r.parts) || d.reglages.parts || 2;
  const [parts, setParts] = useState(d.reglages.parts || 2);
  const [planifier, setPlanifier] = useState(false);
  const menu = d.semaines[semaine] || {};
  // Le choix du repas s'ouvre en haut de la fiche : on y remonte si on lisait la préparation.
  const zonePlan = useRef(null);
  useEffect(() => { if (planifier) zonePlan.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, [planifier]);
  const dejaPris = (x) => (x.type === 'recette' ? [d.recettes[x.recette]?.emoji || '🍽️', d.recettes[x.recette]?.nom || 'une recette supprimée']
    : x.type === 'texte' ? ['📝', x.texte] : [SPECIAUX[x.type]?.emoji, SPECIAUX[x.type]?.label]);
  const qte = (i) => {
    const n = nombre(i.qte);
    if (n == null) return i.qte;
    const x = (n * parts) / base;
    return String(x >= 10 ? Math.round(x) : Math.round(x * 4) / 4).replace('.', ',');
  };
  const etapes = String(r.etapes || '').split('\n').map((e) => e.trim()).filter(Boolean);

  return (
    <Feuille titre={r.nom} onFermer={onFermer} large
      pied={cat ? <>
        {id ? <span className="petit c-vert gras pousse-gauche">✓ Dans nos recettes</span> : <button className="btn-blanc" onClick={onAjouter}><Icone d={IC.plus} taille={18} /> Ajouter à nos recettes</button>}
        <button className="btn-noir" onClick={() => setPlanifier(!planifier)}><Icone d={IC.semaine} taille={18} /> Mettre au menu</button>
      </> : <>
        <button className="lien rouge" onClick={onSupprimer}>Supprimer</button>
        <button className="btn-blanc" onClick={onModifier}><Icone d={IC.crayon} taille={18} /> Modifier</button>
        <button className="btn-noir" onClick={() => setPlanifier(!planifier)}><Icone d={IC.semaine} taille={18} /> Mettre au menu</button>
      </>}>
      <div className="fiche-tete">
        <span className="medaillon medaillon-geant" aria-hidden="true">{r.emoji || '🍽️'}</span>
        <div className="pile serre">
          <span className="muet">{[duree(r.temps), id ? depuisQuand(derniers[id]) : 'Recette du catalogue'].filter(Boolean).join(' · ')}</span>
          {(r.etiquettes || []).length > 0 && <span className="etiquettes">{r.etiquettes.map((e) => <span key={e} className="etiquette">{e}</span>)}</span>}
        </div>
      </div>

      {planifier && (
        <div className="carte-interne" ref={zonePlan}>
          <b>{titreSemaine(semaine)} : choisissez le repas</b>
          <div className="mini-semaine">
            {JOURS.map((j, i) => (
              <div key={j} className="mini-jour">
                <span className="petit muet">{j.slice(0, 3)}</span>
                {MOMENTS.map(([m, l]) => {
                  const pris = menu[cleCase(i, m)];
                  return (
                    <button key={m} className={'mini-case' + (pris ? ' prise' : '')} title={pris ? `Remplace : ${dejaPris(pris)[1]}` : ''}
                      aria-label={`${j} ${l.toLowerCase()}${pris ? `, remplace ${dejaPris(pris)[1]}` : ''}`}
                      onClick={() => {
                        const rid = id || onAjouter();
                        ecrire({ [`semaines.${semaine}.${cleCase(i, m)}`]: { type: 'recette', recette: rid, ...(parts !== (d.reglages.parts || 2) ? { parts } : {}) } });
                        onFermer();
                        montrer(`${r.nom} : ${j.toLowerCase()} ${l.toLowerCase()}.`, () => ecrire({ [`semaines.${semaine}.${cleCase(i, m)}`]: pris || SUPPR }));
                      }}>{l}{pris && <span className="mini-emoji" aria-hidden="true">{dejaPris(pris)[0]}</span>}</button>
                  );
                })}
              </div>
            ))}
          </div>
          {Object.values(menu).some((x) => x?.type) && <span className="petit muet">Une case avec une icône a déjà un repas : il sera remplacé.</span>}
        </div>
      )}

      <div className="titre-ligne">
        <h3>Ingrédients</h3>
        <Compteur valeur={parts} onChange={setParts} label="Nombre de parts" />
      </div>
      <p className="petit muet">Pour {parts} part{parts > 1 ? 's' : ''}{base !== parts && ` (recette écrite pour ${base})`}.</p>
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
  const [modifiee, setModifiee] = useState(false);
  const [r, poserR] = useState(() => ({
    nom: '', emoji: '🍽️', parts: d.reglages.parts || 2, temps: '', etiquettes: [], etapes: '',
    ...(existante || {}),
    ingredients: [...(existante?.ingredients || []), ingVide()],
  }));
  const setR = (x) => { setModifiee(true); poserR(x); };
  const icones = existante?.emoji && !EMOJIS.includes(existante.emoji) ? [existante.emoji, ...EMOJIS] : EMOJIS;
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
    <Feuille titre={existante ? 'Modifier la recette' : 'Nouvelle recette'} onFermer={() => onFermer()} large garder={modifiee}
      pied={<>
        <button className="btn-blanc" onClick={() => onFermer()}>Annuler</button>
        <button className="btn-noir" disabled={!r.nom.trim()} onClick={enregistrer}>Enregistrer</button>
      </>}>
      <label className="champ"><span className="lbl">Nom du plat</span>
        <input data-focus={existante ? 'ordi' : ''} className="in" value={r.nom} placeholder="ex. Lasagnes de Laura" onChange={(e) => maj('nom', e.target.value)} /></label>
      <div className="champ"><span className="lbl">Icône</span>
        <div className="puces">
          {icones.map((e) => <button key={e} type="button" className={'puce emoji-puce' + (r.emoji === e ? ' active' : '')} aria-label={e} onClick={() => maj('emoji', e)}>{e}</button>)}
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
