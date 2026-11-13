# Mise à jour de l'assistant (100 % local)

Décompresse ce dossier à la racine de ton projet (là où se trouve index.html), en acceptant de remplacer les fichiers.

## Fichiers

- `src/js/services/teams.js` : moteur d'équipes (réactions, résonances, compléter une équipe). Remplace ton ancien teams.js.
- `src/js/services/answer.js` : nouveau, aiguille les questions d'équipe vers le code et le reste vers le LLM.
- `src/js/sections/assistant.js` : ton fichier, avec 35 lignes modifiées (ta mascotte et ton filtre ne changent pas).
- `src/data/data.js` : données régénérées, avec un profil (soin ou bouclier, soutien, attaquant) déduit du texte des talents.
- `tools/generate-data.js` : le générateur qui produit ce profil. Relance `npm run data` pour mettre à jour.
- `tests/assistant.test.mjs` : 18 tests. Lance `node --test` (Node 20.19 ou plus récent).
- `optionnel/dialog.js` : affiche le profil dans la fiche d'un personnage sans build. À copier dans `src/js/components/` si tu veux.

## Limites à connaître

- Le profil dit "soutien" ou "attaquant", pas "DPS principal" ou "sub-DPS" : les textes de talents ne le précisent pas.
- Il concorde avec tes rôles écrits à la main pour 19 personnages sur 21 comparables. Arataki Itto et Tighnari sont classés soutiens à tort.
- Les équipes proposées sont cohérentes côté réactions, mais ce n'est pas la méta officielle.
