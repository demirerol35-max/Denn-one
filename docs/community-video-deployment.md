# Noor Al-Imene — recette privée des lecteurs vidéo

Statut : composants candidats assemblés, **aucun service déployé**. Ne pas activer les options Meta en production avec une configuration simulée. La communauté fonctionnelle et modérée reste une condition de publication générale.

## 1. Services et responsabilité

| Service | Routes | Dépendances |
|---|---|---|
| Application HTTPS | POST /api/community/meta-render/issue et /exchange | session vérifiée, autorisation de la publication, consentement, quota passerelle, requêtes PostgreSQL privées |
| Application privée | POST /internal/meta/claim | identité mTLS du renderer vérifiée par le serveur |
| Renderer public isolé | POST /community/meta-reader | site distinct sans cookie partagé, sans service worker, quota passerelle |
| Renderer privé | POST /internal/meta/handoff | identité mTLS de l'application vérifiée par le serveur |

Assembler avec createMetaAppRuntime et createMetaRendererRuntime dans community/server/meta-runtime.mjs. Les quatre origines HTTPS doivent être distinctes et l'isolation du site doit être confirmée par l'opérateur. Le code ne prouve pas l'isolation des domaines enregistrables, du réseau ni des certificats ; ces contrôles sont obligatoires au déploiement.

## 2. Prérequis bloquants

- Environnement de recette séparé, compte fournisseur et conditions d'intégration vérifiés. Ne pas inventer de jeton Meta, ne pas transmettre de secret fournisseur au navigateur. Le résolveur oEmbed doit être configuré avec les autorisations réellement accordées et vérifié avant activation.
- Trois schémas privés : community_render_private et community_channel_private côté application, community_handoff_private côté renderer. Appliquer les migrations candidates uniquement après autorisation explicite. Rôles minimaux, connexions distinctes, aucun accès anon/authenticated/public, aucune exposition PostgREST. Recette des permissions effectives.
- Secret HMAC de 32 octets généré hors du dépôt, injecté dans les deux services, rotation et procédure de révocation. Transport privé HTTPS/mTLS avec validation du nom et de l'identité du pair ; ne jamais déduire cette identité d'un en-tête fourni par un client.
- Authentification réelle : vérifier l'accès, l'expiration et la révocation de session ; conserver une correspondance serveur permettant de retrouver la session par son condensat, sans utiliser le bearer brut ni l'identifiant du compte à sa place. Réutiliser les droits du membre et les contrôles de visibilité du pilote, notamment get_post_video_revision avec le contexte du membre. Ne pas remplacer ces contrôles par une clé service-role donnant accès à toutes les publications.
- Consentement explicite et éphémère lié à la révision et à la session, vérifiable lors de la délivrance. Déconnexion/retrait de consentement/retrait de publication : invalider le droit, fermer le lecteur local et vérifier la propagation. Pas de consentement implicite permanent.
- Limites passerelle distribuées avant lecture des corps, délais réseau, aucune journalisation des preuves, bearer, corps privés ou documents. Purge planifiée des trois schémas. Dimensionner les plafonds provisoires sous charge réaliste.
- CSP de l'application : autoriser uniquement l'origine de rendu prévue dans frame-src et form-action, sans affaiblir script-src ni les autres protections. Ne pas injecter le HTML Meta dans l'application. Aucun cache privé, aucun stockage persistant des jetons.

## 3. Recette minimale avant ouverture

1. Vérifier CI (Node, Chromium, PostgreSQL), certificats, règles de réseau, droits effectifs et refus d'une origine ou d'un pair non autorisé.
2. Deux membres adultes de test, un modérateur, un visiteur anonyme : tester visibilité, lien modifié, blocage dans les deux sens, retrait du consentement, déconnexion, retrait par modération et rejeu.
3. Vérifier les quatre plateformes avec des liens publics autorisés : lecture volontaire, fermeture, lien inaccessible, retour arrière, changement de langue, mode sombre, hors ligne et reconnexion. Aucun contournement d'une vidéo privée ou supprimée.
4. Appareils : Android WebView/APK, iPhone/iOS, navigateur Web. Contrôler le lecteur réel (son et image), les permissions, le retour, le défilement, l'absence de requêtes tierces avant consentement. Les tests interceptés ne prouvent pas le fonctionnement du SDK fournisseur réel.
5. Pilote fermé et équipe de modération prête, procédure de signalement et retrait, règles et confidentialité validées. Autorisation du propriétaire avant ouverture publique.

## 4. Arrêt et retour arrière

Laisser enabled=false côté serveur et client si un contrôle échoue. Fermer les lecteurs, révoquer les sessions/canaux concernés, suspendre les accès privés et purger selon la procédure autorisée. Préserver le texte des publications, les fonctions non communautaires et les tests existants. Ne jamais présenter un lecteur simulé comme une vidéo réelle.

## 5. Raccord client versionné (V208)
Le module community/video-services.mjs compose les transports locaux à partir d'une configuration de confiance, compilée avec l'application. La configuration livrée reste entièrement fermée : enabled=false, origines nulles, shortLinksReady/metaReady/isolatedSiteConfirmed=false. Aucun paramètre URL, stockage local ni configuration distante ne permet l'ouverture. Les verrous du fil et de lecture sont distincts et restent fermés. Après une recette réelle, modifier explicitement les valeurs versionnées pour l'origine applicative exacte et l'origine du renderer isolé, sans secret. account.js fournit un bearer éphémère via getSession et le contrôle de révision de session ; le serveur reste responsable de sa validation. Les routes /api/community doivent exister à la racine de l'origine applicative, ce que GitHub Pages ne fournit pas. Ne jamais activer sur Pages sans architecture HTTPS adéquate. Les routes privées, SQL, jetons Meta et identités mTLS restent à déployer séparément.
