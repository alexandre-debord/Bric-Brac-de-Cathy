<?php

namespace App\Controller\Api;

use App\Entity\Declinaison;
use App\Entity\Image;
use App\Entity\Produit;
use App\Service\PhotosCloudinary;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

/**
 * Photos d'une couleur (déclinaison) d'un produit, et choix de la photo principale.
 * Les routes commencent par /api/produits : security.yaml les réserve à ROLE_ADMIN.
 */
class ImageController
{
    private const TYPES_AUTORISES = ['image/jpeg', 'image/png', 'image/webp'];
    private const TAILLE_MAX = 2 * 1024 * 1024; // 2 Mo

    public function __construct(
        private EntityManagerInterface $em,
        private PhotosCloudinary $photos,
    ) {
    }

    #[Route('/api/produits/{idProduit}/declinaisons/{idDeclinaison}/images', methods: ['POST'], requirements: ['idProduit' => '\d+', 'idDeclinaison' => '\d+'])]
    public function ajouter(int $idProduit, int $idDeclinaison, Request $request): JsonResponse
    {
        $declinaison = $this->trouverDeclinaison($idProduit, $idDeclinaison);
        if ($declinaison === null) {
            return new JsonResponse(['error' => 'Couleur introuvable.'], 404);
        }

        $fichier = $request->files->get('image');
        if ($fichier === null) {
            return new JsonResponse(['error' => 'Veuillez envoyer une image.'], 400);
        }
        if (!$fichier->isValid()) {
            return new JsonResponse(['error' => 'L’envoi de l’image a échoué.'], 400);
        }
        // getMimeType lit le contenu du fichier, pas son nom : un .exe renommé en .jpg est refusé
        if (!in_array($fichier->getMimeType(), self::TYPES_AUTORISES, true)) {
            return new JsonResponse(['error' => 'Formats acceptés : JPEG, PNG ou WebP.'], 400);
        }
        if ($fichier->getSize() > self::TAILLE_MAX) {
            return new JsonResponse(['error' => 'L\'image ne doit pas dépasser 2 Mo.'], 400);
        }

        try {
            $url = $this->photos->envoyer($fichier->getPathname());
        } catch (\Throwable) {
            return new JsonResponse(['error' => 'Envoi de l’image impossible, réessaie plus tard.'], 502);
        }

        $image = new Image();
        $image->setUrlImage($url);
        $image->setDeclinaison($declinaison);
        $this->em->persist($image);
        $this->em->flush();

        // Même forme que les images renvoyées avec le produit : le front l'ajoute directement à sa liste
        return new JsonResponse(['id' => $image->getId(), 'urlImage' => $image->getUrlImage()], 201);
    }

    #[Route('/api/produits/{idProduit}/declinaisons/{idDeclinaison}/images/{idImage}', methods: ['DELETE'], requirements: ['idProduit' => '\d+', 'idDeclinaison' => '\d+', 'idImage' => '\d+'])]
    public function supprimer(int $idProduit, int $idDeclinaison, int $idImage): JsonResponse
    {
        $declinaison = $this->trouverDeclinaison($idProduit, $idDeclinaison);
        $image = $this->em->getRepository(Image::class)->find($idImage);

        // L'image doit exister ET appartenir à cette couleur de ce produit
        if ($declinaison === null || $image === null || $image->getDeclinaison() !== $declinaison) {
            return new JsonResponse(['error' => 'Image introuvable.'], 404);
        }

        // Si c'était la photo principale, le produit n'en a plus (le catalogue prendra la photo de secours)
        $produit = $declinaison->getProduit();
        if ($produit->getImagePrincipale() === $image) {
            $produit->setImagePrincipale(null);
        }

        $url = $image->getUrlImage();
        $this->em->remove($image);
        $this->em->flush();

        // Après la base : si Cloudinary échoue, la photo n'est de toute façon plus affichée
        $this->photos->supprimer($url);

        return new JsonResponse(null, 204);
    }

    /**
     * Choisit la photo affichée dans le catalogue. Corps : {"id_image": 12}, ou {"id_image": null}
     * pour revenir au choix automatique.
     */
    #[Route('/api/produits/{idProduit}/image-principale', methods: ['PATCH'], requirements: ['idProduit' => '\d+'])]
    public function choisirPrincipale(int $idProduit, Request $request): JsonResponse
    {
        $produit = $this->em->getRepository(Produit::class)->find($idProduit);
        if ($produit === null) {
            return new JsonResponse(['error' => 'Produit introuvable.'], 404);
        }

        $data = json_decode($request->getContent(), true);
        if (!is_array($data) || !array_key_exists('id_image', $data) || !(is_int($data['id_image']) || $data['id_image'] === null)) {
            return new JsonResponse(['error' => 'Envoyez {"id_image": <nombre>} ou {"id_image": null}.'], 400);
        }

        $image = null;
        if ($data['id_image'] !== null) {
            $image = $this->em->getRepository(Image::class)->find($data['id_image']);
            // Uniquement une photo d'une des couleurs DE CE produit
            if ($image === null || $image->getDeclinaison()->getProduit() !== $produit) {
                return new JsonResponse(['error' => 'Cette photo n’appartient pas à ce produit.'], 404);
            }
        }

        $produit->setImagePrincipale($image);
        $this->em->flush();

        return new JsonResponse([
            'idImagePrincipale'  => $produit->getIdImagePrincipale(),
            'urlImagePrincipale' => $produit->getUrlImagePrincipale(),
        ], 200);
    }

    /** La couleur n° $idDeclinaison, seulement si elle appartient au produit n° $idProduit */
    private function trouverDeclinaison(int $idProduit, int $idDeclinaison): ?Declinaison
    {
        $declinaison = $this->em->getRepository(Declinaison::class)->find($idDeclinaison);

        return ($declinaison !== null && $declinaison->getProduit()->getId() === $idProduit) ? $declinaison : null;
    }
}