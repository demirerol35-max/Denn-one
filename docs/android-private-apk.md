# Livraison privée de l'APK signé

L'APK signé n'est plus déposé dans les artefacts publics de GitHub Actions. Il va dans une version « brouillon » (draft release) du dépôt, que GitHub réserve aux comptes ayant le droit d'écriture. Le dépôt reste public, GitHub Pages et le certificat ne changent pas.

## Déroulement (`android-ci.yml`, branche `review/duas-audio-v86` seulement)

1. `private-draft` crée un brouillon qui ne contient qu'un fichier témoin sans valeur, puis vérifie avec le droit d'écriture que ce fichier est bien là.
2. `witness-check` (lecture seule) essaie de l'atteindre sans connexion, avec le jeton du contrôle limité à la lecture et avec un second compte GitHub limité à la lecture : page du brouillon, lien direct, liste, détails et téléchargement par l'API. Seule la réponse 404 compte comme un refus. Redirection, limite de débit, panne ou jeton absent arrêtent tout.
3. Le contrôle attend l'approbation du propriétaire (environnement `noor-apk-prive`). Avant d'approuver, ouvrir les adresses indiquées dans un navigateur connecté au second compte : GitHub doit répondre 404.
4. `tested-apk` vérifie que le brouillon n'a pas changé, signe avec le certificat actuel (étape inchangée), puis dépose l'APK et ses preuves.
5. `private-check` refait les mêmes essais sur l'APK.
6. En cas de refus, d'échec ou d'annulation, `withdraw` supprime le brouillon de cette exécution, et lui seul.

Aucune commande ne publie le brouillon. **Ne jamais appuyer sur « Publish release »** : l'APK deviendrait public. Aucun ancien APK n'est supprimé.

## Préparation unique par le propriétaire

1. **Second compte.** Utiliser un second compte GitHub qui n'est pas collaborateur du dépôt. Sur ce compte : Settings → Developer settings → Personal access tokens → Tokens (classic) → Generate new token (classic), **sans cocher aucune case**, expiration 7 jours. Ce jeton ne donne accès qu'à ce qui est déjà public.
2. **Secret.** Avec le compte propriétaire, dans le dépôt : Settings → Secrets and variables → Actions → New repository secret, nom `NOOR_READER_TOKEN`, coller le jeton. Ne jamais l'envoyer dans une conversation, un commit ou une capture.
3. **Approbation.** Settings → Environments → New environment, nom exact `noor-apk-prive` ; cocher Required reviewers et s'y ajouter ; laisser « Prevent self-review » décoché ; dans Deployment branches, n'autoriser que `review/duas-audio-v86`.

Sans ces réglages, le contrôle s'arrête avant toute signature.

## Installer

Avec le compte propriétaire, ouvrir Releases, le brouillon `noor-prive-…`, puis télécharger `app-debug.apk`. L'installer par-dessus la version en place, sans la désinstaller. `provenance.zip` contient `validation.json`, `SHA256SUMS`, `build-info.txt` et `apk-signature.txt`. Pour `scripts/verify-android-test-artifact.py`, réunir ces quatre fichiers et l'APK dans une même archive zip.

## Limites

- Un droit s'accorde à un job, pas à une étape. Signature et dépôt partagent un job, car transmettre l'APK signé à un autre job demanderait un artefact public. Le jeton d'écriture n'est donné qu'à deux étapes de ce job, jamais à l'étape de signature.
- Les actions GitHub de ce job (`download-artifact`, `setup-java`) sont désignées par leur version `@v4`, comme avant, et non par une empreinte figée.
- Un jeton d'API n'est pas une session de navigateur : c'est la raison du contrôle manuel avant l'approbation.
- Tout compte ou application ayant le droit d'écriture sur le dépôt voit le brouillon. Le propriétaire peut les lister dans Settings → Collaborators et Settings → GitHub Apps.
- Entre le dépôt de l'APK et la fin de `private-check`, la confidentialité repose sur la preuve obtenue avec le témoin.
- `noor-android-ci-only` reste un artefact public pendant 7 jours. Il n'est pas signé avec le certificat de l'application.
- `android-upgrade.yml` cherche toujours les artefacts `deen-one-android-tested`. Il ne verra pas les APK livrés en privé.
- Les tests locaux utilisent un faux GitHub. La confidentialité réelle n'est démontrée que par l'exécution du contrôle.
