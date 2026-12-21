<?php

namespace App\Controller\Api;

use App\Entity\User;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;
use Symfony\Component\Validator\Validator\ValidatorInterface;

/**
 * Le compte du client connecté : ses informations et son mot de passe.
 * Toutes ces routes sont sous /api : security.yaml exige un jeton valide (sinon 401).
 */
class ApiUserController extends AbstractController
{
    #[Route('/api/me', name: 'api_me', methods: ['GET'])]
    public function me(#[CurrentUser] User $user): JsonResponse
    {
        return $this->json($this->profilEnTableau($user));
    }

    #[Route('/api/me', name: 'api_me_modifier', methods: ['PATCH'])]
    public function modifier(
        #[CurrentUser] User $user,
        Request $request,
        ValidatorInterface $validator,
        EntityManagerInterface $em,
    ): JsonResponse {
        $data = json_decode($request->getContent(), true);
        if (!is_array($data)) {
            return $this->json(['error' => 'Corps de requête JSON invalide.'], 400);
        }

        // Liste blanche : seuls le nom et le prénom se modifient ici.
        // L'email et le rôle sont ignorés (affectation de masse).
        $champs = array_intersect_key($data, array_flip(['nom', 'prenom']));
        if ($champs === []) {
            return $this->json(['error' => 'Rien à modifier.'], 400);
        }

        $erreurs = [];
        foreach ($champs as $champ => $valeur) {
            if (!is_string($valeur)) {
                $erreurs[$champ][] = 'Format invalide.';
                continue;
            }
            $champ === 'nom' ? $user->setNom(trim($valeur)) : $user->setPrenom(trim($valeur));

            // validateProperty et pas validate : validate() contrôlerait aussi
            // plainPassword (NotBlank), qui est vide ici, et refuserait toujours.
            foreach ($validator->validateProperty($user, $champ) as $violation) {
                $erreurs[$champ][] = $violation->getMessage();
            }
        }

        if ($erreurs !== []) {
            // Pas de flush : les changements faits en mémoire ne sont jamais enregistrés
            return $this->json(['errors' => $erreurs], 400);
        }

        $em->flush();

        return $this->json($this->profilEnTableau($user));
    }

    #[Route('/api/me/mot-de-passe', name: 'api_me_mot_de_passe', methods: ['POST'])]
    public function changerMotDePasse(
        #[CurrentUser] User $user,
        Request $request,
        UserPasswordHasherInterface $hasher,
        ValidatorInterface $validator,
        EntityManagerInterface $em,
    ): JsonResponse {
        $data = json_decode($request->getContent(), true);
        $actuel = is_array($data) ? ($data['actuel'] ?? null) : null;
        $nouveau = is_array($data) ? ($data['nouveau'] ?? null) : null;

        if (!is_string($actuel) || !is_string($nouveau) || $actuel === '' || $nouveau === '') {
            return $this->json(['error' => 'Mot de passe actuel et nouveau mot de passe requis.'], 400);
        }

        // Le mot de passe actuel est redemandé : un jeton volé ne suffit pas
        // à changer le mot de passe et à prendre le contrôle du compte.
        if (!$hasher->isPasswordValid($user, $actuel)) {
            return $this->json(['errors' => ['actuel' => ['Mot de passe actuel incorrect.']]], 400);
        }

        if ($actuel === $nouveau) {
            return $this->json(['errors' => ['nouveau' => ['Le nouveau mot de passe doit être différent de l’actuel.']]], 400);
        }

        // Même règle que l'inscription (8 caractères minimum), lue sur l'entité
        $user->setPlainPassword($nouveau);
        $violations = $validator->validateProperty($user, 'plainPassword');
        if (count($violations) > 0) {
            $user->eraseCredentials();
            return $this->json(['errors' => ['nouveau' => [$violations[0]->getMessage()]]], 400);
        }

        $user->setPassword($hasher->hashPassword($user, $nouveau));
        $user->eraseCredentials();
        $em->flush();

        return new JsonResponse(null, 204);
    }

    private function profilEnTableau(User $user): array
    {
        return [
            'id'     => $user->getId(),
            'email'  => $user->getEmail(),
            'nom'    => $user->getNom(),
            'prenom' => $user->getPrenom(),
            'roles'  => $user->getRoles(),
        ];
    }
}