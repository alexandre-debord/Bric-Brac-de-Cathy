<?php

namespace App\Tests\Controller;

use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

/**
 * « Mot de passe oublié » : un email part pour un compte existant, rien pour un inconnu,
 * et la réponse est identique dans les deux cas.
 */
class MotDePasseOublieEmailTest extends WebTestCase
{
    public function testUnEmailPartPourUnCompteExistant(): void
    {
        $client = static::createClient();
        $email = 'oubli-' . uniqid() . '@exemple.fr';

        $client->request('POST', '/api/register', server: ['CONTENT_TYPE' => 'application/json'], content: json_encode([
            'email' => $email,
            'nom' => 'Test',
            'prenom' => 'Camille',
            'password' => 'MotDePasse!2026Solide',
        ]));
        $this->assertResponseStatusCodeSame(201);

        $client->request('POST', '/api/forgot-password', server: ['CONTENT_TYPE' => 'application/json'], content: json_encode([
            'email' => $email,
        ]));

        $this->assertResponseIsSuccessful();
        $this->assertEmailCount(1);

        $message = $this->getMailerMessage();
        $this->assertEmailAddressContains($message, 'To', $email);
        $this->assertEmailHtmlBodyContains($message, 'reinitialiser-mot-de-passe?token=');
        $this->assertEmailHtmlBodyContains($message, 'Camille');

        // Le jeton ne doit plus jamais apparaître dans la réponse HTTP
        $data = json_decode($client->getResponse()->getContent(), true);
        $this->assertArrayNotHasKey('token', $data);
    }

    public function testAucunEmailPourUnCompteInconnu(): void
    {
        $client = static::createClient();

        $client->request('POST', '/api/forgot-password', server: ['CONTENT_TYPE' => 'application/json'], content: json_encode([
            'email' => 'personne-' . uniqid() . '@exemple.fr',
        ]));

        $this->assertResponseIsSuccessful();
        $this->assertEmailCount(0);
    }
}