import { useEffect, useMemo, useState } from 'react';
import { RAYONS, listeDuMenu, parRayon, devinerRayon, cleIngredient, lireArticle, titreSemaine, decalerSemaine, lundiDe } from './lib/courses.js';
import { SUPPR, nouvelId } from './useCuisine.js';
import { PERSONNES } from './App.jsx';
import { IC, Icone, Feuille, vibrer } from './ui.jsx';

/** Garde l'écran allumé tant que la liste est ouverte (pratique en magasin). */
function useEcranAllume() {
  useEffect(() => {
    let verrou = null;
    const prendre = async () => {
      try { if (document.visibilityState === 'visible' && 'wakeLock' in navigator) verrou = await navigator.wakeLock.request('screen'); } catch { /* refusé : tant pis */ }
    };
    prendre();
    document.addEventListener('visibilitychange', prendre);
    return () => { document.removeEventListener('visibilitychange', prendre); verrou?.release?.().catch(() => {}); };
  }, []);
}

export default function Courses({ d, ecrire, qui, semaine, setSemaine, ouvrir, montrer }) {
  useEcranAllume();
  const [texte, setTexte] = useState('');
  const [edition, setEdition] = useState(null); // id d'un article ajouté à la main
  const [habitues, setHabitues] = useState(false);
  const partsDefaut = d.reglages.parts || 2;
  const ici = lundiDe();
  const coches = d.coches[semaine] || {};
  const placard = d.placard[semaine] || {};

  const duMenu = useMemo(() => listeDuMenu(d.semaines[semaine], d.recettes, partsDefaut), [d.semaines, d.recettes, semaine, partsDefaut]);
  const articles = [
    ...duMenu.filter((l) => !placard[l.cle]).map((l) => ({ ...l, id: 'm:' + l.cle, menu: true, coche: Boolean(coches[l.cle]) })),
    ...Object.entries(d.liste).map(([id, a]) => ({ ...a, id, coche: Boolean(a.coche) })),
  ];
  const auPlacard = duMenu.filter((l) => placard[l.cle]);
  const faits = articles.filter((a) => a.coche).length;
  const groupes = parRayon(articles).map((g) => ({ ...g, articles: [...g.articles].sort((a, b) => a.coche - b.coche || (a.ordre || 0) - (b.ordre || 0)) }));

  const cocher = (a) => {
    vibrer();
    if (a.menu) ecrire({ [`coches.${semaine}.${a.cle}`]: a.coche ? SUPPR : true });
    else ecrire({ [`liste.${a.id}.coche`]: !a.coche });
  };
  const ajouter = (nom, rayon) => {
    if (!nom.trim()) return;
    const { nom: propre, qte } = lireArticle(nom);
    const deja = Object.entries(d.liste).find(([, a]) => cleIngredient(a.nom) === cleIngredient(propre));
    if (deja) {
      const [id, a] = deja;
      const changeQte = qte && qte !== a.qte;
      if (a.coche || changeQte) ecrire({ ...(a.coche ? { [`liste.${id}.coche`]: false } : {}), ...(changeQte ? { [`liste.${id}.qte`]: qte } : {}) });
      if (changeQte) montrer(`${a.nom} : quantité notée, ${qte}.`, () => ecrire({ [`liste.${id}`]: a }));
      else montrer(a.coche ? `${a.nom} est de nouveau à acheter.` : `${a.nom} est déjà dans la liste.`);
      return;
    }
    ecrire({ [`liste.${nouvelId()}`]: { nom: propre, qte, rayon: rayon || devinerRayon(propre), coche: false, par: qui || '', ordre: Date.now() } });
  };
  const retirerCoches = () => {
    const manuels = Object.entries(d.liste).filter(([, a]) => a.coche);
    if (!manuels.length) return;
    ecrire(Object.fromEntries(manuels.map(([id]) => [`liste.${id}`, SUPPR])));
    montrer(`${manuels.length} article${manuels.length > 1 ? 's' : ''} retiré${manuels.length > 1 ? 's' : ''}.`, () => ecrire(Object.fromEntries(manuels.map(([id, a]) => [`liste.${id}`, a]))));
  };
  const suggestions = texte.trim().length >= 2
    ? Object.entries(d.habitues).filter(([, h]) => cleIngredient(h.nom).includes(cleIngredient(texte))).slice(0, 4)
    : [];
  const dansListe = new Set(Object.values(d.liste).map((a) => cleIngredient(a.nom)));
  const habituesLibres = Object.entries(d.habitues).filter(([, h]) => !dansListe.has(cleIngredient(h.nom)))
    .sort(([, a], [, b]) => a.nom.localeCompare(b.nom, 'fr'));
  const art = edition && d.liste[edition];

  return (
    <div className="pile large">
      <div className="carte nav-semaine petite">
        <button className="rond" aria-label="Semaine précédente" onClick={() => setSemaine(decalerSemaine(semaine, -1))}><Icone d={IC.gauche} /></button>
        <div className="nav-semaine-titre">
          <span className="petit muet">Ingrédients du menu de</span>
          <b>{titreSemaine(semaine)}</b>
        </div>
        <button className="rond" aria-label="Semaine suivante" onClick={() => setSemaine(decalerSemaine(semaine, 1))}><Icone d={IC.droite} /></button>
      </div>

      <form className="carte ajout-article" onSubmit={(e) => { e.preventDefault(); ajouter(texte); setTexte(''); }}>
        <label className="recherche">
          <Icone d={IC.plus} taille={18} />
          <input className="in" placeholder="Ex. 2 kg de pommes" value={texte} onChange={(e) => setTexte(e.target.value)} aria-label="Ajouter un article" enterKeyHint="done" />
        </label>
        <button className="btn-noir" type="submit" disabled={!texte.trim()}>Ajouter</button>
        {suggestions.length > 0 && (
          <div className="puces">
            {suggestions.map(([id, h]) => <button type="button" key={id} className="puce" onClick={() => { ajouter(h.nom, h.rayon); setTexte(''); }}>+ {h.nom}</button>)}
          </div>
        )}
      </form>

      {(habituesLibres.length > 0 || Object.keys(d.habitues).length === 0) && (
        <div className="habitues">
          <span className="lbl">Habitués</span>
          <div className="puces defile">
            {habituesLibres.map(([id, h]) => <button key={id} className="puce" onClick={() => { vibrer(); ajouter(h.nom, h.rayon); }}>+ {h.nom}</button>)}
            <button className="puce pointillee" onClick={() => setHabitues(true)}>{Object.keys(d.habitues).length ? 'Gérer' : '+ Créer vos habitués (litière, PQ…)'}</button>
          </div>
        </div>
      )}

      {articles.length > 0 ? (
        <>
          <div className={'carte progression' + (faits === articles.length ? ' finie' : '')}>
            <div className="titre-ligne">
              <b>{faits === articles.length ? 'Tout est dans le caddie 🎉' : `${faits} sur ${articles.length} dans le caddie`}</b>
              {Object.values(d.liste).some((a) => a.coche) && <button className="lien" onClick={retirerCoches}>Retirer les cochés</button>}
            </div>
            <span className="barre-prog" aria-hidden="true"><span style={{ width: (articles.length ? (faits / articles.length) * 100 : 0) + '%' }} /></span>
          </div>
          {groupes.map((g) => (
            <section key={g.k} className={`carte rayon r-${g.k}` + (g.articles.every((a) => a.coche) ? ' fini' : '')} aria-label={g.label}>
              <h2 className="rayon-titre"><span className="medaillon" aria-hidden="true">{g.emoji}</span> {g.label} <span className="rayon-reste">{g.articles.filter((a) => !a.coche).length || <Icone d={IC.check} taille={16} />}</span></h2>
              <ul className="articles">
                {g.articles.map((a) => (
                  <li key={a.id} className={'article' + (a.coche ? ' coche' : '')}>
                    <button className="case-cocher" role="checkbox" aria-checked={a.coche} aria-label={a.nom} onClick={() => cocher(a)}>
                      <span className="rond-coche">{a.coche && <Icone d={IC.check} taille={16} />}</span>
                    </button>
                    <button className="article-txt" onClick={() => (a.menu ? cocher(a) : setEdition(a.id))}>
                      <span className="article-nom">{a.nom}{a.qte || a.quantite ? <>{' '}<span className="article-qte">{a.quantite || a.qte}</span></> : null}</span>
                      <span className="article-sous">{a.menu ? a.plats.join(', ') : a.par ? `Ajouté par ${PERSONNES[a.par] || a.par}` : 'Ajouté à la main'}</span>
                    </button>
                    {a.menu && !a.coche && (
                      <button className="puce petite-puce" title="Déjà au placard : ne pas l'acheter" aria-label={`${a.nom} : on en a déjà`} onClick={() => { vibrer(); ecrire({ [`placard.${semaine}.${a.cle}`]: true }); }}>
                        J'en ai
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </>
      ) : (
        <div className="carte vide">
          <span className="grand-emoji" aria-hidden="true">🧺</span>
          <b>La liste est vide</b>
          <p className="muet">Elle se remplit toute seule avec les ingrédients des recettes du menu. Vous pouvez aussi ajouter des articles ci-dessus.</p>
          <button className="btn-noir" onClick={() => ouvrir('semaine')}>Planifier le menu</button>
          {semaine === ici && Object.keys(d.semaines[decalerSemaine(ici, 1)] || {}).length > 0 && (
            <button className="lien" onClick={() => setSemaine(decalerSemaine(ici, 1))}>Voir les courses de la semaine prochaine</button>
          )}
        </div>
      )}

      {auPlacard.length > 0 && (
        <details className="carte placard">
          <summary><b>Déjà au placard</b> <span className="muet">({auPlacard.length})</span></summary>
          <ul className="articles">
            {auPlacard.map((l) => (
              <li key={l.cle} className="article">
                <span className="article-txt"><span className="article-nom">{l.nom} <span className="article-qte">{l.quantite}</span></span></span>
                <button className="lien" onClick={() => ecrire({ [`placard.${semaine}.${l.cle}`]: SUPPR })}>Remettre</button>
              </li>
            ))}
          </ul>
        </details>
      )}

      {art && (
        <Feuille titre="Article" onFermer={() => setEdition(null)}
          pied={<>
            <button className="lien rouge" onClick={() => { const a = art; ecrire({ [`liste.${edition}`]: SUPPR }); setEdition(null); montrer(`${a.nom} retiré.`, () => ecrire({ [`liste.${edition}`]: a })); }}>Retirer de la liste</button>
            <button className="btn-noir" onClick={() => setEdition(null)}>OK</button>
          </>}>
          <label className="champ"><span className="lbl">Nom</span>
            <input data-focus="ordi" className="in" value={art.nom} onChange={(e) => ecrire({ [`liste.${edition}.nom`]: e.target.value })} /></label>
          <label className="champ"><span className="lbl">Quantité</span>
            <input className="in" value={art.qte || ''} placeholder="ex. 2, 500 g, 1 paquet" onChange={(e) => ecrire({ [`liste.${edition}.qte`]: e.target.value })} /></label>
          <label className="champ"><span className="lbl">Rayon</span>
            <select className="in" value={art.rayon} onChange={(e) => ecrire({ [`liste.${edition}.rayon`]: e.target.value })}>
              {RAYONS.map(([k, l, em]) => <option key={k} value={k}>{em} {l}</option>)}
            </select></label>
          {(() => {
            const h = Object.entries(d.habitues).find(([, x]) => cleIngredient(x.nom) === cleIngredient(art.nom));
            return (
              <label className="case">
                <input type="checkbox" checked={Boolean(h)} onChange={() => ecrire(h ? { [`habitues.${h[0]}`]: SUPPR } : { [`habitues.${nouvelId()}`]: { nom: art.nom, rayon: art.rayon } })} />
                Article habituel (proposé en un appui)
              </label>
            );
          })()}
        </Feuille>
      )}

      {habitues && <GererHabitues d={d} ecrire={ecrire} onFermer={() => setHabitues(false)} />}
    </div>
  );
}

function GererHabitues({ d, ecrire, onFermer }) {
  const [nom, setNom] = useState('');
  const liste = Object.entries(d.habitues).sort(([, a], [, b]) => a.nom.localeCompare(b.nom, 'fr'));
  const ajouter = () => {
    const n = nom.trim();
    if (!n) return;
    const propre = n.charAt(0).toUpperCase() + n.slice(1);
    ecrire({ [`habitues.${nouvelId()}`]: { nom: propre, rayon: devinerRayon(propre) } });
    setNom('');
  };
  return (
    <Feuille titre="Articles habituels" onFermer={onFermer} pied={<button className="btn-noir" onClick={onFermer}>Terminé</button>}>
      <p className="muet petit">Ce que vous rachetez souvent. Ils s'ajoutent à la liste en un appui.</p>
      <form className="ligne-ajout" onSubmit={(e) => { e.preventDefault(); ajouter(); }}>
        <input data-focus className="in" placeholder="ex. Litière, Croquettes, Papier toilette" value={nom} onChange={(e) => setNom(e.target.value)} />
        <button className="btn-noir" type="submit" disabled={!nom.trim()}>Ajouter</button>
      </form>
      <ul className="articles">
        {liste.map(([id, h]) => (
          <li key={id} className="article">
            <span className="article-txt"><span className="article-nom">{h.nom}</span><span className="article-sous">{RAYONS.find((r) => r[0] === h.rayon)?.[1] || 'Autre'}</span></span>
            <button className="rond discret" aria-label={`Retirer ${h.nom}`} onClick={() => ecrire({ [`habitues.${id}`]: SUPPR })}><Icone d={IC.poubelle} taille={18} /></button>
          </li>
        ))}
      </ul>
    </Feuille>
  );
}
