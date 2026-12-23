<?php

namespace App\Controller\Api;

use App\Entity\Produit;
use App\Entity\Categorie;
use App\Entity\LigneDeCommande;
use App\Entity\PanierLigne;
use App\Service\PhotosCloudinary;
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
        //JSON invalide → 400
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

        //persist, flush, puis 201 avec l'id explicite
        $em->persist($produit);
        $em->flush();

        return new JsonResponse([
            'id' => $produit->getId()
        ], 201);
    }

    #[Route('/api/produits/{id}', methods: ['PUT'], requirements: ['id' => '\d+'])]
    public function updateProduit(int $id, Request $request, EntityManagerInterface $em, ValidatorInterface $validator): JsonResponse
    {
        //Contrôle du JSON
        $data = json_decode($request->getContent(), true);
        if (!is_array($data)) {
            return new JsonResponse(['error' => 'Corps de requête JSON invalide.'], 400);
        }

        //Recherche du produit existant
        $produit = $em->getRepository(Produit::class)->find($id);
        if ($produit === null) {
            return new JsonResponse(['error' => 'Produit introuvable.'], 404);
        }

        //Appel de la validation et du remplissage partagé
        $erreur = $this->remplirEtValider($produit, $data, $em, $validator);
        if ($erreur !== null) {
            return $erreur;
        }

        //Enregistrement (Seulement flush car Doctrine suit déjà l'entité)
        $em->flush();

        // Retourne 200 avec l'id explicite
        return new JsonResponse([
            'id' => $produit->getId()
        ], 200);
    }

    #[Route('/api/produits/{id}', methods: ['DELETE'], requirements: ['id' => '\d+'])]
    public function deleteProduit(int $id, EntityManagerInterface $em, PhotosCloudinary $photos): JsonResponse
    {
        //Recherche du produit
        $produit = $em->getRepository(Produit::class)->find($id);
        if ($produit === null) {
            return new JsonResponse(['error' => 'Produit introuvable.'], 404);
        }

        //Vérifier : le produit a-t-il déjà été vendu ?
        foreach ($produit->getDeclinaisons() as $declinaison) {
            $ligne = $em->getRepository(LigneDeCommande::class)->findOneBy(['declinaison' => $declinaison]);
            if ($ligne !== null) {
                return new JsonResponse(['error' => 'Ce produit a déjà été vendu : désactivez-le plutôt.'], 409);
            }
        }

        //Nettoyer : retirer le produit des paniers
        foreach ($produit->getDeclinaisons() as $declinaison) {
            $lignesPanier = $em->getRepository(PanierLigne::class)->findBy(['declinaison' => $declinaison]);
            foreach ($lignesPanier as $lignePanier) {
                $em->remove($lignePanier);
            }
        }

        // Les fichiers des photos chez Cloudinary (la base, elle, les supprime par la cascade)
        $urls = [];
        foreach ($produit->getDeclinaisons() as $declinaison) {
            foreach ($declinaison->getImages() as $image) {
                $urls[] = $image->getUrlImage();
            }
        }

        // PRODUIT pointe vers une IMAGE qui pointe vers une DECLINAISON qui pointe vers PRODUIT :
        // on casse la boucle d'abord, sinon l'ordre des DELETE est impossible à trouver.
        $produit->setImagePrincipale(null);
        $em->flush();

        //Suppression (déclinaisons et images supprimées par la cascade)
        $em->remove($produit);
        $em->flush();

        // Après la base : si Cloudinary échoue, le produit est quand même supprimé
        foreach ($urls as $url) {
            $photos->supprimer($url);
        }

        // 5. Supprimé, rien à renvoyer
        return new JsonResponse(null, 204);
    }


    private function remplirEtValider(
        Produit $produit,
        array $data,
        EntityManagerInterface $em,
        ValidatorInterface $validator
    ): ?JsonResponse {

        //Catégorie présente et entière, puis existante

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

        //NomDuProduit et description sont bien des textes (harmonisé avec [] =)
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

        //Remplir le produit : nom, description, catégorie
        $produit->setNomDuProduit($data['nomDuProduit'] ?? '');
        $produit->setDescription($data['description'] ?? '');
        $produit->setCategorie($categorie);

        //Valider l'entité via le Validator de Symfony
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
        //Contrôle du JSON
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

        // Recherche du produit existant
        $produit = $em->getRepository(Produit::class)->find($id);
        if ($produit === null) {
            return new JsonResponse(['error' => 'Produit introuvable.'], 404);
        }

        $produit->setActif($data['actif']);
        $em->flush();



        //Retourne 200 avec l'id explicite
        return new JsonResponse([
            'id' => $produit->getId(),
            'actif' => $produit->isActif()
        ], 200);
    }
}