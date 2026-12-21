<?php

namespace App\Controller\Api;

use App\Entity\Image;
use App\Entity\Produit;
use Cloudinary\Api\Upload\UploadApi;
use Cloudinary\Configuration\Configuration;
use Doctrine\ORM\EntityManagerInterface;
use Psr\Log\LoggerInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

/**
 * Photos d'un produit, stockées sur Cloudinary.
 * Les routes commencent par /api/produits : security.yaml les réserve à ROLE_ADMIN.
 */
class ImageController
{
    #[Route('/api/produits/{id}/images', methods: ['POST'], requirements: ['id' => '\d+'])]
    public function uploadImage(int $id, Request $request, EntityManagerInterface $em): JsonResponse
    {
        $file = $request->files->get('image');

        // On regarde si le fichier est présent
        if ($file === null) {
            return new JsonResponse(['error' => 'Veuillez envoyer une image.'], 400);
        }

        // L'envoi s'est-il bien passé côté PHP ?
        if (!$file->isValid()) {
            return new JsonResponse(['error' => 'L’envoi de l’image a échoué.'], 400);
        }

        // Types d'image autorisés
        $typesAutorises = ['image/jpeg', 'image/png', 'image/webp'];
        if (!in_array($file->getMimeType(), $typesAutorises, true)) {
            return new JsonResponse(['error' => 'Formats acceptés : JPEG, PNG ou WebP.'], 400);
        }

        // Limitation de la taille
        if ($file->getSize() > 2 * 1024 * 1024) {
            return new JsonResponse(['error' => 'L\'image ne doit pas dépasser 2 Mo.'], 400);
        }

        // On cherche si le produit existe
        $produit = $em->getRepository(Produit::class)->find($id);
        if ($produit === null) {
            return new JsonResponse(['error' => 'Produit introuvable.'], 404);
        }

        Configuration::instance($_ENV['CLOUDINARY_URL']);

        try {
            $result = (new UploadApi())->upload($file->getPathname());
        } catch (\Throwable) {
            return new JsonResponse(['error' => 'Envoi de l’image impossible, réessaie plus tard.'], 502);
        }

        $image = new Image();
        $image->setUrlImage($result['secure_url']);
        $image->setProduit($produit);

        $em->persist($image);
        $em->flush();

        // Même forme que les images renvoyées avec le produit : le front l'ajoute directement à sa liste
        return new JsonResponse([
            'id'       => $image->getId(),
            'urlImage' => $image->getUrlImage(),
        ], 201);
    }

    #[Route('/api/produits/{id}/images/{idImage}', methods: ['DELETE'], requirements: ['id' => '\d+', 'idImage' => '\d+'])]
    public function supprimerImage(int $id, int $idImage, EntityManagerInterface $em, LoggerInterface $logger): JsonResponse
    {
        $image = $em->getRepository(Image::class)->find($idImage);

        // L'image doit exister ET appartenir à ce produit
        if ($image === null || $image->getProduit()->getId() !== $id) {
            return new JsonResponse(['error' => 'Image introuvable.'], 404);
        }

        // Suppression chez Cloudinary : on retrouve l'identifiant (public_id) dans l'adresse.
        // https://res.cloudinary.com/<compte>/image/upload/v1712345678/abc123.jpg → abc123
        $publicId = $this->publicIdDepuisUrl($image->getUrlImage());
        if ($publicId !== null) {
            try {
                Configuration::instance($_ENV['CLOUDINARY_URL']);
                (new UploadApi())->destroy($publicId);
            } catch (\Throwable $e) {
                // Cloudinary indisponible : la photo n'est plus affichée sur le site, mais elle
                // reste stockée chez Cloudinary. On le note dans les journaux et on continue.
                $logger->warning('Suppression Cloudinary impossible', ['public_id' => $publicId, 'erreur' => $e->getMessage()]);
            }
        }

        $em->remove($image);
        $em->flush();

        return new JsonResponse(null, 204);
    }

    private function publicIdDepuisUrl(?string $url): ?string
    {
        if ($url === null) {
            return null;
        }
        if (preg_match('#/upload/(?:v\d+/)?(.+)\.[a-z0-9]+$#i', $url, $morceaux)) {
            return $morceaux[1];
        }

        return null;
    }
}