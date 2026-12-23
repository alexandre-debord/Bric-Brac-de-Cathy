<?php

namespace App\Controller\Api;

use App\Entity\Couleur;
use App\Entity\Declinaison;
use App\Entity\LigneDeCommande;
use App\Entity\PanierLigne;
use App\Entity\Produit;
use App\Service\PhotosCloudinary;
use Doctrine\DBAL\Exception\UniqueConstraintViolationException;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

/**
 * Déclinaisons d'un produit (couleur, prix, stock), pour l'espace admin.
 * Les routes commencent par /api/produits : security.yaml les réserve à
 * ROLE_ADMIN pour toute méthode autre que GET.
 */
class DeclinaisonController
{
    private const PRIX_MAX = 99999.99;
    private const STOCK_MAX = 9999;
    private const COULEUR_MAX = 50; // length de choix_couleur dans Couleur.php

    public function __construct(
        private EntityManagerInterface $em,
        private PhotosCloudinary $photos,
    ) {}

    #[Route('/api/produits/{idProduit}/declinaisons', methods: ['POST'], requirements: ['idProduit' => '\d+'])]
    public function creer(int $idProduit, Request $request): JsonResponse
    {
        $produit = $this->em->getRepository(Produit::class)->find($idProduit);
        if ($produit === null) {
            return new JsonResponse(['error' => 'Produit introuvable.'], 404);
        }

        $data = json_decode($request->getContent(), true);
        if (!is_array($data)) {
            return new JsonResponse(['error' => 'Corps de requête JSON invalide.'], 400);
        }

        $erreurs = [];
        $nomCouleur = $this->lireCouleur($data['couleur'] ?? null, $erreurs);
        $prix = $this->lirePrix($data['prix'] ?? null, $erreurs);
        $stock = $this->lireStock($data['stock'] ?? null, $erreurs);
        if ($erreurs !== []) {
            return new JsonResponse(['errors' => $erreurs], 400);
        }

        $couleur = $this->trouverOuCreerCouleur($nomCouleur);

        // Une seule déclinaison par couleur pour un même produit
        if ($couleur->getId() !== null) {
            $existante = $this->em->getRepository(Declinaison::class)->findOneBy([
                'produit' => $produit,
                'couleur' => $couleur,
            ]);
            if ($existante !== null) {
                return new JsonResponse(['errors' => ['couleur' => ['Cette couleur existe déjà pour ce produit.']]], 409);
            }
        }

        $declinaison = new Declinaison();
        $declinaison->setProduit($produit);
        $declinaison->setCouleur($couleur);
        $declinaison->setPrix($prix);
        $declinaison->setStock($stock);
        $this->em->persist($declinaison);

        try {
            $this->em->flush();
        } catch (UniqueConstraintViolationException) {
            // Filet de sécurité : la contrainte unique de la base a tranché
            return new JsonResponse(['errors' => ['couleur' => ['Cette couleur existe déjà pour ce produit.']]], 409);
        }

        return new JsonResponse($this->declinaisonEnTableau($declinaison), 201);
    }

    #[Route('/api/produits/{idProduit}/declinaisons/{id}', methods: ['PATCH'], requirements: ['idProduit' => '\d+', 'id' => '\d+'])]
    public function modifier(int $idProduit, int $id, Request $request): JsonResponse
    {
        $declinaison = $this->trouver($idProduit, $id);
        if ($declinaison === null) {
            return new JsonResponse(['error' => 'Déclinaison introuvable.'], 404);
        }

        $data = json_decode($request->getContent(), true);
        if (!is_array($data)) {
            return new JsonResponse(['error' => 'Corps de requête JSON invalide.'], 400);
        }

        // La couleur ne se modifie pas : on supprime la déclinaison et on en crée une autre
        if (!array_key_exists('prix', $data) && !array_key_exists('stock', $data)) {
            return new JsonResponse(['error' => 'Rien à modifier : envoyez prix et/ou stock.'], 400);
        }

        $erreurs = [];
        $prix = array_key_exists('prix', $data) ? $this->lirePrix($data['prix'], $erreurs) : null;
        $stock = array_key_exists('stock', $data) ? $this->lireStock($data['stock'], $erreurs) : null;
        if ($erreurs !== []) {
            return new JsonResponse(['errors' => $erreurs], 400);
        }

        if ($prix !== null) {
            $declinaison->setPrix($prix);
        }
        if ($stock !== null) {
            $declinaison->setStock($stock);
        }
        $this->em->flush();

        return new JsonResponse($this->declinaisonEnTableau($declinaison), 200);
    }

