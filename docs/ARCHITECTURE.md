# Architecture One Life V1

One Life est une PWA local-first : l’interface écrit d’abord dans IndexedDB, puis synchronise avec Supabase quand le réseau et le compte le permettent.

## Flux principal

1. L’utilisateur crée, termine ou reporte une action.
2. L’application écrit dans IndexedDB.
3. Une opération est ajoutée à la file `outbox` avec un identifiant unique.
4. Au retour du réseau, `sync_push` envoie les opérations à la fonction `one-action`.
5. Le serveur vérifie l’utilisateur, valide les données, applique l’opération une seule fois grâce à `sync_ops`.
6. `sync_pull` récupère les changements du seul utilisateur connecté.
7. En cas de conflit, une copie locale est conservée ; aucune perte silencieuse.

## Environnements

- Local : développement et tests, données fictives.
- Supabase test : comptes fictifs, RLS testée avec deux utilisateurs.
- Production : seulement après validation explicite.

## Limites iPhone

Les rappels Web Push exigent l’ajout à l’écran d’accueil et l’autorisation des notifications. Sans notifications, l’application affiche des rappels internes.
