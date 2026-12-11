# Boutique BPG44 – polo 3D, V1

Prototype non contractuel approuvé pour développement le 11 décembre 2026. Le modèle est un mannequin neutre et une reconstitution procédurale du polo, et non un scan ou une photographie de produit.

Sources visuelles locales : `moment-de-jeu.jpeg` (face), `photo-club-02.jpg` (profil), `evenement-2026-09-22.jpg` (dos), autres photos de compétition de la galerie. Base noire, panneau blanc asymétrique sur poitrine gauche, courbes turquoise/blanches, col et poignets turquoise, marquage du club au dos. Géométrie, proportions, motif et teintes approximatifs. Écusson officiel chargé depuis le logo existant si CORS le permet, sinon lettrage provisoire BPG. Aucun sponsor ajouté. Aucun prénom réel par défaut.

## Architecture
- `public/boutique/index.html` : vitrine et références photographiques.
- `public/assets/boutique/polo.css` : layout responsive, section narrative et visionneuse.
- `public/assets/boutique/polo.js` : Three.js 0.171.0, déjà utilisé sur le site ; maillages générés localement dans le navigateur, texture Canvas, éclairage, rotation à 360°, zoom, aperçu du prénom local, contrôle clavier, adaptation au mouvement réduit, fallback photo si WebGL indisponible. Pas de GLB externe ni de traitement des prénoms côté serveur.
- Rendu uniquement quand nécessaire ; résolution limitée et suspension hors écran. Pas de suivi analytique ajouté.

## À valider
1. Photographies nettes du polo réel, à plat, face, dos, manches et logo.
2. Ajuster le patron, le col, le motif, le marquage et les couleurs à partir des nouvelles photos ; remplacer la reconstruction par un GLB fidèle si nécessaire.
3. Vérifier le rendu desktop/mobile, performances GPU, contrôles et fallback dans les navigateurs réels.
4. Confirmer catalogue, tailles, tarifs, disponibilité et modalités de commande avec le club. Aucune commande ni paiement activés.

Le prototype ne doit pas être présenté comme une photographie contractuelle du produit.
