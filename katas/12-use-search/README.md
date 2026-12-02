# Kata 12 · useSearch : recherche dans le catalogue sans réponses mélangées

**Niveau 4/5** · ~25 min · React · Contexte : barre de recherche d'une boutique en ligne

## Objectif

Un·e collègue a écrit ce hook. En prod : une requête par lettre tapée, et parfois les résultats de « velo » s'affichent alors qu'on a tapé « velo electrique ». **Corrige `useSearch(query, search, delay)`.**

```jsx
const { status, results, error } = useSearch(query, searchProducts, 300);
// search(query, signal) → Promise<Product[]>
```

| `status` | Quand |
|---|---|
| `'idle'` | requête vide |
| `'loading'` | l'appel est parti |
| `'success'` | `results` contient la réponse de la **dernière** requête |
| `'error'` | la dernière requête a échoué, `error` contient l'`Error` |

## Schéma

```
frappe   v   ve   velo                  velo electrique
         │   │    │                     │
debounce └───┴────┴── 300 ms ──► search("velo", signal1)
                                        │ cleanup : abort(signal1)
                                        └── 300 ms ──► search("velo electrique", signal2)
réponse "velo" (en retard)  ──► ignorée (signal1.aborted)
réponse "velo electrique"   ──► affichée
```

```mermaid
sequenceDiagram
    participant U as utilisatrice
    participant H as useSearch
    participant S as serveur
    U->>H: "velo"
    H->>S: search("velo", signal1)
    U->>H: "velo electrique"
    H--xS: abort(signal1)
    H->>S: search("velo electrique", signal2)
    S-->>H: réponse "velo electrique" → affichée
    S-->>H: réponse "velo" (tard) → ignorée
```

## Analogie

Tu commandes au comptoir, puis tu changes d'avis. Tu annules le premier ticket. Si le premier plat arrive quand même, le serveur le rapporte en cuisine : il ne le pose pas sur ta table.

## À construire

Dans `starter.jsx` :

- [ ] Requête vide (ou que des espaces) → pas d'appel, `status: 'idle'`, `results: []`
- [ ] Frappe rapide → **un** appel, avec la dernière requête **sans espaces autour**, après `delay` ms
- [ ] `'loading'` pendant l'appel, puis `'success'` + `results`
- [ ] Échec → `'error'` + `error`
- [ ] Nouvelle requête → la précédente reçoit `signal.aborted === true`, et sa réponse tardive est ignorée
- [ ] Démontage → l'appel en cours est annulé

## Indices

<details>
<summary>Indice 1 : un effet = un timer + un AbortController</summary>

```jsx
useEffect(() => {
  const controller = new AbortController();
  const timer = setTimeout(() => { /* appeler search(trimmed, controller.signal) */ }, delay);
  return () => { clearTimeout(timer); controller.abort(); };
}, [query, delay]);
```

Le cleanup s'exécute avant l'effet suivant **et** au démontage : il couvre deux cases d'un coup.
</details>

<details>
<summary>Indice 2 : ignorer une réponse annulée</summary>

Dans `.then` et `.catch` : `if (controller.signal.aborted) return;`. Le `controller` vient de la closure de **cet** effet.
</details>

<details>
<summary>Indice 3 : `search` qui change à chaque rendu</summary>

Le parent passe souvent `(q, s) => api.search(q, s)`. Ne le mets pas dans les deps : garde-le dans une ref mise à jour par un `useEffect` sans deps.
</details>

## Erreurs fréquentes

**Seulement `abort()`, sans vérifier `aborted`.** Un faux `fetch` (ou un serveur qui ignore le signal) répond quand même. Il faut les deux.

**Vider `results` pendant le chargement.** La liste clignote à chaque lettre. Garde les anciens résultats jusqu'à la nouvelle réponse.

**`setState` après le démontage.** Avec le cleanup qui annule, la réponse est ignorée : rien à faire de plus.
