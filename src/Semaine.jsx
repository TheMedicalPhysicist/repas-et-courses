import { useMemo, useState } from 'react';
import {
  JOURS, MOMENTS, SPECIAUX, cleCase, dateDuJour, decalerSemaine, titreSemaine, lundiDe,
  listeDuMenu, derniersRepas, depuisQuand, cleIngredient, duree,
} from './lib/courses.js';
import { SUPPR } from './useCuisine.js';
import { IC, Icone, Feuille, Compteur, vibrer, useTelephone } from './ui.jsx';
import { CATALOGUE, chercherCatalogue } from './lib/catalogue.js';
import { ajouterDuCatalogue } from './Recettes.jsx';

export default function Semaine({ d, ecrire, semaine, setSemaine, ouvrir, montrer }) {
  const [choix, setChoix] = useState(null); // { jour, moment }
  const [histo, setHisto] = useState(false);
  const [deplies, setDeplies] = useState({}); // jours passés rouverts (téléphone)
  const tel = useTelephone();
  const menu = d.semaines[semaine] || {};
  const partsDefaut = d.reglages.parts || 2;
  const auj = new Date();
  const ici = lundiDe(auj);
  const derniers = useMemo(() => derniersRepas(d.semaines, auj), [d.semaines]); // eslint-disable-line
  const nbPrevus = Object.values(menu).filter((r) => r?.type && r.type !== 'rien').length;
  const aAcheter = useMemo(() => {
    const coches = d.coches[semaine] || {};
    const placard = d.placard[semaine] || {};
    return listeDuMenu(menu, d.recettes, partsDefaut).filter((l) => !coches[l.cle] && !placard[l.cle]).length;
  }, [menu, d.recettes, d.coches, d.placard, semaine, partsDefaut]);

  const precedente = d.semaines[decalerSemaine(semaine, -1)] || {};
  const recopier = () => {
    const avant = menu;
    ecrire({ [`semaines.${semaine}`]: precedente });
    montrer('Menu de la semaine précédente recopié.', () => ecrire({ [`semaines.${semaine}`]: avant }));
  };
  const reprendre = (cle) => {
    const avant = menu;
    ecrire({ [`semaines.${semaine}`]: d.semaines[cle] });
    setHisto(false);
    montrer(`Menu « ${titreSemaine(cle, auj)} » repris.`, () => ecrire({ [`semaines.${semaine}`]: Object.keys(avant).length ? avant : SUPPR }));
  };
  const passees = Object.keys(d.semaines).filter((k) => k !== semaine && Object.values(d.semaines[k] || {}).some((r) => r?.type && r.type !== 'rien'));
  const vider = () => {
    const avant = menu;
    ecrire({ [`semaines.${semaine}`]: SUPPR });
    montrer('Semaine vidée.', () => ecrire({ [`semaines.${semaine}`]: avant }));
  };

  const debut = dateDuJour(semaine, 0);
  const fin = dateDuJour(semaine, 6);
  const court = (x, options) => x.toLocaleDateString('fr-FR', options);
  const plage = `${court(debut, debut.getMonth() === fin.getMonth() ? { day: 'numeric' } : { day: 'numeric', month: 'short' })} au ${court(fin, { day: 'numeric', month: 'short' })}`;
  const emojiDe = (r) => (!r?.type || r.type === 'rien' ? null : r.type === 'recette' ? d.recettes[r.recette]?.emoji || '🍽️' : r.type === 'texte' ? '📝' : SPECIAUX[r.type]?.emoji);

  return (
    <div className="pile large">
      <div className="carte nav-semaine">
        <button className="rond" aria-label="Semaine précédente" onClick={() => setSemaine(decalerSemaine(semaine, -1))}><Icone d={IC.gauche} /></button>
        <div className="nav-semaine-titre">
          <b>{titreSemaine(semaine, auj)}</b>
          <span className="petit muet">Du {plage} · {nbPrevus}/14 repas</span>
        </div>
        <button className="rond" aria-label="Semaine suivante" onClick={() => setSemaine(decalerSemaine(semaine, 1))}><Icone d={IC.droite} /></button>
      </div>

      <div className="actions-semaine">
        {semaine !== ici && <button className="btn-blanc" onClick={() => setSemaine(ici)}>Revenir à cette semaine</button>}
        {Object.keys(precedente).length > 0 && (
          <button className="btn-blanc" aria-label="Recopier la semaine d'avant" onClick={recopier}><Icone d={IC.copier} taille={18} /> {tel ? 'Recopier' : "Recopier la semaine d'avant"}</button>
        )}
        {passees.length > 0 && <button className="btn-blanc" onClick={() => setHisto(true)}><Icone d={IC.horloge} taille={18} /> Historique</button>}
        {nbPrevus > 0 && <button className="lien" aria-label="Vider la semaine" onClick={vider}>{tel ? 'Vider' : 'Vider la semaine'}</button>}
        <button className="btn-noir pousse" onClick={() => ouvrir('courses')}>
          <Icone d={IC.courses} taille={18} /> {aAcheter ? `${aAcheter} article${aAcheter > 1 ? 's' : ''} à acheter` : 'Voir la liste de courses'}
        </button>
      </div>

      <div className="jours">
        {JOURS.map((nom, j) => {
          const date = dateDuJour(semaine, j);
          const estAuj = date.toDateString() === auj.toDateString();
          const passe = date < new Date(auj.getFullYear(), auj.getMonth(), auj.getDate());
          // Sur téléphone, les jours passés de la semaine se replient : aujourd'hui remonte à l'écran.
          const cleJour = `${semaine}-${j}`;
          if (tel && passe && semaine === ici && !deplies[cleJour]) {
            const apercu = MOMENTS.map(([m]) => emojiDe(menu[cleCase(j, m)])).filter(Boolean);
            return (
              <button key={j} className="carte jour-replie" aria-expanded="false" aria-label={`${nom} ${date.getDate()} : voir les repas`} onClick={() => setDeplies({ ...deplies, [cleJour]: true })}>
                <span className="jour-nom">{nom}</span>
                <span className="jour-date">{date.getDate()}</span>
                <span className="jour-apercu">{apercu.length ? apercu.map((e, k) => <span key={k}>{e}</span>) : <span className="petit muet">Rien de prévu</span>}</span>
                <Icone d={IC.bas} taille={18} />
              </button>
            );
          }
          return (
            <section key={j} className={'carte jour' + (estAuj ? ' aujourdhui' : '') + (passe ? ' passe' : '')} aria-label={`${nom} ${date.getDate()}`}>
              <div className="jour-tete">
                <span className="jour-nom">{nom}</span>
                <span className="jour-date">{date.getDate()}</span>
                {estAuj && <span className="badge">Aujourd'hui</span>}
              </div>
              {MOMENTS.map(([m, label]) => (
                <CaseRepas key={m} label={label} repas={menu[cleCase(j, m)]} recettes={d.recettes} partsDefaut={partsDefaut}
                  onClick={() => { vibrer(); setChoix({ jour: j, moment: m }); }} />
              ))}
            </section>
          );
        })}
      </div>

      {histo && <Historique d={d} semaines={passees} cible={titreSemaine(semaine, auj).toLowerCase()} auj={auj} onReprendre={reprendre} onFermer={() => setHisto(false)} />}

      {choix && (
        <ChoixRepas
          titre={`${JOURS[choix.jour]} ${MOMENTS.find((x) => x[0] === choix.moment)[1].toLowerCase()}`}
          repas={menu[cleCase(choix.jour, choix.moment)]}
          d={d} ecrire={ecrire} derniers={derniers} partsDefaut={partsDefaut}
          onChoisir={(r) => {
            const champ = `semaines.${semaine}.${cleCase(choix.jour, choix.moment)}`;
            const avant = menu[cleCase(choix.jour, choix.moment)];
            ecrire({ [champ]: r ?? SUPPR });
            setChoix(null);
            if (!r && avant) montrer('Repas retiré du menu.', () => ecrire({ [champ]: avant }));
          }}
          onParts={(r) => ecrire({ [`semaines.${semaine}.${cleCase(choix.jour, choix.moment)}`]: r })}
          onFermer={() => setChoix(null)}
        />
      )}
    </div>
  );
}

function CaseRepas({ label, repas, recettes, partsDefaut, onClick }) {
  let contenu;
  if (!repas) contenu = <span className="case-vide"><Icone d={IC.plus} taille={16} /> Ajouter</span>;
  else if (repas.type === 'recette') {
    const r = recettes[repas.recette];
    contenu = r
      ? <span className="case-plat"><span className="emoji">{r.emoji || '🍽️'}</span><span className="case-nom">{r.nom}</span>{(repas.parts || partsDefaut) !== partsDefaut && <span className="petit muet">{repas.parts} parts</span>}</span>
      : <span className="case-plat muet">Recette supprimée</span>;
  } else if (repas.type === 'texte') contenu = <span className="case-plat"><span className="emoji">📝</span><span className="case-nom">{repas.texte}</span></span>;
  else contenu = <span className="case-plat special"><span className="emoji">{SPECIAUX[repas.type]?.emoji}</span><span className="case-nom">{SPECIAUX[repas.type]?.label}</span></span>;
  return (
    <button className={'case-repas' + (repas ? ' remplie' : '') + (repas?.type === 'rien' ? ' rien' : '')} onClick={onClick}>
      <span className="case-moment">{label}</span>
      {contenu}
    </button>
  );
}

function ChoixRepas({ titre, repas, d, ecrire, derniers, partsDefaut, onChoisir, onParts, onFermer }) {
  const [q, setQ] = useState('');
  const [parts, setParts] = useState(repas?.parts || partsDefaut);
  const liste = Object.entries(d.recettes)
    .filter(([, r]) => !q || cleIngredient(r.nom).includes(cleIngredient(q)) || (r.etiquettes || []).some((e) => cleIngredient(e).includes(cleIngredient(q))))
    .sort(([a], [b]) => (derniers[a]?.getTime() || 0) - (derniers[b]?.getTime() || 0));
  const choisir = (id) => onChoisir({ type: 'recette', recette: id, ...(parts !== partsDefaut ? { parts } : {}) });
  // Le catalogue complète la recherche (sans les plats déjà dans le carnet).
  const sources = new Set(Object.values(d.recettes).map((r) => r.source).filter(Boolean));
  const duCatalogue = q.trim().length >= 2 ? chercherCatalogue(q).filter((r) => !sources.has(r.cat)).slice(0, 8) : [];

  return (
    <Feuille titre={titre} onFermer={onFermer}
      pied={repas && <button className="lien rouge" onClick={() => onChoisir(null)}>Vider cette case</button>}>
      <div className="speciaux">
        {Object.entries(SPECIAUX).map(([k, s]) => (
          <button key={k} className={'puce' + (repas?.type === k ? ' active' : '')} onClick={() => onChoisir({ type: k })}>{s.emoji} {s.label}</button>
        ))}
      </div>
      <div className="ligne-parts">
        <span className="lbl"><Icone d={IC.parts} taille={18} /> Nombre de parts</span>
        <Compteur valeur={parts} onChange={(n) => { setParts(n); if (repas?.type === 'recette') onParts({ ...repas, parts: n }); }} label="Nombre de parts" />
      </div>
      <label className="recherche">
        <Icone d={IC.chercher} taille={18} />
        <input data-focus="ordi" className="in" aria-label="Chercher une recette, catalogue compris, ou taper un plat" placeholder="Chercher ou taper un plat" value={q} onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && q.trim()) { if (liste.length === 1) choisir(liste[0][0]); else onChoisir({ type: 'texte', texte: q.trim() }); } }} />
      </label>
      <div className="choix-liste">
        {liste.map(([id, r]) => (
          <button key={id} className={'choix-ligne' + (repas?.recette === id ? ' active' : '')} onClick={() => choisir(id)}>
            <span className="emoji">{r.emoji || '🍽️'}</span>
            <span className="pile serre">
              <b>{r.nom}</b>
              <span className="petit muet">{depuisQuand(derniers[id])}{r.temps ? ` · ${duree(r.temps)}` : ''}</span>
            </span>
          </button>
        ))}
        {!liste.length && !q && <p className="muet petit">Aucune recette dans votre carnet pour l'instant : tapez un plat ci-dessus pour chercher parmi les {CATALOGUE.length} recettes du catalogue.</p>}
      </div>
      {duCatalogue.length > 0 && (
        <div className="choix-liste">
          <span className="lbl">Dans le catalogue</span>
          {duCatalogue.map((r) => (
            <button key={r.cat} className="choix-ligne" onClick={() => choisir(ajouterDuCatalogue(d, ecrire, r))}>
              <span className="emoji">{r.emoji}</span>
              <span className="pile serre">
                <b>{r.nom}</b>
                <span className="petit muet">{duree(r.temps)} · s'ajoute aussi à vos recettes</span>
              </span>
            </button>
          ))}
        </div>
      )}
      {q.trim() && (
        <button className="choix-ligne" onClick={() => onChoisir({ type: 'texte', texte: q.trim() })}>
          <span className="emoji">📝</span>
          <span className="pile serre"><b>« {q.trim()} »</b><span className="petit muet">Sans recette, rien n'est ajouté aux courses</span></span>
        </button>
      )}
      {!q && liste.length > 0 && <p className="muet petit">Tapez un nom pour chercher aussi dans les {CATALOGUE.length} recettes du catalogue.</p>}
    </Feuille>
  );
}

