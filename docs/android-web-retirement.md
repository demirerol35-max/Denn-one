# Retrait de l'interface web — conditions de lancement Android

Décision du fondateur : Android est prioritaire. L'interface web de test reste disponible à Imene jusqu'au lancement. Ne pas supprimer le site, ses ressources ou les URL de support tant que les contrôles ci-dessous ne sont pas validés. Ce document est une liste de vérification, pas une déclaration de conformité ni une autorisation de suppression.

## État constaté à V311

- `BundledWebContent.kt` sert les fichiers `assets/web/` depuis l'origine HTTPS historique `demirerol35-max.github.io/Denn-one/`. La majorité de l'interface, le SDK Tilawa, le WASM, le modèle de suivi V3, la référence et le vérificateur de mots V5 sont embarqués. Les requêtes non prises en charge retombent encore sur le réseau.
- `recitation-v251-prep.mjs` vérifie les six ressources par taille et SHA-256. Les tests navigateur ont chargé les vrais modèles après coupure réseau. Les tests Android existants vérifient leur présence dans l'APK ; un contrôle WebView avec refus de tout repli HTTP est ajouté séparément.
- `mushaf.mjs` demande `mushaf-assets/hafs/manifest.json` et `mushaf-assets/warsh/manifest.json` et vérifie les images. Les deux manifestes n'étaient pas présents dans le dépôt contrôlé à V310. Ne pas présenter le mode image comme disponible. Il faut une source autorisée, des identités d'édition fiables et des ressources vérifiées avant de le proposer comme mode hors ligne.
- `account.js` utilise `deenone://auth/callback` pour Google sur Android, mais le lien de récupération du mot de passe utilise toujours l'origine et le chemin web. Ne pas retirer l'adresse tant que la récupération native ou une page publique dédiée n'a pas été validée de bout en bout avec le fournisseur d'identité.
- Le site public de confidentialité, la suppression de compte, les conditions, le support et les éventuelles pages de retour d'authentification doivent rester accessibles séparément de l'interface applicative. Le retrait de l'interface web ne signifie pas la disparition de ces services.

## Portes de validation avant retrait

- [ ] Installation neuve sans accès à Pages : ouverture, accueil, navigation, Coran local, préparation et initialisation réelles de Tilawa sans microphone simulé comme réussi.
- [ ] Téléphone Samsung réel : micro autorisé/refusé/réautorisé, première phrase et premiers mots, reprises, sauts de versets, appels et interruptions ; tests de suivi ne valent pas certification de tajwid.
- [ ] Hors connexion : lecture, cache Coran et prières, paramètres, rappels Android, historique et reprise après redémarrage ; afficher honnêtement les fonctionnalités nécessitant une connexion ou des téléchargements.
- [ ] Réseau disponible sans Pages : connexion et création de compte, Google, récupération du mot de passe, suppression de compte, sauvegardes et accès communautaire. Ne pas transférer des jetons de connexion vers une adresse non approuvée.
- [ ] Maintenir les URL publiques nécessaires (aide, confidentialité et suppression de compte), tester les liens depuis un navigateur sans compte, puis vérifier les exigences de publication en vigueur avant la sortie.
- [ ] Le nouveau paquet met à jour celui déjà installé avec la même signature de test et sans perte de données ; future signature de publication et canal de distribution traités séparément.
- [ ] Validation du fondateur et essai de l'APK sur appareil réel. Aucun changement de domaine, suppression de Pages ou modification des paramètres d'authentification n'est effectué par cet audit.
