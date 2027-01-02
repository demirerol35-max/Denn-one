# Modèles locaux pour une application familiale, étude du 2 janvier 2027

Étude sur documents. Aucun modèle n'a été téléchargé, essayé ou ajouté.

## Gemini Nano : écarté

Les [conditions de ML Kit GenAI](https://developers.google.com/ml-kit/genai-terms) excluent les applications susceptibles d'être utilisées par des moins de 18 ans. Noor Al-Imene s'adresse aussi aux familles. Il ne sera pas intégré, même en option.

## Ce qui a été comparé

Tailles lues sur Hugging Face. « Familial » signifie seulement que **la licence ne fixe pas d'âge**. Cela ne dit pas que les réponses conviennent à un enfant.

| Modèle | Rôle | Licence | Taille la plus petite vue | Langues de Noor | Familial |
|---|---|---|---|---|---|
| [paraphrase-multilingual-MiniLM-L12-v2](https://huggingface.co/sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2) | recherche | Apache 2.0 | 118 Mo | les cinq, annoncées | oui |
| [multilingual-e5-small](https://huggingface.co/intfloat/multilingual-e5-small) | recherche | MIT | 118 Mo | les cinq, annoncées | oui |
| [EmbeddingGemma 300M](https://huggingface.co/google/embeddinggemma-300m) | recherche | conditions Gemma, accès sur accord | non vérifiée | non vérifié | à étudier, accord requis |
| [Qwen3 0.6B](https://huggingface.co/Qwen/Qwen3-0.6B) | rédaction | Apache 2.0 | [343 Mo](https://huggingface.co/litert-community/Qwen3-0.6B) | multilingue | licence oui, réponses non vérifiées |
| [Qwen3 1.7B](https://huggingface.co/Qwen/Qwen3-1.7B) | rédaction | Apache 2.0 | environ 1,1 Go en 4 bits | multilingue | idem |
| [SmolLM3 3B](https://huggingface.co/HuggingFaceTB/SmolLM3-3B) | rédaction | Apache 2.0 | 6,1 Go non compressé | ni turc ni allemand | écarté, langues |
| [Gemma 4 E2B](https://huggingface.co/google/gemma-4-E2B-it) | rédaction | Apache 2.0 selon sa fiche | [2,5 Go](https://huggingface.co/litert-community/gemma-4-E2B-it-litert-lm) | multilingue | page de licence non lue, trop lourd |
| [Fanar 1 9B](https://huggingface.co/QCRI/Fanar-1-9B-Instruct) | rédaction | Apache 2.0 | 17,6 Go non compressé | arabe, anglais | écarté, taille et langues |

## Recommandation

1. **Aucun modèle qui rédige.** Il peut inventer un sens, un hadith ou une règle. Une bonne licence n'y change rien. Noor continue à montrer des textes vérifiés.
2. **Éventuellement un petit modèle de recherche**, MiniLM ou E5. Il ne produit pas de phrase : il classe des passages existants. Il aiderait quand la personne n'emploie pas les mots exacts.
3. Les refus resteraient **avant** le modèle, et le résultat resterait « passages associés ».

MiniLM publie une version prévue pour les processeurs de téléphone ; celle de 118 Mo vue pour E5 vise les ordinateurs. Ce modèle ajouterait environ 118 Mo, à télécharger seulement si l'utilisateur le demande. Il pourrait aussi rapprocher à tort deux passages : c'est le risque principal.

## Essai en laboratoire avant toute décision

- Hors de l'application, sur ordinateur puis sur le S25.
- Questions neutres et délicates dans les cinq langues, écrites par des relecteurs natifs.
- Comparaison avec la recherche actuelle. Refus obligatoire si le meilleur passage n'est pas nettement lié.
- Conditions d'abandon : un passage affiché pour une question délicate, une langue nettement plus faible, ou un téléphone ralenti.
