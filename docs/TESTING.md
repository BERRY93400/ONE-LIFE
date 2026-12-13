# Tests One Life

## Commandes

```bash
npm ci
npm run typecheck
npm run lint
npm run test
npm run build
npm run test:e2e
deno test --allow-env supabase/functions
deno check supabase/functions/one-action/index.ts supabase/functions/send-reminders/index.ts
```

## Matrice minimale

- Démarrage guidé complet.
- Création, achèvement et report d’action.
- Bilan du soir.
- Parcours 30 jours et séries.
- Archivage et restauration.
- Export/import JSON.
- Rechargement et persistance locale.
- Hors ligne après premier chargement.
- Synchronisation sans doublon.
- Conflit sans perte.
- RLS : utilisateur A invisible pour utilisateur B.
- CORS et JWT invalides refusés.
- iPhone : installation écran d’accueil, ouverture depuis l’icône, rappels après autorisation.
