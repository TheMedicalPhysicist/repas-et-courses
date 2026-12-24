import { useEffect, useRef, useState } from 'react';

// Icônes au trait (24 × 24).
export const IC = {
  semaine: 'M7 3v3M17 3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM8 13h3M8 16h6',
  courses: 'M3 4h2l2.4 11.2a1 1 0 0 0 1 .8h8.9a1 1 0 0 0 1-.8L20 8H6.2M9.5 20a1 1 0 1 0 0-.01M17 20a1 1 0 1 0 0-.01',
  recettes: 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4zM5 17a3 3 0 0 1 3-3h11M9 8h6',
  menu: 'M4 7h16M4 12h16M4 17h16',
  plus: 'M12 5v14M5 12h14',
  gauche: 'M15 5l-7 7 7 7',
  droite: 'M9 5l7 7-7 7',
  bas: 'M6 9l6 6 6-6',
  fermer: 'M6 6l12 12M18 6L6 18',
  check: 'M5 12.5l4.5 4.5L19 7',
  chercher: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4',
  horloge: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  parts: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14c2 .7 3 2.8 3 6',
  poubelle: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  crayon: 'M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4',
  copier: 'M8 8h11v12H8zM5 16V4h11',
  placard: 'M5 3h14v18H5zM12 3v18M9.5 11v2M14.5 11v2',
  etoile: 'M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z',
};

export function Icone({ d, taille = 22, className }) {
  return (
    <svg className={className} width={taille} height={taille} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

/** Petite vibration au toucher (Android seulement : iPhone ne le permet pas aux applis web). */
export const vibrer = () => { try { navigator.vibrate?.(8); } catch { /* rien */ } };

/** Vrai sur un écran de téléphone, même si on tourne l'appareil ou redimensionne la fenêtre. */
export function useTelephone() {
  const [tel, setTel] = useState(() => matchMedia('(max-width: 760px)').matches);
  useEffect(() => {
    const m = matchMedia('(max-width: 760px)');
    const suivre = () => setTel(m.matches);
    m.addEventListener('change', suivre);
    return () => m.removeEventListener('change', suivre);
  }, []);
  return tel;
}

/**
 * Feuille qui monte du bas sur téléphone, fenêtre centrée sur ordinateur. Échap ou clic dehors pour fermer,
 * sauf avec `garder` (saisie en cours : seuls les boutons ferment).
 * `data-focus="ordi"` : champ visé seulement avec un clavier, pour ne pas couvrir la liste sur téléphone.
 */
export function Feuille({ titre, onFermer, children, pied, large, garder }) {
  const ref = useRef(null);
  const fermer = useRef();
  fermer.current = () => { if (!garder) onFermer(); };
  useEffect(() => {
    const t = (e) => e.key === 'Escape' && fermer.current();
    document.addEventListener('keydown', t);
    document.body.classList.add('fige');
    const cible = ref.current?.querySelector('[data-focus]');
    if (cible && (cible.dataset.focus !== 'ordi' || matchMedia('(hover: hover)').matches)) cible.focus();
    return () => { document.removeEventListener('keydown', t); document.body.classList.remove('fige'); };
  }, []); // eslint-disable-line
  return (
    <div className="voile" onClick={() => fermer.current()}>
      <div ref={ref} className={'feuille-bas' + (large ? ' large' : '')} role="dialog" aria-modal="true" aria-label={titre} onClick={(e) => e.stopPropagation()}>
        <div className="feuille-tete">
          <h2>{titre}</h2>
          <button className="rond" aria-label="Fermer" onClick={onFermer}><Icone d={IC.fermer} taille={20} /></button>
        </div>
        <div className="feuille-corps">{children}</div>
        {pied && <div className="feuille-pied">{pied}</div>}
      </div>
    </div>
  );
}

export function Compteur({ valeur, min = 1, max = 20, onChange, label }) {
  return (
    <div className="compteur" role="group" aria-label={label}>
      <button aria-label="Moins" disabled={valeur <= min} onClick={() => onChange(valeur - 1)}>−</button>
      <span aria-live="polite">{valeur}</span>
      <button aria-label="Plus" disabled={valeur >= max} onClick={() => onChange(valeur + 1)}>+</button>
    </div>
  );
}
