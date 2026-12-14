# Noor Al-Imene — préparation Google Play (14 décembre 2026)

Ce dossier est un plan de publication, non un certificat de conformité. Aucun compte Play Console ni dépôt public vérifié.

## Exigences vérifiées
- [API cible Google Play](https://support.google.com/googleplay/android-developer/answer/11926878?hl=fr) : nouvelles applications mobiles, API 36 depuis le 31 août 2026. V162 cible 35 ; V163 migre vers 36. [Comportements Android 16](https://developer.android.com/about/versions/16/behavior-changes-16) : edge-to-edge obligatoire ; retours prédictifs à migrer. [AGP 8.10](https://developer.android.com/build/releases/agp-8-10-0-release-notes), [compatibilité Kotlin](https://kotlinlang.org/docs/gradle-configure-project.html). Retester sur OS actuel, Android 15/16 et appareils plus anciens.
- [Distribution](https://support.google.com/googleplay/android-developer/answer/9859348?hl=fr) : AAB signé de production et Play App Signing. La V163 produit un AAB non signé uniquement pour vérifier l'empaquetage. Préparer une clé d'envoi distincte et sécurisée ; ne pas réutiliser la clé debug. Valider aussi les exigences 16 Ko si applicables aux bibliothèques natives embarquées.
- [Tests des nouveaux comptes personnels](https://support.google.com/googleplay/android-developer/answer/14151465?hl=fr) : si compte personnel créé après le 13 novembre 2023, au moins 12 testeurs inscrits sans interruption pendant 14 jours, puis demande d'accès à la production. Vérifier le statut réel du compte. Prévoir des testeurs volontaires et des retours authentiques.
- [Données utilisateur](https://support.google.com/googleplay/android-developer/answer/10144311?hl=fr) et [suppression de compte](https://support.google.com/googleplay/android-developer/answer/13327111?hl=fr) : politique exacte, formulaire Data safety cohérent, possibilité de demander la suppression dans et hors application et traitement des données associées. Page de procédure existante, suppression manuelle à vérifier de bout en bout ; aucune conformité affirmée.
- Revoir ces exigences lors du dépôt effectif.

## Fiche Play — brouillon français à valider
Nom : Noor Al-Imene
Description courte : Coran, prières, Qibla, invocations et apprentissage islamique.
Description longue : Retrouvez le Coran et ses récitations, les horaires de prière selon votre localisation ou votre ville, la Qibla, des invocations, des outils de mémorisation et des leçons illustrées. Découvrez le livre d'Adam, ses chapitres et ses références coraniques. Personnalisez votre accueil et vos widgets sur les appareils compatibles. L'application est conçue pour être gratuite et sans publicité intégrée. Certaines fonctions nécessitent une connexion ou des autorisations, et les ressources hors ligne doivent parfois être téléchargées au préalable.
À adapter aux fonctionnalités réellement validées. Préparer les cinq langues, icône et captures d'écrans réels ; ne pas annoncer iOS, les vidéos ou les fonctions non terminées.

## Inventaire initial des données (pas le formulaire final)
| Flux | Constat source | Vérification nécessaire |
|---|---|---|
| Compte | account.js : Supabase Auth, Google facultatif, profil | Suppression vérifiée, RLS, durée de conservation, consentement et accès |
| Localisation | AndroidManifest : GPS approximatif/précis ; politique existante : prières/mosquées | Décrire exactement les requêtes vers fournisseurs et renouvellement |
| Microphone | AndroidManifest RECORD_AUDIO, Tilawa | Inspecter traitement, stockage et transmission réels ; ne pas déclarer « uniquement local » sans preuve |
| Sauvegarde | privacy/progress-backup.mjs : chiffrement AES-GCM, liste de clés explicite | Vérifier export/restauration physique et limites ; pas de clé privée dans le dépôt |
| Audio, textes et services | politique existante, APIs externes | Inventaire exhaustif des fournisseurs et finalités, données transmises et licences |
| Notifications | permission notification, alarmes exactes, service média | Déclarer les usages réels selon exigences Play ; tester refus et révocation |
| Familles | livre d'Adam et quiz | Choisir le public cible réel, examiner politique Families et données enfants avant distribution |

## Blocages encore ouverts
- Résultats CI V163, recette physique, vérification de mise à jour par certificat stable.
- Signature de test permanente et clé de publication distincte à configurer ; accès aux secrets et Play Console non disponible ici.
- Relecture religieuse, droits audio, données et suppression réelle, tests et fiches Play.
- Aucun dépôt public ni promesse de date. Adam seul avant publication ; autres livres et YouTube/TikTok après.


## V164 — parcours de suppression
- Accès direct dans compte et paramètres, page `delete-account.html` traduite en cinq langues, adresse de contact visible, pas d'authentification obligatoire. Demande par e-mail explicite, sans envoi automatique. La politique Play autorise une ressource web avec adresse de support (https://support.google.com/googleplay/android-developer/answer/13327111?hl=en) mais le traitement effectif, la suppression associée et l'accessibilité de l'URL publiée doivent être vérifiés. Procédure opérateur : ACCOUNT-DELETION-OPERATIONS.md. Ne pas cocher conformité ou déclarer suppression automatique avant la recette.


## V165 — comptes dédiés et contact public
- Décision : créer les comptes dédiés administration et support seulement quand l'application sera prête à lancer. Ne pas créer de compte ni d'adresse fictive pendant le développement. Le contact actuel reste provisoire ; sa présence dans le dépôt et les anciennes versions ne sera pas effacée par une simple migration.
- Avant publication : créer les comptes, activer la double authentification, conserver les moyens de récupération hors du dépôt, choisir l'adresse de support réelle. Depuis le dépôt : `node scripts/check-support-contact.mjs --set adresse-reelle` (remplacer le paramètre), vérifier le diff puis `npm run check:support`. Les trois pages légales, le lien Android exact et le test navigateur sont synchronisés. Vérifier aussi les autres surfaces publiques, la console Play et les liens effectivement déployés.
- Après test réel de réception et réponse, vérifier le composeur depuis Android et le navigateur, puis passer explicitement le statut de `scripts/support-contact.json` à `verified-dedicated`. `npm run check:support-release` doit réussir avant l'envoi à Google Play ; ce contrôle local n'est ni une preuve de réception ni un mécanisme de blocage de la console Play. Les builds de développement restent autorisés tant que le contact est provisoire. Ne pas publier avant la vérification humaine et les autres contrôles.
- YouTube et TikTok : après publication, comptes séparés, accès sécurisés, aucun lancement automatisé.


## V166 — confidentialité et permissions
- Voir PRIVACY-DATA-AUDIT.md pour les constats de code, incertitudes et contrôles physiques à réaliser. Le mode classique de reconnaissance vocale peut traiter des données à distance ; ne pas déclarer tout le microphone local. Le point d'accès Google Places est actuellement vide dans mosques.js ; ne pas déclarer ce service actif sans preuve. La politique reste un brouillon ; compléter l'audit des composants, des flux réels et de la suppression côté serveur avant le formulaire Data safety.


## V167 — fiches localisées
- Brouillons complets dans `release/play-listing.json` : français France, anglais États-Unis, turc, allemand, arabe. Nom commun ; descriptions sans promesse de diagnostic vocal, disponibilité totale hors ligne ni futurs épisodes. Vérification automatique des limites 30/80/4000 et des cinq langues via `npm run check:play-listing`. Révision linguistique et correspondance à la version réellement distribuée nécessaires. Les textes restent des brouillons, aucun envoi à Play.
- Règles vérifiées le 14 décembre : https://support.google.com/googleplay/android-developer/answer/9859152 et https://support.google.com/googleplay/android-developer/answer/9866151. Programme d'assets : PLAY-ASSETS-CHECKLIST.md. Captures réelles et visuel promotionnel restent à produire/valider. Contact dédié et Play Console à créer selon décision utilisateur.


## V178 — adresse dédiée confirmée
- Adresse officielle retenue : alimenenoor@gmail.com, boîte créée selon confirmation du propriétaire. Six surfaces contrôlées (menu, pages légales, Android, tests). Le statut reste configured-unverified tant que les tests réels de réception/réponse et de composeur n'ont pas eu lieu.
- Reporter cette adresse dans la fiche publique de Google Play lors de sa configuration ; aucune modification de compte Google Play, de clé ni de projet OAuth.

## Communauté et soutien volontaire — préparation de publication
Décision du 14 décembre : la communauté doit être opérationnelle et modérée avant publication ; l'accueil doit prévoir le soutien volontaire. Avant soumission, vérifier les règles actuelles de contenu généré par les utilisateurs, signalement/blocage, modération, public cible et protection des mineurs, déclaration des données et suppression réelle, ainsi que les règles de paiement et des dons applicables au porteur juridique et au pays. Mettre à jour la fiche et la confidentialité en fonction des flux effectivement déployés. Aucun contournement de facturation, aucun lien de collecte fictif, aucun moyen de paiement activé, aucune qualification fiscale présumée. Références de travail : community-roadmap.md et support-and-donations.md. Vérification juridique et règles de plateforme à réaliser au moment du choix du prestataire.
