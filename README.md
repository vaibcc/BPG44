# BPG44 — préproduction

Site statique responsive en français. Développement sur main uniquement. Aucun changement de DNS. Le dépôt est actuellement public : ne jamais commiter de secrets ni de données personnelles non publiques.

## Aperçu local

`python3 -m http.server 8080 --directory public` puis http://localhost:8080.

## Cloudflare

Pages : branche main, aucun framework, commande de build vide, répertoire de sortie `public`. Workers : `npx wrangler deploy` (configuration fournie). Ne pas connecter le domaine officiel avant validation. Toutes les pages sont noindex jusqu’à la mise en production.

## Contenu

Cinq articles réécrits, routes historiques conservées pour ces articles, agenda initial Guérande 5 provisoire et palmarès vérifié sur le site du club. Liens vers l’ancien site pour les sections non migrées. Photos et logo d’origine chargés depuis le site actuel, à archiver localement avant la bascule avec accord du club. Palette inspirée du logo, à confirmer. Les catégories de l’ancien site indiquent 55 articles américains, 67 français, 98 Blackball et 26 divers : ces nombres peuvent se recouper. Export WordPress XML et médiathèque nécessaires pour la migration complète.

## Automatisation

`data/articles.json` et `data/fixtures.json` définissent les données initiales. Aucun flux automatique actif. La prochaine étape est de valider les droits et formats FFB/CueScore, puis implémenter un import incrémental, validation, journal d’exécution, déduplication et génération statique. Ne jamais inventer un score ou publier un brouillon IA sans validation. Les données JSON ne régénèrent pas encore les pages HTML automatiquement.

## Choix technique

Cette première version utilise HTML/CSS/JS sans dépendance de production pour faciliter les aperçus et les déploiements. Passage à un générateur statique envisageable lors de la migration complète.

## Adhésions

Page `public/les-packs-billard/` : cinq formules, licence FFB incluse, paiement unique HelloAsso, adhésion possible toute l’année. Formulaire de cotisation HelloAsso 2026–2027 fourni par le responsable du projet : https://www.helloasso.com/associations/billard-presqu-ile-guerande/adhesions/licence-2026-2027. Les cinq boutons redirigent vers le même formulaire ; aucun choix de formule n’est prérempli. Vérifier la disponibilité de la campagne et les tarifs avant mise en production. Les informations Pass’Sport renvoient à la source actuelle, sans modifier le montant. Le menu principal reste centré sur les actualités et le sport ; bouton Adhérer et accès en pied de page. La bannière saisonnière septembre/octobre est désactivée par défaut dans `public/assets/membership.js`. `data/membership.json` documente les paramètres ; les pages statiques et le script doivent être synchronisés lors des modifications jusqu’à la mise en place d’un générateur. Aucun changement de domaine officiel.

## Académie — développement à venir

Section 02 de la page École, réservée aux articles pédagogiques automatisés après validation. Voir [exigences et suivi](docs/academie.md). Automatisation non activée.

## Contact officiel

Adresse publique de contact depuis le 11 décembre 2026 : `contact@bpg44.fr`. Délivrabilité et configuration de la messagerie à vérifier séparément. Les cinq éditions de l’Académie sont également accessibles depuis la page Actualités.
