# Agenda et résultats CueScore · saison 2026–2027

Source : https://cuescore.com/venue/R%C3%A9gion+Pays+de+la+Loire/31855972/tournaments et API publique https://api.cuescore.com/tournament/?id=92346517 (beta).

TR1 à TR8 : sept catégories, six championnats et références d’inscription. TR3 Rezé 18–20 décembre ; horaires vérifiés sur les fiches individuelles. Les dates de fin erronées (notamment Top Ligue) ne sont pas utilisées. Le championnat DD1.1 utilise les identifiants de match existants. LIVE uniquement si matchstatus=playing ; résultats terminés conservés dans le sélecteur. Les inscriptions ne sont pas des compétitions. Le navigateur interroge directement l’API sans identifiants, toutes les 60 secondes pour les compétitions consultées et celles du jour. Une erreur affiche un lien officiel, sans inventer de score. La compatibilité CORS et le déploiement doivent être vérifiés en navigateur.

## Moteur partagé accueil / agenda

Le module cuescore-live.js fournit la sélection commune des rencontres et tournois à venir, les états confirmés CueScore et les liens profonds vers le tableau des scores. L’accueil montre en priorité les événements actifs, puis le prochain TR et la prochaine journée par équipe. Le calendrier complet conserve les événements du club et l’historique. Les états terminaux confirmés sont conservés pendant la session, même après expiration des données live. Les horaires TR3 et l’identifiant Féminin TR4 ont été vérifiés auprès de l’API. L’API publique est en bêta ; compatibilité CORS et déploiement à contrôler.