/** Les menus des semaines passées (et à venir), pour reprendre une bonne semaine en un appui. */
function Historique({ d, semaines, cible, auj, onReprendre, onFermer }) {
  const [ouverte, setOuverte] = useState(null);
  const triees = [...semaines].sort((a, b) => b.localeCompare(a)).slice(0, 26);
  const plats = (menu) => {
    const vus = new Map();
    for (const [j] of JOURS.entries()) for (const [m] of MOMENTS) {
      const r = menu[cleCase(j, m)];
      if (!r?.type || r.type === 'rien') continue;
      let nom, emoji;
      if (r.type === 'recette') { const rec = d.recettes[r.recette]; if (!rec) continue; nom = rec.nom; emoji = rec.emoji || '🍽️'; }
      else if (r.type === 'texte') { nom = r.texte; emoji = '📝'; }
      else { nom = SPECIAUX[r.type]?.label; emoji = SPECIAUX[r.type]?.emoji; }
      if (nom && !vus.has(nom)) vus.set(nom, emoji);
    }
    return [...vus.entries()];
  };
  return (
    <Feuille titre="Historique des menus" onFermer={onFermer}>
      <p className="petit muet">Touchez une semaine pour voir son menu, puis reprenez-la telle quelle pour {cible}.</p>
      <div className="pile">
        {triees.map((cle) => {
          const menu = d.semaines[cle] || {};
          const liste = plats(menu);
          const nb = Object.values(menu).filter((r) => r?.type && r.type !== 'rien').length;
          const debut = dateDuJour(cle, 0).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
          const ouv = ouverte === cle;
          return (
            <div key={cle} className="carte histo-semaine">
              <button className="histo-tete" onClick={() => setOuverte(ouv ? null : cle)} aria-expanded={ouv}>
                <span className="pile serre">
                  <b>{titreSemaine(cle, auj)}</b>
                  <span className="petit muet">{titreSemaine(cle, auj).startsWith('Semaine du') ? '' : `Du ${debut} · `}{nb} repas</span>
                </span>
                <span className="histo-apercu">{liste.slice(0, 5).map(([n, e]) => <span key={n} title={n}>{e}</span>)}</span>
              </button>
              {ouv && (
                <div className="pile">
                  <ul className="histo-plats">{liste.map(([n, e]) => <li key={n}><span>{e}</span> {n}</li>)}</ul>
                  <button className="btn-noir" onClick={() => onReprendre(cle)}><Icone d={IC.copier} taille={18} /> Reprendre ce menu</button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Feuille>
  );
}
