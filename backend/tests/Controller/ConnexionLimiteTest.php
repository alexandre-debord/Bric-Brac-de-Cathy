<?php

namespace App\Tests\Controller;

use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

/**
 * Anti force brute : la 6e tentative ratée d'affilée est refusée en 429.
 */
class ConnexionLimiteTest extends WebTestCase
{
    private KernelBrowser $client;

    protected function setUp(): void
    {
        $this->client = static::createClient();
        // Repart d'un compteur vide (il est gardé en cache entre deux lancements)
        static::getContainer()->get('cache.rate_limiter')->clear();
    }

    protected function tearDown(): void
    {
        // Ne pas laisser cet email bloqué pour les autres tests
        static::getContainer()->get('cache.rate_limiter')->clear();
        parent::tearDown();
    }

    public function testLaSixiemeTentativeRateeEstBloquee(): void
    {
        for ($i = 1; $i <= 5; $i++) {
            $this->tenter('mauvais-mot-de-passe');
            $this->assertResponseStatusCodeSame(401, "La tentative $i doit encore être un simple refus");
        }

        $this->tenter('mauvais-mot-de-passe');
        $this->assertResponseStatusCodeSame(429);

        $data = json_decode($this->client->getResponse()->getContent(), true);
        $this->assertStringContainsString('Trop de tentatives', $data['error']);
    }

    private function tenter(string $motDePasse): void
    {
        $this->client->request(
            'POST',
            '/api/login_check',
            server: ['CONTENT_TYPE' => 'application/json'],
            content: json_encode(['email' => 'force-brute@exemple.fr', 'password' => $motDePasse]),
        );
    }
}