    #[Route('/api/produits/{idProduit}/declinaisons/{id}', methods: ['DELETE'], requirements: ['idProduit' => '\d+', 'id' => '\d+'])]
    public function supprimer(int $idProduit, int $id): JsonResponse
    {
        $declinaison = $this->trouver($idProduit, $id);
        if ($declinaison === null) {
            return new JsonResponse(['error' => 'Déclinaison introuvable.'], 404);
        }

        // Déjà vendue : on la garde pour l'historique des commandes (même règle que les produits)
        $vendue = $this->em->getRepository(LigneDeCommande::class)->findOneBy(['declinaison' => $declinaison]);
        if ($vendue !== null) {
            return new JsonResponse([
                'error' => 'Cette couleur a déjà été vendue : mettez son stock à 0 pour ne plus la proposer.',
            ], 409);
        }

        // Elle disparaît aussi des paniers où elle se trouvait
        foreach ($this->em->getRepository(PanierLigne::class)->findBy(['declinaison' => $declinaison]) as $ligne) {
            $this->em->remove($ligne);
        }

        // Si la photo principale du produit est une photo de cette couleur, le produit n'en a plus
        $produit = $declinaison->getProduit();
        if ($produit->getImagePrincipale()?->getDeclinaison() === $declinaison) {
            $produit->setImagePrincipale(null);
            $this->em->flush();
        }

        $urls = array_map(fn ($image) => $image->getUrlImage(), $declinaison->getImages()->toArray());

        $this->em->remove($declinaison); // ses photos partent avec (cascade)
        $this->em->flush();

        // Après la base : les fichiers chez Cloudinary
        foreach ($urls as $url) {
            $this->photos->supprimer($url);
        }

        return new JsonResponse(null, 204);
    }

    /** La déclinaison n° $id, seulement si elle appartient bien au produit n° $idProduit */
    private function trouver(int $idProduit, int $id): ?Declinaison
    {
        $declinaison = $this->em->getRepository(Declinaison::class)->find($id);

        return ($declinaison !== null && $declinaison->getProduit()->getId() === $idProduit) ? $declinaison : null;
    }

    private function lireCouleur(mixed $valeur, array &$erreurs): ?string
    {
        if (!is_string($valeur) || trim($valeur) === '') {
            $erreurs['couleur'][] = 'La couleur est obligatoire.';
            return null;
        }
        $nom = trim($valeur);
        if (mb_strlen($nom) > self::COULEUR_MAX) {
            $erreurs['couleur'][] = sprintf('%d caractères maximum.', self::COULEUR_MAX);
            return null;
        }

        return $nom;
    }

    /** Accepte 12, 12.5, "12,50" ; renvoie "12.50" (format de la colonne DECIMAL) */
    private function lirePrix(mixed $valeur, array &$erreurs): ?string
    {
        $texte = is_int($valeur) || is_float($valeur) ? (string) $valeur : (is_string($valeur) ? trim($valeur) : '');
        $texte = str_replace(',', '.', $texte);

        if (!preg_match('/^\d{1,5}(\.\d{1,2})?$/', $texte)) {
            $erreurs['prix'][] = 'Prix invalide (exemple : 12,50).';
            return null;
        }
        $nombre = (float) $texte;
        if ($nombre <= 0 || $nombre > self::PRIX_MAX) {
            $erreurs['prix'][] = 'Le prix doit être supérieur à 0.';
            return null;
        }

        return number_format($nombre, 2, '.', '');
    }

    private function lireStock(mixed $valeur, array &$erreurs): ?int
    {
        if (!is_int($valeur) || $valeur < 0 || $valeur > self::STOCK_MAX) {
            $erreurs['stock'][] = sprintf('Le stock doit être un nombre entier entre 0 et %d.', self::STOCK_MAX);
            return null;
        }

        return $valeur;
    }

    /** Réutilise la couleur si elle existe déjà (sans tenir compte des majuscules), sinon la crée */
    private function trouverOuCreerCouleur(string $nom): Couleur
    {
        $existante = $this->em->getRepository(Couleur::class)->createQueryBuilder('c')
            ->where('LOWER(c.choixCouleur) = LOWER(:nom)')
            ->setParameter('nom', $nom)
            ->setMaxResults(1)
            ->getQuery()
            ->getOneOrNullResult();

        if ($existante !== null) {
            return $existante;
        }

        $couleur = new Couleur();
        $couleur->setChoixCouleur(mb_strtoupper(mb_substr($nom, 0, 1)) . mb_substr($nom, 1));
        $this->em->persist($couleur);

        return $couleur;
    }

    private function declinaisonEnTableau(Declinaison $d): array
    {
        return [
            'id'      => $d->getId(),
            'prix'    => $d->getPrix(),
            'stock'   => $d->getStock(),
            'couleur' => [
                'id'           => $d->getCouleur()->getId(),
                'choixCouleur' => $d->getCouleur()->getChoixCouleur(),
            ],
            // Même forme que dans l'API produit
            'images'  => array_map(
                fn ($image) => ['id' => $image->getId(), 'urlImage' => $image->getUrlImage()],
                $d->getImages()->toArray()
            ),
        ];
    }
}