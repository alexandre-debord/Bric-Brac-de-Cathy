<?php

namespace App\Controller\Api;

use App\Entity\Adresse;
use App\Entity\User;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;

/**
 * Adresses du client connecté.
 *
 * Règle de l'historique : une adresse déjà utilisée par une commande n'est
 * jamais modifiée ni supprimée, sinon les anciennes commandes changeraient
 * d'adresse. On la désactive (actif = false) :
 *  - « supprimer » une adresse utilisée = la désactiver ;
 *  - « modifier » une adresse utilisée = la désactiver + créer une copie modifiée.
 * Même principe que le champ actif des produits.
 */
class AdresseController
{
    // Longueur max de chaque champ = la "length" de la colonne dans Adresse.php
    private const LONGUEURS_MAX = [
        'type'        => 50,
        'rue'         => 255,
        'ville'       => 50,
        'code_postal' => 5,
        'pays'        => 50,
    ];

    private const TYPES = ['livraison', 'facturation'];

    public function __construct(
        private EntityManagerInterface $em,
    ) {}

    #[Route('/api/adresses', methods: ['GET'])]
    public function lister(#[CurrentUser] User $user): JsonResponse
    {
        // Seulement les adresses actives : les désactivées ne servent plus qu'à l'historique
        $adresses = $this->em->getRepository(Adresse::class)->findBy(
            ['utilisateur' => $user, 'actif' => true],
            ['id' => 'ASC']
        );

        return new JsonResponse(array_map(fn (Adresse $a) => $this->adresseEnTableau($a), $adresses));
    }

    #[Route('/api/adresses', methods: ['POST'])]
    public function creer(#[CurrentUser] User $user, Request $request): JsonResponse
    {
        $data = json_decode($request->getContent(), true);
        $erreur = $this->valider($data);
        if ($erreur !== null) {
            return $erreur;
        }

        $adresse = new Adresse();
        $adresse->setUtilisateur($user);
        $this->remplir($adresse, $data);

        $this->em->persist($adresse);
        $this->em->flush();

        return new JsonResponse($this->adresseEnTableau($adresse), 201);
    }

    #[Route('/api/adresses/{id}', methods: ['PUT'], requirements: ['id' => '\d+'])]
    public function modifier(int $id, #[CurrentUser] User $user, Request $request): JsonResponse
    {
        $adresse = $this->trouver($id, $user);
        if ($adresse === null) {
            return new JsonResponse(['error' => 'Adresse introuvable.'], 404);
        }

        $data = json_decode($request->getContent(), true);
        $erreur = $this->valider($data);
        if ($erreur !== null) {
            return $erreur;
        }

        if ($this->estUtilisee($adresse)) {
            // Les commandes gardent l'ancienne : on la désactive et on crée une copie modifiée
            $adresse->setActif(false);

            $nouvelle = new Adresse();
            $nouvelle->setUtilisateur($user);
            $this->remplir($nouvelle, $data);
            $this->em->persist($nouvelle);
            $this->em->flush();

            // Le front reçoit un NOUVEL id : il remplace l'ancienne adresse par celle-ci
            return new JsonResponse($this->adresseEnTableau($nouvelle), 200);
        }

        $this->remplir($adresse, $data);
        $this->em->flush();

        return new JsonResponse($this->adresseEnTableau($adresse), 200);
    }

    #[Route('/api/adresses/{id}', methods: ['DELETE'], requirements: ['id' => '\d+'])]
    public function supprimer(int $id, #[CurrentUser] User $user): JsonResponse
    {
        $adresse = $this->trouver($id, $user);
        if ($adresse === null) {
            return new JsonResponse(['error' => 'Adresse introuvable.'], 404);
        }

        if ($this->estUtilisee($adresse)) {
            $adresse->setActif(false); // gardée pour l'historique des commandes
        } else {
            $this->em->remove($adresse);
        }
        $this->em->flush();

        return new JsonResponse(null, 204);
    }

    /** Adresse active du client, ou null (inexistante, désactivée ou d'un autre client : même 404) */
    private function trouver(int $id, User $user): ?Adresse
    {
        return $this->em->getRepository(Adresse::class)->findOneBy([
            'id'          => $id,
            'utilisateur' => $user,   // protection IDOR
            'actif'       => true,
        ]);
    }

    /** Vrai si au moins une commande utilise cette adresse (livraison ou facturation) */
    private function estUtilisee(Adresse $adresse): bool
    {
        $nombre = (int) $this->em->getConnection()->fetchOne(
            'SELECT COUNT(*) FROM COMMANDE
             WHERE id_adresse_livraison = :id OR id_adresse_facturation = :id2',
            ['id' => $adresse->getId(), 'id2' => $adresse->getId()]
        );

        return $nombre > 0;
    }

    /** Renvoie une réponse 400, ou null si les données sont correctes */
    private function valider(mixed $data): ?JsonResponse
    {
        if (!is_array($data)) {
            return new JsonResponse(['error' => 'Données invalides.'], 400);
        }

        foreach (self::LONGUEURS_MAX as $champ => $max) {
            if (
                !isset($data[$champ])
                || !is_string($data[$champ])
                || trim($data[$champ]) === ''
                || mb_strlen(trim($data[$champ])) > $max
            ) {
                return new JsonResponse(['error' => "Champ invalide : $champ"], 400);
            }
        }

        if (!in_array(trim($data['type']), self::TYPES, true)) {
            return new JsonResponse(['error' => 'Champ invalide : type'], 400);
        }

        if (!preg_match('/^\d{5}$/', trim($data['code_postal']))) {
            return new JsonResponse(['error' => 'Champ invalide : code_postal'], 400);
        }

        return null;
    }

    private function remplir(Adresse $adresse, array $data): void
    {
        $adresse->setType(trim($data['type']));
        $adresse->setRue(trim($data['rue']));
        $adresse->setCodePostal(trim($data['code_postal']));
        $adresse->setVille(trim($data['ville']));
        $adresse->setPays(trim($data['pays']));
    }

    private function adresseEnTableau(Adresse $a): array
    {
        return [
            'id'          => $a->getId(),
            'type'        => $a->getType(),
            'rue'         => $a->getRue(),
            'ville'       => $a->getVille(),
            'code_postal' => $a->getCodePostal(),
            'pays'        => $a->getPays(),
        ];
    }
}