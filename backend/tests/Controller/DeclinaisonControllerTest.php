<?php

namespace App\Tests\Controller;

use App\Entity\Adresse;
use App\Entity\Categorie;
use App\Entity\Commande;
use App\Entity\Declinaison;
use App\Entity\LigneDeCommande;
use App\Entity\Produit;
use App\Entity\User;
use App\Tests\ApiTestCase;

class DeclinaisonControllerTest extends ApiTestCase
{
    private function creerProduit(): Produit
    {
        $categorie = new Categorie();
        $categorie->setNomCategorie('Test');
        $this->em->persist($categorie);

        $produit = new Produit();
        $produit->setNomDuProduit('Produit test');
        $produit->setDescription('Description test');
        $produit->setCreationProduit(new \DateTimeImmutable());
        $produit->setCategorie($categorie);
        $this->em->persist($produit);
        $this->em->flush();

        return $produit;
    }

    /** Un nom de couleur unique, pour ne pas croiser les couleurs des autres tests */
    private function couleurUnique(): string
    {
        return 'Couleur ' . uniqid();
    }

    /** Crée une déclinaison via l'API et renvoie la réponse */
    private function creerDeclinaison(int $idProduit, string $couleur, mixed $prix = '12.50', mixed $stock = 3): ?array
    {
        return $this->json('POST', "/api/produits/$idProduit/declinaisons", [
            'couleur' => $couleur,
            'prix'    => $prix,
            'stock'   => $stock,
        ]);
    }

    /** Enregistre une vente de cette déclinaison (une ligne de commande) */
    private function vendre(int $idDeclinaison): void
    {
        // Chaque requête API vide la mémoire de Doctrine (clear) : $this->user n'est plus suivi.
        // On le recharge depuis la base pour pouvoir le relier à de nouvelles entités.
        $client = $this->em->getRepository(User::class)->find($this->user->getId());

        $adresse = new Adresse();
        $adresse->setType('livraison');
        $adresse->setRue('1 rue du Test');
        $adresse->setVille('Brive-la-Gaillarde');
        $adresse->setCodePostal('19100');
        $adresse->setPays('France');
        $adresse->setUtilisateur($client);
        $this->em->persist($adresse);

        $commande = new Commande();
        $commande->setUtilisateur($client);
        $commande->setAdresseLivraison($adresse);
        $commande->setStatutCommande('payee');
        $commande->setTauxTva('0.00');
        $commande->setTotalHt('12.50');
        $commande->setDateCommande(new \DateTimeImmutable());
        $this->em->persist($commande);

        $ligne = new LigneDeCommande();
        $ligne->setCommande($commande);
        $ligne->setDeclinaison($this->em->getRepository(Declinaison::class)->find($idDeclinaison));
        $ligne->setQuantite(1);
        $ligne->setPrixUnit('12.50');
        $this->em->persist($ligne);

        $this->em->flush();
    }

    public function testUnClientNePeutPasCreerDeDeclinaison(): void
    {
        $this->connecter(admin: false);
        $produit = $this->creerProduit();

        $this->creerDeclinaison($produit->getId(), $this->couleurUnique());

        $this->assertResponseStatusCodeSame(403);
    }

    public function testCreerAvecUnPrixAVirgule(): void
    {
        $this->connecter(admin: true);
        $produit = $this->creerProduit();

        $creee = $this->creerDeclinaison($produit->getId(), $this->couleurUnique(), prix: '12,5', stock: 3);

        $this->assertResponseStatusCodeSame(201);
        $this->assertSame('12.50', $creee['prix']);
        $this->assertSame(3, $creee['stock']);
    }

    public function testPrixInvalidesRenvoient400(): void
    {
        $this->connecter(admin: true);
        $idProduit = $this->creerProduit()->getId();

        foreach (['0', '-5', 'abc', '12.345', '100000'] as $prix) {
            $this->creerDeclinaison($idProduit, $this->couleurUnique(), prix: $prix);
            $this->assertResponseStatusCodeSame(400, "Le prix « $prix » aurait dû être refusé");
        }
    }

