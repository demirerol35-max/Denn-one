# Noor Al-Imene — identité publique

Nom public retenu le 13 décembre 2026 : **Noor Al-Imene** (orthographe exacte). Ancien nom : Deen One. Nom dérivé : Noor Royal. Le visuel d’ouverture approuvé est conservé sans modification ; le symbole compact est décliné pour les petits formats.

Les identifiants historiques `com.deenone.prayers`, `deenone`, `Denn-one`, `DeenOne`, clés de stockage, format des sauvegardes et origines OAuth demeurent inchangés. Le nom de l'application iOS devra être appliqué au target Xcode via CFBundleDisplayName. La disponibilité du nom, les marques, les noms de domaine, les fiches de magasins et l'écran de consentement OAuth sont à contrôler avant publication ; aucune modification externe n'est présumée.

Écran d’ouverture : design émeraude et or approuvé le 15 décembre 2026. L’illustration complète doit être déposée à la racine sous `noor-opening.webp` (941 × 1672). Le code conserve l’écran précédent si cette image locale manque ou ne se décode pas. L’image est présente depuis le commit 85c3a68. Le bouton Passer et le délai existant sont conservés.

Fichier optimisé approuvé : 159 328 octets, WebP 941 × 1672, SHA-256 `726b5b23578c3ec5f2f6bf0c799d3105cdb58d47f59ccf2f596e59742b81e7dd`. Fichier exact déposé à la racine de review/duas-audio-v86. Les workflows Android et Home se déclenchent même si ce fichier est le seul changement. Le test Node vérifie son empreinte lorsqu'il existe ; le navigateur vérifie le chargement de l'image réelle et ses dimensions ou, en son absence, l'écran précédent ; Android compare le fichier emballé à la source. Une compilation verte sans l'illustration n'est pas une validation du nouveau visuel.

V222 : l'illustration complète reste inchangée. Le symbole compact (arche, croissant, étoile, Coran ouvert) est une adaptation vectorielle, sans texte minuscule. Les cinq formes sont communes au SVG web, au lanceur Android et au pictogramme de notification monochrome. En-tête et compte, sept widgets Android et aperçu web Noor Royal réutilisent l'identité. Le verset Al-Alaq 96:1, sa traduction existante et le bouton Passer restent visibles sous l'image (à côté en paysage court). Aucun audio automatique ajouté. Le délai et la logique de session restent inchangés. Validation visuelle réelle et futures fiches magasins/iOS encore nécessaires ; le cadran web n'est pas un cadran Wear OS natif.

V223 : la langue sauvegardée dans l'application prime sur celle du téléphone au démarrage (cinq langues, RTL en arabe) ; repli sur la langue du navigateur en l'absence de préférence. Le dialogue et le bouton sont localisés. Cinq nouveaux scénarios Chromium vérifient portrait compact et paysage, séparation image/message et visibilité du bouton. Aucune modification du délai ou de l'audio. V222 validée 8/8, recette visuelle physique encore à faire.

V224 — retour sur capture Samsung : le verset, sa traduction et sa référence sont superposés à la zone libre de l'illustration (74 % de sa hauteur), entre le nom et l'ornement inférieur. L'image WebP approuvée ne change pas ; le texte reste dynamique dans les cinq langues. Le cadre conserve le ratio de l'image, le bouton Passer reste séparé. En paysage court le message reste à côté pour lisibilité. En cas d'échec de chargement, l'ouverture précédente et son message restent visibles. Tests de positionnement portrait/paysage et d'échec de chargement ; validation physique à refaire.


V225 : fenêtre Android, WebView et fond d'ouverture alignés ; préchargement du WebP, repli borné à 600 ms, visuel agrandi sans recadrage et bouton discret. CI 8/8 sur c5e8664. V226 : cadran 94–126 px, section Horaires de prière et icônes Communauté avec personnes, cinq langues. Android dda4ecd réussi ; les trois régressions sont vertes sur le correctif de tests 554cf80. Le rendu physique n'est pas présumé réussi ; voir A15–A20 dans BETA-ACCEPTANCE.md.

V227 : l'illustration intacte est prolongée visuellement par ses propres bords décoratifs en portrait et un fond flouté. Passer est dans le visuel ; les barres système sont temporairement masquées au lancement Android et rétablies à la disparition du visuel, à la sortie, à l'erreur ou après 4,5 secondes au maximum. Aucun changement de texte, d'audio ou de droits. Validation physique et CI à confirmer.

- V227 93739e3 : CI 8/8 verte, archive de test signée 16984021253. La restauration des barres natives sur matériel, le plein écran et la continuité des motifs restent à vérifier via A21–A23 avant de modifier à nouveau l'illustration.

V228 : la capture réelle V227 montre des motifs réfléchis inacceptables. Le reflet est supprimé au profit de deux tranches décoratives prolongées dans leur orientation d'origine (12 % haut, 17 % bas), sans toucher au centre ni au fichier approuvé. Vérifier la continuité des motifs sur Samsung ; aucun résultat visuel V228 présumé.

- V228 7a91d55 : CI 8/8 verte, archive signée 16986172674. L'absence de miroir est vérifiée par les tests de géométrie ; la continuité esthétique reste à confirmer sur le Samsung du propriétaire.

V229 : V228 est refusée après test Samsung car les motifs décoratifs sont étirés. Les deux extrémités retrouvent leur échelle uniforme ; seule la zone verte du verset (lignes 1140–1390 de l'original) est extensible. Les tests contrôlent la hauteur de la rosace, la géométrie du centre et le remplissage de l'écran. Aucun changement du WebP approuvé, validation visuelle physique à refaire.

- V231 862bc9c : CI 8/8 verte, archive signée 16990000900. Les corrections V229 sont conservées et les assertions de géométrie passent. L'apparence physique n'est pas encore validée ; ne pas assimiler les résultats Chromium à une validation esthétique.
