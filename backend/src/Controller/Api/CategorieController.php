<?php

namespace App\Controller\Api;

use App\Entity\Categorie;
use Doctrine\DBAL\Exception\ForeignKeyConstraintViolationException;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

class CategorieController
{
    // Limites = la "length" des colonnes dans Categorie.php
    private const NOM_MAX = 20;
    private const DESCRIPTION_MAX = 50;

    public function __construct(
        private EntityManagerInterface $em,
    ) {}

    #[Route('/api/categories', methods: ['GET'])]
    public function list(Request $request): JsonResponse
    {
        $page = max(1, (int) $request->query->get('page', 1));
        $limit = max(1, (int) $request->query->get('limit', 10));
        $offset = ($page - 1) * $limit;

        $repository = $this->em->getRepository(Categorie::class);
        $categories = $repository->findBy([], null, $limit, $offset);
        $total = $repository->count([]);

        return new JsonResponse([
            'total' => $total,
            'page'  => $page,
            'limit' => $limit,
            'data'  => array_map(fn (Categorie $c) => $this->categorieEnTableau($c), $categories),
        ]);
    }

    #[Route('/api/categories', methods: ['POST'])]
    public function creer(Request $request): JsonResponse
    {
        $data = json_decode($request->getContent(), true);
        if (!is_array($data)) {
            return new JsonResponse(['error' => 'Corps de requête JSON invalide.'], 400);
        }

        $erreurs = $this->valider($data);
        if ($erreurs !== []) {
            return new JsonResponse(['errors' => $erreurs], 400);
        }

        $nom = trim($data['nomCategorie']);
        if ($this->nomDejaPris($nom)) {
            return new JsonResponse(['errors' => ['nomCategorie' => ['Cette catégorie existe déjà.']]], 409);
        }

        $categorie = new Categorie();
        $this->remplir($categorie, $data);

        $this->em->persist($categorie);
        $this->em->flush();

        return new JsonResponse($this->categorieEnTableau($categorie), 201);
    }

    #[Route('/api/categories/{id}', methods: ['PUT'], requirements: ['id' => '\d+'])]
    public function modifier(int $id, Request $request): JsonResponse
    {
        $data = json_decode($request->getContent(), true);
        if (!is_array($data)) {
            return new JsonResponse(['error' => 'Corps de requête JSON invalide.'], 400);
        }

        $categorie = $this->em->getRepository(Categorie::class)->find($id);
        if ($categorie === null) {
            return new JsonResponse(['error' => 'Catégorie introuvable.'], 404);
        }

        $erreurs = $this->valider($data);
        if ($erreurs !== []) {
            return new JsonResponse(['errors' => $erreurs], 400);
        }

        $nom = trim($data['nomCategorie']);
        if ($this->nomDejaPris($nom, $id)) {
            return new JsonResponse(['errors' => ['nomCategorie' => ['Cette catégorie existe déjà.']]], 409);
        }

        $this->remplir($categorie, $data);
        $this->em->flush();

        return new JsonResponse($this->categorieEnTableau($categorie), 200);
    }

    #[Route('/api/categories/{id}', methods: ['DELETE'], requirements: ['id' => '\d+'])]
    public function supprimer(int $id): JsonResponse
    {
        $categorie = $this->em->getRepository(Categorie::class)->find($id);
        if ($categorie === null) {
            return new JsonResponse(['error' => 'Catégorie introuvable.'], 404);
        }

        // Compte en SQL direct : le filtre Doctrine qui cache les produits
        // inactifs ne s'applique pas ici, donc on compte TOUS les produits.
        $nbProduits = (int) $this->em->getConnection()->fetchOne(
            'SELECT COUNT(*) FROM PRODUIT WHERE id_categorie = :id',
            ['id' => $id]
        );
        if ($nbProduits > 0) {
            return new JsonResponse([
                'error' => sprintf(
                    'Cette catégorie contient %d produit(s) : déplacez-les avant de la supprimer.',
                    $nbProduits
                ),
            ], 409);
        }

        $this->em->remove($categorie);
        try {
            $this->em->flush();
        } catch (ForeignKeyConstraintViolationException) {
            // Filet de sécurité : un produit ajouté entre le comptage et la suppression
            return new JsonResponse(['error' => 'Cette catégorie contient des produits.'], 409);
        }

        return new JsonResponse(null, 204);
    }

    /** Renvoie les erreurs par champ, ou un tableau vide si tout est correct. */
    private function valider(array $data): array
    {
        $erreurs = [];

        $nom = $data['nomCategorie'] ?? null;
        if (!is_string($nom) || trim($nom) === '') {
            $erreurs['nomCategorie'][] = 'Le nom est obligatoire.';
        } elseif (mb_strlen(trim($nom)) > self::NOM_MAX) {
            $erreurs['nomCategorie'][] = sprintf('%d caractères maximum.', self::NOM_MAX);
        }

        $description = $data['description'] ?? null;
        if ($description !== null && !is_string($description)) {
            $erreurs['description'][] = 'Le format de la description est invalide.';
        } elseif (is_string($description) && mb_strlen(trim($description)) > self::DESCRIPTION_MAX) {
            $erreurs['description'][] = sprintf('%d caractères maximum.', self::DESCRIPTION_MAX);
        }

        return $erreurs;
    }

    /** Vrai si une AUTRE catégorie porte déjà ce nom. */
    private function nomDejaPris(string $nom, ?int $idActuel = null): bool
    {
        $existante = $this->em->getRepository(Categorie::class)->findOneBy(['nomCategorie' => $nom]);

        return $existante !== null && $existante->getId() !== $idActuel;
    }

    private function remplir(Categorie $categorie, array $data): void
    {
        $categorie->setNomCategorie(trim($data['nomCategorie']));

        $description = isset($data['description']) ? trim($data['description']) : '';
        $categorie->setDescription($description === '' ? null : $description);
    }

    private function categorieEnTableau(Categorie $c): array
    {
        return [
            'id'           => $c->getId(),
            'nomCategorie' => $c->getNomCategorie(),
            'description'  => $c->getDescription(),
        ];
    }
}