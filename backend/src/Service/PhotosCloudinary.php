<?php

namespace App\Service;

use Cloudinary\Api\Upload\UploadApi;
use Cloudinary\Configuration\Configuration;
use Psr\Log\LoggerInterface;

/**
 * Envoi et suppression des photos chez Cloudinary.
 * Réunit ce qui était dans ImageController pour que la suppression d'une couleur
 * ou d'un produit puisse aussi effacer ses fichiers.
 */
class PhotosCloudinary
{
    public function __construct(
        private LoggerInterface $logger,
    ) {
    }

    /**
     * Envoie le fichier et renvoie son adresse publique (https).
     * Lève une exception si Cloudinary refuse ou ne répond pas.
     */
    public function envoyer(string $cheminFichier): string
    {
        Configuration::instance($_ENV['CLOUDINARY_URL']);
        $resultat = (new UploadApi())->upload($cheminFichier);

        return $resultat['secure_url'];
    }

    /**
     * Supprime le fichier chez Cloudinary. Ne lève jamais d'exception :
     * si Cloudinary est indisponible, le fichier reste stocké mais n'est plus affiché ; on le note.
     */
    public function supprimer(?string $url): void
    {
        $publicId = $this->publicIdDepuisUrl($url);
        if ($publicId === null) {
            return;
        }

        try {
            Configuration::instance($_ENV['CLOUDINARY_URL']);
            // invalidate : vide aussi le cache du CDN, sinon l'ancienne adresse marche encore un moment
            (new UploadApi())->destroy($publicId, ['invalidate' => true]);
        } catch (\Throwable $e) {
            $this->logger->warning('Suppression Cloudinary impossible', ['public_id' => $publicId, 'erreur' => $e->getMessage()]);
        }
    }

    /** https://res.cloudinary.com/<compte>/image/upload/v1712345678/abc123.jpg → abc123 */
    private function publicIdDepuisUrl(?string $url): ?string
    {
        if ($url !== null && preg_match('#/upload/(?:v\d+/)?(.+)\.[a-z0-9]+$#i', $url, $morceaux)) {
            return $morceaux[1];
        }

        return null;
    }
}