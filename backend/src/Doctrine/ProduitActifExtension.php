<?php

namespace App\Doctrine;

use ApiPlatform\Doctrine\Orm\Extension\QueryCollectionExtensionInterface;
use ApiPlatform\Doctrine\Orm\Extension\QueryItemExtensionInterface;
use ApiPlatform\Doctrine\Orm\Util\QueryNameGeneratorInterface;
use ApiPlatform\Metadata\Operation;
use App\Entity\Produit;
use Doctrine\ORM\QueryBuilder;
use Symfony\Bundle\SecurityBundle\Security;

final class ProduitActifExtension implements QueryCollectionExtensionInterface, QueryItemExtensionInterface
{
    public function __construct(private Security $security)
    {
    }

    // Appelée par API Platform pour GET /api/produits
    public function applyToCollection(QueryBuilder $queryBuilder, QueryNameGeneratorInterface $queryNameGenerator, string $resourceClass, ?Operation $operation = null, array $context = []): void
    {
        $this->filtrerActifs($queryBuilder, $resourceClass);
    }

    // Appelée par API Platform pour GET /api/produits/{id}
    public function applyToItem(QueryBuilder $queryBuilder, QueryNameGeneratorInterface $queryNameGenerator, string $resourceClass, array $identifiers, ?Operation $operation = null, array $context = []): void
    {
        $this->filtrerActifs($queryBuilder, $resourceClass);
    }

    private function filtrerActifs(QueryBuilder $queryBuilder, string $resourceClass): void
    {
        // 1. L'extension est appelée pour toutes les ressources : on ne touche qu'aux produits
        if ($resourceClass !== Produit::class) {
            return;
        }

        // 2. L'admin voit tout, y compris les produits désactivés
        if ($this->security->isGranted('ROLE_ADMIN')) {
            return;
        }

        // 3. Tous les autres (visiteurs, clients) : uniquement les produits actifs
        $alias = $queryBuilder->getRootAliases()[0];
        $queryBuilder
            ->andWhere(sprintf('%s.actif = :actif', $alias))
            ->setParameter('actif', true);
    }
}