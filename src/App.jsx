import { useEffect, useRef, useState } from 'react';
import { useCuisine, DEMO } from './useCuisine.js';
import { lundiDe } from './lib/courses.js';
import { appliquerTheme, choisirTheme, lireTheme, themeChoisi, THEME_DE } from './theme.js';
import { IC, Icone, vibrer } from './ui.jsx';
import Semaine from './Semaine.jsx';
import Courses from './Courses.jsx';
import Recettes from './Recettes.jsx';

const ONGLETS = [
  ['semaine', 'Semaine', IC.semaine],
  ['courses', 'Courses', IC.courses],
  ['recettes', 'Recettes', IC.recettes],
];
export const PERSONNES = { flo: 'Flo', laura: 'Laura' };
const THEMES = [['auto', 'Automatique'], ['clair', 'Clair'], ['sombre', 'Sombre'], ['neon', 'Néon tropical'], ['radio', 'Radiothérapie'], ['dentiste', 'Cabinet dentaire']];

export default function App({ user, onLogout }) {
  const { donnees, etat, erreur, ecrire } = useCuisine(user);
  const [onglet, setOnglet] = useState(() => sessionStorage.getItem('courses-onglet') || 'semaine');
  const [semaine, setSemaine] = useState(() => lundiDe());
  const [menuOuvert, setMenuOuvert] = useState(false);
  const [toast, setToast] = useState(null);
  const [theme, setTheme] = useState(lireTheme());
  const uid = user?.uid || 'demo';
  const qui = donnees?.profils?.[uid] || (DEMO ? 'flo' : '');

  useEffect(() => { sessionStorage.setItem('courses-onglet', onglet); window.scrollTo(0, 0); }, [onglet]);
  // Le thème suit le compte : choisi sur un appareil, retrouvé sur l'autre.
  const themeCompte = donnees?.themes?.[uid];
  useEffect(() => {
    if (themeCompte && themeCompte !== lireTheme()) { choisirTheme(themeCompte); setTheme(themeCompte); }
    else if (!themeCompte && qui && !themeChoisi()) { choisirTheme(THEME_DE[qui]); setTheme(THEME_DE[qui]); }
  }, [themeCompte, qui]);
  useEffect(() => { appliquerTheme(theme); }, [theme]);
  // Appli rouverte après un changement de semaine : « Cette semaine » suit le calendrier.
  useEffect(() => {
    let connue = lundiDe();
    const suivre = () => {
      const avant = connue;
      connue = lundiDe();
      if (connue !== avant) setSemaine((s) => (s === avant ? connue : s));
    };
    document.addEventListener('visibilitychange', suivre);
    return () => document.removeEventListener('visibilitychange', suivre);
  }, []);
  useEffect(() => {
    if (!menuOuvert) return undefined;
    const t = (e) => e.key === 'Escape' && setMenuOuvert(false);
    document.addEventListener('keydown', t);
    return () => document.removeEventListener('keydown', t);
  }, [menuOuvert]);
  const minuteur = useRef();
  const montrer = (texte, action) => {
    clearTimeout(minuteur.current);
    setToast({ texte, action });
    minuteur.current = setTimeout(() => setToast(null), 5000);
  };

  if (donnees === undefined) return <div className="chargement" role="status">Chargement…</div>;

  const ouvrir = (k) => { setOnglet(k); setMenuOuvert(false); };
  const statut = erreur ? 'Problème de connexion' : etat.enAttente ? 'Enregistrement…' : etat.enLigne ? 'À jour sur vos deux téléphones' : 'Hors ligne : les changements partiront au retour du réseau';
  const pastille = erreur ? 'erreur' : etat.enAttente || !etat.enLigne ? 'enregistrement' : '';
  const ctx = { d: donnees, ecrire, qui, semaine, setSemaine, ouvrir, montrer };
  const titre = ONGLETS.find((o) => o[0] === onglet)[1];

  return (
    <div className="appli">
      <div className="page">
        <header className="entete">
          <div className="pile serre">
            <div className="surtitre">
              Repas et courses
              <span className={'pastille ' + pastille} title={statut} aria-label={statut} role="status" />
            </div>
            <h1>{titre}</h1>
          </div>
          <button className="menu-haut" aria-label="Réglages" aria-expanded={menuOuvert} onClick={() => setMenuOuvert(true)}>
            <Icone d={IC.menu} taille={22} />
          </button>
          <nav className="segments" aria-label="Sections">
            {ONGLETS.map(([k, label]) => (
              <button key={k} className={onglet === k ? 'actif' : ''} aria-current={onglet === k ? 'page' : undefined} onClick={() => ouvrir(k)}>{label}</button>
            ))}
            <button aria-label="Réglages" aria-expanded={menuOuvert} onClick={() => setMenuOuvert(true)}><Icone d={IC.menu} taille={18} /></button>
          </nav>
        </header>

        {DEMO && <p className="bandeau rappel" role="status">Aperçu : les données restent dans ce navigateur et ne sont pas partagées.</p>}
        {erreur && <p className="bandeau erreur" role="alert">{erreur}</p>}
        {!DEMO && !qui && (
          <div className="bandeau rappel" role="status">
            <span>Qui utilise ce compte ? Ça sert à savoir qui a ajouté quoi.</span>
            <span className="rappel-actions">
              {Object.entries(PERSONNES).map(([k, v]) => (
                <button key={k} className="btn-noir" onClick={() => ecrire({ [`profils.${uid}`]: k })}>Je suis {v}</button>
              ))}
            </span>
          </div>
        )}

        <main>
          {onglet === 'semaine' && <Semaine {...ctx} />}
          {onglet === 'courses' && <Courses {...ctx} />}
          {onglet === 'recettes' && <Recettes {...ctx} />}
        </main>
      </div>

      <nav className="barre-bas" aria-label="Sections principales">
        {ONGLETS.map(([k, label, ic]) => (
          <button key={k} className={'onglet-bas' + (k === 'courses' ? ' centre' : '') + (onglet === k ? ' actif' : '')} aria-current={onglet === k ? 'page' : undefined} onClick={() => { vibrer(); ouvrir(k); }}>
            <Icone d={ic} /><span className="nav-texte">{label}</span>
          </button>
        ))}
      </nav>

      {menuOuvert && (
        <div className="feuille-fond" onClick={() => setMenuOuvert(false)}>
          <div className="feuille" role="dialog" aria-label="Réglages" onClick={(e) => e.stopPropagation()}>
            <div className="reglages-tete">
              <h2>Réglages</h2>
              <button className="rond" aria-label="Fermer" onClick={() => setMenuOuvert(false)}><Icone d={IC.fermer} taille={20} /></button>
            </div>
            <div className="pile reglages-compte">
              <span className="lbl">Thème</span>
              <select className="in" aria-label="Thème" value={theme} onChange={(e) => { setTheme(e.target.value); choisirTheme(e.target.value); ecrire({ [`themes.${uid}`]: e.target.value }); }}>
                {THEMES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </select>
              <span className="lbl">Ce compte est celui de</span>
              <div className="segment">
                {Object.entries(PERSONNES).map(([k, v]) => (
                  <button key={k} aria-pressed={qui === k} onClick={() => ecrire({ [`profils.${uid}`]: k })}>{v}</button>
                ))}
              </div>
              <span className="lbl">Parts par repas, par défaut</span>
              <select className="in" aria-label="Parts par repas, par défaut" value={donnees.reglages.parts || 2} onChange={(e) => ecrire({ 'reglages.parts': Number(e.target.value) })}>
                {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n} part{n > 1 ? 's' : ''}</option>)}
              </select>
              <span className="petit muet compte-mail">{DEMO ? 'Mode aperçu' : `Connecté : ${user?.email}`}</span>
              {!DEMO && <button className="btn-blanc" onClick={onLogout}>Se déconnecter</button>}
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast" role="status">
          <span>{toast.texte}</span>
          {toast.action && <button onClick={() => { toast.action(); setToast(null); }}>Annuler</button>}
        </div>
      )}
    </div>
  );
}
