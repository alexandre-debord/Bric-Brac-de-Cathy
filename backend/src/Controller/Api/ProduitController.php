<?php

namespace App\Controller\Api;

use App\Entity\Produit;
use App\Entity\Categorie;
use App\Entity\LigneDeCommande;
use App\Entity\PanierLigne;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Validator\Validator\ValidatorInterface;

class ProduitController
{
    #[Route('/api/produits', methods: ['POST'])]
    public function produit(Request $request, EntityManagerInterface $em, ValidatorInterface $validator): JsonResponse
    {
        // Étape 1 : JSON invalide → 400
        $data = json_decode($request->getContent(), true);
        if (!is_array($data)) {
            return new JsonResponse(['error' => 'Corps de requête JSON invalide.'], 400);
        }

        $produit = new Produit();
        $produit->setCreationProduit(new \DateTimeImmutable());

        // Appels des étapes 2 à 4 factorisées
        $erreur = $this->remplirEtValider($produit, $data, $em, $validator);
        if ($erreur !== null) {
            return $erreur;
        }

        // Étape 5 : persist, flush, puis 201 avec l'id explicite
        $em->persist($produit);
        $em->flush();

        return new JsonResponse([
            'id' => $produit->getId()
        ], 201);
    }

    #[Route('/api/produits/{id}', methods: ['PUT'], requirements: ['id' => '\d+'])]
    public function updateProduit(int $id, Request $request, EntityManagerInterface $em, ValidatorInterface $validator): JsonResponse
    {
        // 1. Contrôle du JSON
        $data = json_decode($request->getContent(), true);
        if (!is_array($data)) {
            return new JsonResponse(['error' => 'Corps de requête JSON invalide.'], 400);
        }

        // 2. Recherche du produit existant
        $produit = $em->getRepository(Produit::class)->find($id);
        if ($produit === null) {
            return new JsonResponse(['error' => 'Produit introuvable.'], 404);
        }

        // 3. Appel de la validation et du remplissage partagé
        $erreur = $this->remplirEtValider($produit, $data, $em, $validator);
        if ($erreur !== null) {
            return $erreur;
        }

        // 4. Enregistrement (Seulement flush car Doctrine suit déjà l'entité)
        $em->flush();

        // 5. Retourne 200 avec l'id explicite
        return new JsonResponse([
            'id' => $produit->getId()
        ], 200);
    }

    #[Route('/api/produits/{id}', methods: ['DELETE'], requirements: ['id' => '\d+'])]
    public function deleteProduit(int $id, EntityManagerInterface $em): JsonResponse
    {
        // 1. Recherche du produit
        $produit = $em->getRepository(Produit::class)->find($id);
        if ($produit === null) {
            return new JsonResponse(['error' => 'Produit introuvable.'], 404);
        }

        // 2. Vérifier : le produit a-t-il déjà été vendu ?
        foreach ($produit->getDeclinaisons() as $declinaison) {
            $ligne = $em->getRepository(LigneDeCommande::class)->findOneBy(['declinaison' => $declinaison]);
            if ($ligne !== null) {
                return new JsonResponse(['error' => 'Ce produit a déjà été vendu : désactivez-le plutôt.'], 409);
            }
        }

        // 3. Nettoyer : retirer le produit des paniers
        foreach ($produit->getDeclinaisons() as $declinaison) {
            $lignesPanier = $em->getRepository(PanierLigne::class)->findBy(['declinaison' => $declinaison]);
            foreach ($lignesPanier as $lignePanier) {
                $em->remove($lignePanier);
            }
        }

        // 4. Suppression (déclinaisons et images supprimées par la cascade)
        $em->remove($produit);
        $em->flush();

        // 5. Supprimé, rien à renvoyer
        return new JsonResponse(null, 204);
    }

    /**
     * Vérifie les données, remplit le produit et le valide.
     * Renvoie une réponse d'erreur, ou null si tout est correct.
     */
    private function remplirEtValider(
        Produit $produit,
        array $data,
        EntityManagerInterface $em,
        ValidatorInterface $validator
    ): ?JsonResponse {
        // 1. Catégorie présente et entière, puis existante
        if (!isset($data['categorie']) || !is_int($data['categorie'])) {
            return new JsonResponse([
                'errors' => [
                    'categorie' => ['Choisissez une catégorie.']
                ]
            ], 400);
        }

        $categorie = $em->getRepository(Categorie::class)->find($data['categorie']);
        if ($categorie === null) {
            return new JsonResponse([
                'errors' => [
                    'categorie' => ['Catégorie inconnue.']
                ]
            ], 400);
        }

        // 2. NomDuProduit et description sont bien des textes (harmonisé avec [] =)
        $errorsType = [];
        if (isset($data['nomDuProduit']) && !is_string($data['nomDuProduit'])) {
            $errorsType['nomDuProduit'] = 'Le format du nom est invalide.';
        }
        if (isset($data['description']) && !is_string($data['description'])) {
            $errorsType['description'] = 'Le format de la description est invalide.';
        }

        if (count($errorsType) > 0) {
            return new JsonResponse(['errors' => $errorsType], 400);
        }

        // 3. Remplir le produit : nom, description, catégorie
        $produit->setNomDuProduit($data['nomDuProduit'] ?? '');
        $produit->setDescription($data['description'] ?? '');
        $produit->setCategorie($categorie);

        // 4. Valider l'entité via le Validator de Symfony
        $violations = $validator->validate($produit);
        if (count($violations) > 0) {
            $formattedErrors = [];
            foreach ($violations as $violation) {
                $formattedErrors[$violation->getPropertyPath()] = $violation->getMessage();
            }
            return new JsonResponse(['errors' => $formattedErrors], 400);
        }

        return null; // Tout est correct
    }


    #[Route('/api/produits/{id}/actif', methods: ['PATCH'], requirements: ['id' => '\d+'])]
    public function changerActif(int $id, Request $request, EntityManagerInterface $em): JsonResponse
    {
        // 1. Contrôle du JSON
        $data = json_decode($request->getContent(), true);
        if (!is_array($data)) {
            return new JsonResponse(['error' => 'Corps de requête JSON invalide.'], 400);
        }

        if (!isset($data['actif']) || !is_bool($data['actif'])) {
            return new JsonResponse([
                'errors' => [
                    'actif' => ['La valeur doit être vraie ou fausse.']
                ]
            ], 400);
        }

        // 2. Recherche du produit existant
        $produit = $em->getRepository(Produit::class)->find($id);
        if ($produit === null) {
            return new JsonResponse(['error' => 'Produit introuvable.'], 404);
        }

        $produit->setActif($data['actif']);
        $em->flush();



        // 5. Retourne 200 avec l'id explicite
        return new JsonResponse([
            'id' => $produit->getId(),
            'actif' => $produit->isActif()
        ], 200);
    }
}
