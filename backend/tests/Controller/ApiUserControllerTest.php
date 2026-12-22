<?php

namespace App\Tests\Controller;

use App\Tests\ApiTestCase;

class ApiUserControllerTest extends ApiTestCase
{
    public function testSansJetonRenvoie401(): void
    {
        $client = static::createClient();
        $client->request('GET', '/api/me');

        $this->assertResponseStatusCodeSame(401);
    }

    public function testMeRenvoieLeProfilSansLeMotDePasse(): void
    {
        $this->connecter();

        $profil = $this->json('GET', '/api/me');

        $this->assertResponseIsSuccessful();
        $this->assertSame($this->user->getEmail(), $profil['email']);
        $this->assertArrayNotHasKey('password', $profil);
    }

    public function testModifierNomEtPrenom(): void
    {
        $this->connecter();

        $profil = $this->json('PATCH', '/api/me', ['nom' => 'Martin', 'prenom' => 'Lou']);

        $this->assertResponseIsSuccessful();
        $this->assertSame('Martin', $profil['nom']);
        $this->assertSame('Lou', $profil['prenom']);
    }

    public function testEmailEtRoleSontIgnores(): void
    {
        $this->connecter();
        $emailAvant = $this->user->getEmail();

        $profil = $this->json('PATCH', '/api/me', [
            'nom'   => 'Martin',
            'email' => 'pirate@exemple.fr',
            'role'  => 'ROLE_ADMIN',
            'roles' => ['ROLE_ADMIN'],
        ]);

        $this->assertResponseIsSuccessful();
        $this->assertSame($emailAvant, $profil['email']);
        $this->assertNotContains('ROLE_ADMIN', $profil['roles']);
    }

    public function testSeulementDesChampsInterditsRenvoie400(): void
    {
        $this->connecter();

        $this->json('PATCH', '/api/me', ['email' => 'pirate@exemple.fr']);

        $this->assertResponseStatusCodeSame(400);
    }

    public function testPrenomTropLongRenvoie400(): void
    {
        $this->connecter();

        $this->json('PATCH', '/api/me', ['prenom' => str_repeat('a', 21)]);

        $this->assertResponseStatusCodeSame(400);
    }

    public function testMauvaisMotDePasseActuelRenvoie400(): void
    {
        $this->connecter();

        $this->json('POST', '/api/me/mot-de-passe', ['actuel' => 'PasLeBon123!', 'nouveau' => 'NouveauMotDePasse456!']);

        $this->assertResponseStatusCodeSame(400);
    }

    public function testNouveauMotDePasseTropCourtRenvoie400(): void
    {
        $this->connecter();

        $this->json('POST', '/api/me/mot-de-passe', ['actuel' => $this->motDePasse, 'nouveau' => 'Ab1!']);

        $this->assertResponseStatusCodeSame(400);
    }

    public function testChangerLeMotDePassePuisSeReconnecter(): void
    {
        $this->connecter();
        $nouveau = 'NouveauMotDePasse456!';

        $this->json('POST', '/api/me/mot-de-passe', ['actuel' => $this->motDePasse, 'nouveau' => $nouveau]);
        $this->assertResponseStatusCodeSame(204);

        // L'ancien ne marche plus, le nouveau oui
        $this->json('POST', '/api/login_check', ['email' => $this->user->getEmail(), 'password' => $this->motDePasse]);
        $this->assertResponseStatusCodeSame(401);

        $reponse = $this->json('POST', '/api/login_check', ['email' => $this->user->getEmail(), 'password' => $nouveau]);
        $this->assertResponseIsSuccessful();
        $this->assertArrayHasKey('token', $reponse);
    }
}