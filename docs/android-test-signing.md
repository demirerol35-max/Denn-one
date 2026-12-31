# Noor Al-Imene • Signature des APK de test

La V186 et la V188 utilisent des certificats temporaires différents. Leurs empreintes publiques commencent respectivement par `d0d749b07c9d` et `8c646a636573`. Un APK ne contient pas la clé privée permettant de reproduire sa signature. Pour reprendre une installation, conserver le paquet `com.deenone.prayers`, utiliser sa clé d’origine et un code de version croissant. Sans cette clé, prévoir une migration unique. Garder la version installée jusqu’à vérification d’une sauvegarde privée et de sa restauration sur un autre appareil. Certains téléchargements et réglages locaux restent exclus.

## Activation unique par le propriétaire

Utiliser une clé de test réservée au projet. Si une identité stable existe déjà, restaurer cette clé avant toute génération. Ne jamais déposer le fichier, le mot de passe ou la valeur Base64 dans un commit, une issue, une capture ou une conversation. Les clés de diffusion Google Play suivent une procédure distincte.

Sur un ordinateur de confiance équipé de Bash, du JDK, d’OpenSSL et de GitHub CLI connecté à github.com avec les droits du propriétaire, exécuter `bash scripts/setup-android-test-signing.sh`. Le script utilise le fichier local privé `~/.noor-al-imene-signing/debug.keystore`. Conserver une copie chiffrée hors du dépôt. Le format Android de test utilise le mot de passe conventionnel android, qui ne protège pas ce fichier contre une copie.

Le script lit les deux réglages avant toute génération. Si GitHub est inaccessible, si un secret est déjà présent sans empreinte ou si la clé locale ne correspond pas, il s’arrête. L’empreinte publique est créée puis relue avant l’envoi de la clé. Après une interruption, relancer depuis le même ordinateur avec la clé d’origine. Un secret déjà présent reste intact. Seule la compilation permet de confirmer sa correspondance. Pour tester ces cas hors ligne avec un faux client GitHub et une clé jetable, exécuter `bash tests/android-test-signing.sh`.

Une configuration manuelle équivalente est possible dans Settings → Secrets and variables → Actions du dépôt. Ne jamais écraser une identité déjà configurée sans avoir vérifié son origine.

1. Dans **Variables**, créer `NOOR_TEST_CERT_SHA256` avec les 64 caractères hexadécimaux minuscules de l’empreinte publique du certificat.
2. Dans **Secrets**, créer `NOOR_TEST_KEYSTORE_B64` avec le fichier de clés JKS encodé en Base64 sans retour à la ligne. Alias androiddebugkey. La valeur de cette seconde entrée est privée.
3. Depuis Actions → Android build and tests → Run workflow, choisir la branche `review/duas-audio-v86`. Lancer une nouvelle exécution après configuration. Répéter pour obtenir deux codes de version distincts.

## Contrôle de livraison

Les builds de compilation et les deux tests d’émulateur restent indépendants de la clé de test. La signature intervient sur la seule branche de confiance, après les deux émulateurs et sans exécution du code du dépôt dans le job de signature. Le paquet, la version, le commit et l’empreinte sont contrôlés. Deux signatures consécutives doivent être vérifiées avec le même certificat.

En l’absence des deux paramètres, la CI teste les commandes avec une clé jetable puis la détruit. Le résumé le signale. Aucune archive de mise à jour n’est publiée. Une valeur manquante, mal formée ou une empreinte différente bloque la livraison. Les fichiers internes de compilation ne sont pas destinés à une installation.

L’APK signé est désormais livré dans un brouillon privé : voir [android-private-apk.md](android-private-apk.md). Les archives **deen-one-android-tested** des anciens contrôles contiennent aussi un APK signé avec l’identité persistante. Comparer les deux fichiers validation.json, contrôler signingMode = persistent-test, la même empreinte publique et un versionCode supérieur. Sur un appareil de test, installer la première version puis mettre la seconde à jour en vérifiant la conservation de données factices. Les émulateurs exécutent les tests sur une compilation de la même révision. Ils ne valident pas la mise à jour physique.
