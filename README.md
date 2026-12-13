# One Life

**Une vie, une action à la fois.**

One Life aide à avancer chaque jour avec une seule action claire : choisir l’action du jour, la terminer ou la reporter sans culpabilité, suivre un objectif de 30 jours, puis faire un bilan du soir en moins d’une minute.

## État du projet

Lot 1 : base PWA local-first + structure Supabase corrigée, préparée sur branche séparée. Aucun déploiement public n’est inclus dans ce lot.

Budget : **0 €**. Solutions retenues : Vite/React/TypeScript, Dexie/IndexedDB, Supabase Free, Cloudflare Pages Free pour plus tard, Brevo Free pour les emails de compte, Turnstile Free. Neon est exclu.

## Développement local

```bash
npm ci
npm run dev
```

Vérifications :

```bash
npm run check
npm run test:e2e
```

Les icônes PNG sont générées depuis `public/icons/icon.svg` par `npm run icons`. Elles ne sont pas versionnées afin de garder le dépôt léger ; la CI les génère avant le build.

## Supabase

La structure attendue est :

```text
supabase/
├── config.toml
├── migrations/
└── functions/
    ├── _shared/
    ├── one-action/
    └── send-reminders/
```

L’ancien fichier imbriqué `supabase/functions/one-action/index.tssupabase/functions/one-action/index.ts` est conservé dans ce lot. Son nettoyage demandera un accord séparé après validation de la nouvelle fonction.

Ne jamais committer de secret. `.env.example` ne contient que des noms de variables. Les clés de service restent côté serveur Supabase.

## Sécurité

- Données personnelles protégées par Row Level Security.
- Le client ne choisit jamais le `user_id` accepté par le serveur.
- CORS restreint aux origines autorisées.
- Aucune donnée réelle dans les tests.
- Aucune suppression définitive dans l’interface : archivage et restauration.

## Déploiement

Aucun déploiement automatique. Publication seulement après validation explicite de Broklin.
