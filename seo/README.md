# Référencement local — préparation uniquement

Le site actuel n’est pas administré par ce projet. Aucun changement de DNS, robots, indexation ou Search Console du site officiel. La démonstration reste noindex. Le dépôt public et noindex ne constituent pas une protection d’accès.

## Cibles éditoriales
Billard Guérande, club de billard Guérande, jouer au billard à Guérande, école de billard Guérande, Blackball Guérande, billard américain Guérande, billard français La Turballe, tournoi billard Guérande, initiation billard enfants. Hypothèses de pertinence, volumes à mesurer.

## Conditions de publication
Accord écrit du club, domaine confirmé, export WordPress complet, inventaire des URL et redirections 301 individuelles, autorisation des médias, vérification des coordonnées et salles partenaires. Vérifier les liens historiques vers l’ancien site. Aucune soumission du sitemap de démonstration.

## Build
`node scripts/build.mjs` produit dist avec noindex. Une fois la publication autorisée : `BPG44_RELEASE_APPROVED=yes SITE_URL=https://domaine-valide.example node scripts/build.mjs --production`. Publier dist uniquement. Le script génère les canonicals, sitemap.xml, llms.txt, métadonnées sociales et données structurées. Vérifier les résultats, puis soumettre le sitemap à Google Search Console et Bing Webmaster Tools. Vérifier aussi les contrôles de robots Cloudflare.

Politique IA proposée à valider : autoriser les robots de recherche, refuser GPTBot, Google-Extended et ClaudeBot pour la collecte d’entraînement. Les autres agents suivent le groupe générique. llms.txt est une convention facultative, sans garantie de visibilité. Aucun classement garanti.

Harmoniser les fiches du club auprès de la mairie, FFB, HelloAsso et Google Business Profile si éligible. Ne pas revendiquer les salles partenaires comme propriétés du club. Suivre les requêtes locales et conversions après publication.

Crédit de réalisation en pied de page, soumis à validation du club avant publication.
