<?php

namespace App\Tests\Controller;

use App\Entity\Adresse;
use App\Entity\Commande;
use App\Entity\User;
use App\Tests\ApiTestCase;

class AdresseControllerTest extends ApiTestCase
{
    private const ADRESSE_VALIDE = [
        'type'        => 'livraison',
        'rue'         => '12 avenue de Paris',
        'code_postal' => '19100',
        'ville'       => 'Brive-la-Gaillarde',
        'pays'        => 'France',
    ];

    /** Crée une adresse directement en base pour le propriétaire donné */
    private function creerAdresse(User $proprietaire): Adresse
    {
        $adresse = new Adresse();
        $adresse->setType('livraison');
        $adresse->setRue('1 rue du Test');
        $adresse->setVille('Brive-la-Gaillarde');
        $adresse->setCodePostal('19100');
        $adresse->setPays('France');
        $adresse->setUtilisateur($proprietaire);
        $this->em->persist($adresse);
        $this->em->flush();
        return $adresse;
    }

    /** Fait « utiliser » l'adresse par une commande, comme après un achat */
    private function utiliserDansUneCommande(Adresse $adresse): void
    {
        $commande = new Commande();
        $commande->setUtilisateur($this->user);
        $commande->setAdresseLivraison($adresse);
        $commande->setStatutCommande('en_attente_paiement');
        $commande->setTauxTva('0.00');
        $commande->setTotalHt('10.00');
        $commande->setDateCommande(new \DateTimeImmutable());
        $this->em->persist($commande);
        $this->em->flush();
    }

    /** Lit la colonne actif en base ; null si la ligne n'existe plus */
    private function actifEnBase(int $id): ?bool
    {
        $valeur = $this->em->getConnection()->fetchOne('SELECT actif FROM ADRESSE WHERE id_adresse = :id', ['id' => $id]);
        return $valeur === false ? null : (bool) $valeur;
    }

    private function idsListes(): array
    {
        return array_column($this->json('GET', '/api/adresses'), 'id');
    }

    public function testCreerPuisLister(): void
    {
        $this->connecter();

        $creee = $this->json('POST', '/api/adresses', self::ADRESSE_VALIDE);

        $this->assertResponseStatusCodeSame(201);
        $this->assertSame('Brive-la-Gaillarde', $creee['ville']);
        $this->assertContains($creee['id'], $this->idsListes());
    }

    public function testCodePostalInvalideRenvoie400(): void
    {
        $this->connecter();

        $this->json('POST', '/api/adresses', ['code_postal' => '1910'] + self::ADRESSE_VALIDE);

        $this->assertResponseStatusCodeSame(400);
    }

    public function testTypeInconnuRenvoie400(): void
    {
        $this->connecter();

        $this->json('POST', '/api/adresses', ['type' => 'vacances'] + self::ADRESSE_VALIDE);

        $this->assertResponseStatusCodeSame(400);
    }

    public function testAdresseDunAutreClientRenvoie404(): void
    {
        $this->connecter();
        $autreClient = $this->creerUtilisateur();
        $adresseDeLAutre = $this->creerAdresse($autreClient);
        $id = $adresseDeLAutre->getId();

        $this->json('PUT', "/api/adresses/$id", self::ADRESSE_VALIDE);
        $this->assertResponseStatusCodeSame(404);

        $this->json('DELETE', "/api/adresses/$id");
        $this->assertResponseStatusCodeSame(404);

        // L'adresse de l'autre client n'a pas bougé
        $this->assertTrue($this->actifEnBase($id));
    }

    public function testSupprimerUneAdresseJamaisUtiliseeLaSupprimeVraiment(): void
    {
        $this->connecter();
        $id = $this->creerAdresse($this->user)->getId();

        $this->json('DELETE', "/api/adresses/$id");

        $this->assertResponseStatusCodeSame(204);
        $this->assertNull($this->actifEnBase($id));
    }

    public function testSupprimerUneAdresseUtiliseeLaDesactiveSeulement(): void
    {
        $this->connecter();
        $adresse = $this->creerAdresse($this->user);
        $this->utiliserDansUneCommande($adresse);
        $id = $adresse->getId();

        $this->json('DELETE', "/api/adresses/$id");

        $this->assertResponseStatusCodeSame(204);
        $this->assertFalse($this->actifEnBase($id));          // toujours en base, pour la commande
        $this->assertNotContains($id, $this->idsListes());    // mais plus proposée au client
    }

    public function testModifierUneAdresseUtiliseeCreeUneCopie(): void
    {
        $this->connecter();
        $adresse = $this->creerAdresse($this->user);
        $this->utiliserDansUneCommande($adresse);
        $ancienId = $adresse->getId();

        $nouvelle = $this->json('PUT', "/api/adresses/$ancienId", ['rue' => '99 rue Neuve'] + self::ADRESSE_VALIDE);

        $this->assertResponseStatusCodeSame(200);
        $this->assertNotSame($ancienId, $nouvelle['id']);
        $this->assertSame('99 rue Neuve', $nouvelle['rue']);
        $this->assertFalse($this->actifEnBase($ancienId));
        $this->assertSame([$nouvelle['id']], $this->idsListes());
    }

    public function testModifierUneAdresseJamaisUtiliseeGardeLeMemeId(): void
    {
        $this->connecter();
        $id = $this->creerAdresse($this->user)->getId();

        $modifiee = $this->json('PUT', "/api/adresses/$id", ['rue' => '99 rue Neuve'] + self::ADRESSE_VALIDE);

        $this->assertResponseStatusCodeSame(200);
        $this->assertSame($id, $modifiee['id']);
        $this->assertSame('99 rue Neuve', $modifiee['rue']);
    }
}