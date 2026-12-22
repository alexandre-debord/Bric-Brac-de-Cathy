<?php

namespace App\Tests;

use App\Entity\User;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;

abstract class ApiTestCase extends WebTestCase
{
    protected KernelBrowser $client;
    protected EntityManagerInterface $em;
    protected User $user;
    protected string $motDePasse = 'MotDePasse123!';

    /**
     * Crée un utilisateur de test, le connecte, et garde le client, l'EntityManager et l'utilisateur.
     * Avec $admin = true, l'utilisateur a le rôle ROLE_ADMIN.
     */
    protected function connecter(bool $admin = false): void
    {
        $this->client = static::createClient();
        $this->client->disableReboot();   // garde le même noyau (et la même base) entre les requêtes du test
        $container = static::getContainer();
        $this->em = $container->get(EntityManagerInterface::class);

        $this->user = $this->creerUtilisateur($admin);

        $reponse = $this->json('POST', '/api/login_check', ['email' => $this->user->getEmail(), 'password' => $this->motDePasse]);
        $this->client->setServerParameter('HTTP_AUTHORIZATION', 'Bearer ' . $reponse['token']);
    }

    /** Crée un utilisateur en base (sans le connecter), avec le mot de passe $this->motDePasse */
    protected function creerUtilisateur(bool $admin = false): User
    {
        $hasher = static::getContainer()->get(UserPasswordHasherInterface::class);

        $user = new User();
        $user->setEmail('test_' . uniqid() . '@exemple.fr');
        $user->setNom('Test');
        $user->setPrenom('Test');
        $user->setPassword($hasher->hashPassword($user, $this->motDePasse));
        if ($admin) {
            $user->setRole('ROLE_ADMIN');
        }
        $this->em->persist($user);
        $this->em->flush();

        return $user;
    }

    /** Envoie une requête JSON et renvoie la réponse décodée */
    protected function json(string $methode, string $url, ?array $corps = null): ?array
    {
        $this->client->request($methode, $url,
            server: ['CONTENT_TYPE' => 'application/json'],
            content: $corps !== null ? json_encode($corps) : null
        );
        return json_decode($this->client->getResponse()->getContent(), true);
    }
}