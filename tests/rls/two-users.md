# Test RLS avec deux utilisateurs

À exécuter seulement sur un projet Supabase de test, avec des comptes fictifs.

1. Créer l’utilisateur A et l’utilisateur B.
2. A crée un objectif, une action et un bilan.
3. B se connecte et lit `goals`, `actions`, `daily_reviews`.
4. Résultat attendu : B ne voit aucune ligne de A.
5. B tente de modifier une ligne de A par son `id`.
6. Résultat attendu : modification refusée ou 0 ligne modifiée.
7. Un appel anonyme aux tables personnelles doit être refusé.
8. L’export du compte A ne contient que les données de A.
