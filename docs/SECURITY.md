# Sécurité One Life

## Règles

- Aucun secret dans GitHub.
- Clé de service Supabase uniquement côté serveur.
- RLS activée sur toutes les tables personnelles.
- Le serveur ne fait jamais confiance à un `user_id` envoyé par le client.
- CORS limité aux origines autorisées.
- Validation stricte des entrées et limites de taille.
- Aucune donnée personnelle dans les journaux.
- Aucune suppression définitive dans l’interface : archivage et restauration.
- Export JSON disponible pour l’utilisateur.
- Sauvegarde/export avant migration importante.

## Avant données réelles

- Tester RLS avec deux utilisateurs.
- Tester les appels anonymes et JWT invalides.
- Lancer le scan de secrets.
- Vérifier les quotas Supabase Free et Brevo Free.
- Tester la restauration d’un export.
