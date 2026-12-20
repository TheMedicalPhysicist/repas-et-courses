# Repas et courses

Appli du foyer de Flo et Laura pour planifier les repas de la semaine et faire les courses à deux. Séparée de l'appli budget, mais elle utilise le même projet Firebase (même connexion Google, mêmes adresses autorisées).

## Fonctions

- **Semaine** : menu du lundi au dimanche, midi et soir. Un repas est une recette du carnet (avec son nombre de parts), un plat tapé à la main, ou « Restes », « Resto », « Chacun de son côté ». La semaine d'avant se recopie en un appui.
- **Recettes** : carnet partagé (ingrédients, quantités, parts, temps, étapes, étiquettes). Les plats pas mangés depuis 4 semaines ou plus sont proposés « à ressortir ».
- **Courses** : liste générée à partir du menu, quantités ajustées aux parts et additionnées, rangée par rayon. Articles ajoutés à la main (« 2 kg pommes »), articles habituels en un appui, « J'en ai » pour ce qui est déjà au placard. Cochage en direct sur les deux téléphones, écran gardé allumé.
- Aperçu sans connexion ni partage : ajouter `?demo` à l'adresse.

## Architecture

- Vite + React (`src/`), appli installable (PWA).
- Calculs purs dans `src/lib/courses.js`, testés par `npm test`.
- Données : un document Firestore `courses/principal`, en dictionnaires (une entrée par recette, article ou case du menu) pour que deux personnes puissent modifier en même temps. Cache hors ligne de Firestore.
- Sécurité : règles Firestore (voir `firestore-regles-a-ajouter.txt`), à coller dans la console. Aucune donnée du foyer dans ce dépôt.
- Mise en ligne : la tâche GitHub « Mise en ligne » teste, compile et publie sur GitHub Pages à chaque changement de `main`.