    public function testStocksInvalidesRenvoient400(): void
    {
        $this->connecter(admin: true);
        $idProduit = $this->creerProduit()->getId();

        foreach ([-1, 1.5, '3', 10000] as $stock) {
            $this->creerDeclinaison($idProduit, $this->couleurUnique(), stock: $stock);
            $this->assertResponseStatusCodeSame(400, 'Le stock ' . json_encode($stock) . ' aurait dû être refusé');
        }
    }

    public function testMemeCouleurDeuxFoisSurLeMemeProduitRenvoie409(): void
    {
        $this->connecter(admin: true);
        $idProduit = $this->creerProduit()->getId();
        $couleur = $this->couleurUnique();

        $this->creerDeclinaison($idProduit, $couleur);
        $this->assertResponseStatusCodeSame(201);

        // Même couleur en majuscules : c'est la même
        $this->creerDeclinaison($idProduit, mb_strtoupper($couleur));
        $this->assertResponseStatusCodeSame(409);
    }

    public function testUneCouleurEstReutiliseeEntreDeuxProduits(): void
    {
        $this->connecter(admin: true);
        $couleur = $this->couleurUnique();

        $premiere = $this->creerDeclinaison($this->creerProduit()->getId(), $couleur);
        $seconde = $this->creerDeclinaison($this->creerProduit()->getId(), mb_strtolower($couleur));

        $this->assertSame($premiere['couleur']['id'], $seconde['couleur']['id']);
    }

    public function testModifierLeStock(): void
    {
        $this->connecter(admin: true);
        $idProduit = $this->creerProduit()->getId();
        $id = $this->creerDeclinaison($idProduit, $this->couleurUnique())['id'];

        $modifiee = $this->json('PATCH', "/api/produits/$idProduit/declinaisons/$id", ['stock' => 7]);

        $this->assertResponseIsSuccessful();
        $this->assertSame(7, $modifiee['stock']);
        $this->assertSame('12.50', $modifiee['prix']); // le prix n'a pas bougé
    }

    public function testModifierSansRienEnvoyerRenvoie400(): void
    {
        $this->connecter(admin: true);
        $idProduit = $this->creerProduit()->getId();
        $id = $this->creerDeclinaison($idProduit, $this->couleurUnique())['id'];

        $this->json('PATCH', "/api/produits/$idProduit/declinaisons/$id", []);

        $this->assertResponseStatusCodeSame(400);
    }

    public function testDeclinaisonDunAutreProduitRenvoie404(): void
    {
        $this->connecter(admin: true);
        $idProduitA = $this->creerProduit()->getId();
        $idProduitB = $this->creerProduit()->getId();
        $id = $this->creerDeclinaison($idProduitA, $this->couleurUnique())['id'];

        // Bonne déclinaison, mauvais produit dans l'URL
        $this->json('PATCH', "/api/produits/$idProduitB/declinaisons/$id", ['stock' => 7]);
        $this->assertResponseStatusCodeSame(404);

        $this->json('DELETE', "/api/produits/$idProduitB/declinaisons/$id");
        $this->assertResponseStatusCodeSame(404);
    }

    public function testSupprimerUneDeclinaisonJamaisVendue(): void
    {
        $this->connecter(admin: true);
        $idProduit = $this->creerProduit()->getId();
        $id = $this->creerDeclinaison($idProduit, $this->couleurUnique())['id'];

        $this->json('DELETE', "/api/produits/$idProduit/declinaisons/$id");

        $this->assertResponseStatusCodeSame(204);
        $restantes = (int) $this->em->getConnection()->fetchOne(
            'SELECT COUNT(*) FROM DECLINAISON WHERE id_declinaison = :id', ['id' => $id]
        );
        $this->assertSame(0, $restantes);
    }

    public function testUneDeclinaisonDejaVendueNeSeSupprimePas(): void
    {
        $this->connecter(admin: true);
        $idProduit = $this->creerProduit()->getId();
        $id = $this->creerDeclinaison($idProduit, $this->couleurUnique())['id'];
        $this->vendre($id);

        $this->json('DELETE', "/api/produits/$idProduit/declinaisons/$id");

        $this->assertResponseStatusCodeSame(409);
    }
}