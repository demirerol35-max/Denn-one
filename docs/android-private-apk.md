# Livraison privée de l'APK signé

L'APK signé n'est plus déposé dans les artefacts publics de GitHub Actions. Il va dans une version « brouillon » (draft release) du dépôt, que GitHub réserve aux comptes ayant le droit d'écriture. Le dépôt reste public, GitHub Pages et le certificat ne changent pas.

## Déroulement (`android-ci.yml`, branche `review/duas-audio-v86` seulement)

1. `private-draft` crée un brouillon qui ne contient qu'un fichier témoin sans valeur, puis vérifie avec le droit d'écriture que ce fichier est bien là.
2. `witness-check` (lecture seule) essaie de l'atteindre sans connexion, avec le jeton du contrôle limité à la lecture et avec un second compte GitHub limité à la lecture : page du brouillon, lien direct, liste, détails et téléchargement par l'API. Seule la réponse 404 compte comme un refus. Exception constatée lors de la première exécution réelle (n° 1052) : l'API répond 403 « Resource not accessible by integration » au jeton du contrôle ; ce message exact, sans signe de limite de débit, compte aussi, pour ce jeton seulement. Redirection, limite de débit, panne ou jeton absent arrêtent tout.
3. Le contrôle attend l'approbation du propriétaire (environnement `noor-apk-prive`). Avant d'approuver, ouvrir les adresses indiquées dans un navigateur connecté au second compte : GitHub doit répondre 404.
4. `tested-apk` vérifie que le propriétaire a donné une **nouvelle** approbation pendant cette tentative et que le brouillon n'a pas changé, signe avec le certificat actuel (étape inchangée), puis dépose l'APK et ses preuves. GitHub n'indique pas à quelle tentative appartient une approbation : `private-draft` compte donc celles déjà présentes, et il doit y en avoir exactement une de plus, celle du propriétaire.
5. `private-check` (lecture seule) refait les mêmes essais sur l'APK. Un brouillon supprimé répond aussi 404 : ce contrôle négatif ne suffit pas. `delivery-proof` relit ensuite le brouillon avec le droit d'écriture, nécessaire pour le voir : même numéro, même nom, toujours brouillon, mêmes numéros de fichiers, et contenu identique aux empreintes prises au dépôt. Lui seul annonce la réussite. Il n'envoie que des lectures et n'utilise ni action ni fichier du dépôt.
6. En cas de refus, d'échec ou d'annulation, `withdraw` supprime le brouillon portant le nom exact `noor-prive-<exécution>-<tentative>`, et lui seul, même si sa création a été coupée. L'absence doit être lue trois fois de suite. Sinon le contrôle échoue avec une alerte « Brouillon à vérifier » ; `withdraw-alert` la répète si le retrait lui-même n'a pas pu finir.

Pour relancer après un retrait, utiliser **Re-run all jobs**. « Re-run failed jobs » est refusé, car le brouillon appartiendrait à une autre tentative.

Aucune commande ne publie le brouillon. **Ne jamais appuyer sur « Publish release »** : l'APK deviendrait public. Aucun ancien APK n'est supprimé.

## Préparation unique par le propriétaire

1. **Second compte.** Utiliser un second compte GitHub qui n'est pas collaborateur du dépôt. Sur ce compte : Settings → Developer settings → Personal access tokens → Tokens (classic) → Generate new token (classic), **sans cocher aucune case**, expiration 7 jours. Ce jeton ne donne accès qu'à ce qui est déjà public.
2. **Secret.** Avec le compte propriétaire, dans le dépôt : Settings → Secrets and variables → Actions → New repository secret, nom `NOOR_READER_TOKEN`, coller le jeton. Ne jamais l'envoyer dans une conversation, un commit ou une capture.
3. **Approbation.** Settings → Environments → New environment, nom exact `noor-apk-prive`, puis Configure environment :
   - cocher **Required reviewers** et n'ajouter que le compte propriétaire ;
   - laisser **Prevent self-review** décoché ;
   - décocher **Allow administrators to bypass configured protection rules** ;
   - enregistrer avec **Save protection rules** ;
   - dans **Deployment branches and tags**, choisir **Selected branches and tags**, puis ajouter une seule règle de type Branch : `review/duas-audio-v86`.

`signing-settings` relit ces réglages à chaque exécution : approbateur unique (le propriétaire), branche unique, pas de passe-droit administrateur. Toute différence arrête le contrôle avant la signature.

## Installer

Avec le compte propriétaire, ouvrir Releases, le brouillon `noor-prive-…`, puis télécharger `app-debug.apk`. L'installer par-dessus la version en place, sans la désinstaller. `provenance.zip` contient `validation.json`, `SHA256SUMS`, `build-info.txt` et `apk-signature.txt`. Pour `scripts/verify-android-test-artifact.py`, réunir ces quatre fichiers et l'APK dans une même archive zip.

## Limites

- Un droit s'accorde à un job, pas à une étape. Signature et dépôt partagent un job, car transmettre l'APK signé à un autre job demanderait un artefact public. **Tout le job `tested-apk` dispose donc du droit d'écriture** : une action peut lire le jeton même si on ne le lui passe pas ([documentation GitHub](https://docs.github.com/en/actions/concepts/security/github_token)). Pour réduire ce risque, le job n'utilise que deux actions officielles, `download-artifact` et `setup-java`, figées sur les empreintes exactes qui ont servi à signer la r85. Les autres étapes sont écrites dans le fichier.
- Les actions du job `android`, qui fabrique l'APK avant signature, restent désignées par leur version. Ce job n'a ni la clé ni le droit d'écriture.
- La clé de signature est un secret du dépôt, comme avant : l'environnement protège ce job, pas un autre contrôle écrit par une personne ayant le droit d'écriture.
- GitHub ne documente pas le champ de l'API sur le passe-droit administrateur. S'il manque, un avertissement s'affiche ; l'approbation du propriétaire est de toute façon vérifiée avant la signature.
- Une annulation forcée (« force cancel ») ou une panne de GitHub peut empêcher tout job de retrait ou d'alerte. Le brouillon reste alors privé ; vérifier la page Releases. La livraison suivante signale les brouillons restants.
- Un jeton d'API n'est pas une session de navigateur : c'est la raison du contrôle manuel avant l'approbation.
- Tout compte ou application ayant le droit d'écriture sur le dépôt voit le brouillon. Le propriétaire peut les lister dans Settings → Collaborators et Settings → GitHub Apps.
- Entre le dépôt de l'APK et la fin de `private-check`, la confidentialité repose sur la preuve obtenue avec le témoin. `delivery-proof` décrit l'état du brouillon à la fin de l'exécution, pas après.
- `noor-android-ci-only` reste un artefact public pendant 7 jours. Il n'est pas signé avec le certificat de l'application.
- `android-upgrade.yml` cherche toujours les artefacts `deen-one-android-tested`. Il ne verra pas les APK livrés en privé.
- Les tests locaux utilisent un faux GitHub. La confidentialité réelle n'est démontrée que par l'exécution du contrôle.
