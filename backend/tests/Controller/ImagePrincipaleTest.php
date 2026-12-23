<?php

namespace App\Tests\Controller;

use App\Entity\Categorie;
use App\Entity\Couleur;
use App\Entity\Declinaison;
use App\Entity\Image;
use App\Entity\Produit;
use App\Service\PhotosCloudinary;
use App\Tests\ApiTestCase;

/**
 * Photos par couleur et photo principale du catalogue.
 * Les photos sont créées directement en base (fausses adresses) : aucun envoi chez Cloudinary.
 */
class ImagePrincipaleTest extends ApiTestCase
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

    /** Ajoute une couleur avec son stock et une photo ; renvoie [idDeclinaison, idImage, url] */
    private function ajouterCouleurAvecPhoto(Produit $produit, int $stock): array
    {
        $couleur = new Couleur();
        $couleur->setChoixCouleur('Couleur ' . uniqid());
        $this->em->persist($couleur);

        $declinaison = new Declinaison();
        $declinaison->setProduit($produit);
        $declinaison->setCouleur($couleur);
        $declinaison->setPrix('10.00');
        $declinaison->setStock($stock);
        $this->em->persist($declinaison);

        $url = 'https://res.cloudinary.com/demo/image/upload/v1/test_' . uniqid() . '.jpg';
        $image = new Image();
        $image->setUrlImage($url);
        $image->setDeclinaison($declinaison);
        $this->em->persist($image);

        $this->em->flush();

        return [$declinaison->getId(), $image->getId(), $url];
    }

    private function lireProduit(int $id): array
    {
        return $this->json('GET', "/api/produits/$id");
    }

    public function testChaqueCouleurRenvoieSesPhotos(): void
    {
        $this->connecter(admin: true);
        $produit = $this->creerProduit();
        [$idDecl, , $url] = $this->ajouterCouleurAvecPhoto($produit, stock: 2);

        $data = $this->lireProduit($produit->getId());

        $this->assertResponseIsSuccessful();
        $couleur = array_values(array_filter($data['declinaisons'], fn ($d) => $d['id'] === $idDecl))[0];
        $this->assertSame($url, $couleur['images'][0]['urlImage']);
    }

    public function testSansChoixOnMontreLaPhotoDeLaPremiereCouleurEnStock(): void
    {
        $this->connecter(admin: true);
        $produit = $this->creerProduit();
        [, , $urlEpuisee] = $this->ajouterCouleurAvecPhoto($produit, stock: 0);
        [, , $urlEnStock] = $this->ajouterCouleurAvecPhoto($produit, stock: 3);

        $data = $this->lireProduit($produit->getId());

        $this->assertNull($data['idImagePrincipale']);
        $this->assertSame($urlEnStock, $data['urlImagePrincipale']);
        $this->assertNotSame($urlEpuisee, $data['urlImagePrincipale']);
    }

    public function testChoisirPuisAnnulerLaPhotoPrincipale(): void
    {
        $this->connecter(admin: true);
        $produit = $this->creerProduit();
        $idProduit = $produit->getId();
        [, $idImageEpuisee, $urlEpuisee] = $this->ajouterCouleurAvecPhoto($produit, stock: 0);
        [, , $urlEnStock] = $this->ajouterCouleurAvecPhoto($produit, stock: 3);

        // Cathy choisit la photo de la couleur épuisée : c'est son choix qui compte
        $this->json('PATCH', "/api/produits/$idProduit/image-principale", ['id_image' => $idImageEpuisee]);
        $this->assertResponseIsSuccessful();
        $data = $this->lireProduit($idProduit);
        $this->assertSame($idImageEpuisee, $data['idImagePrincipale']);
        $this->assertSame($urlEpuisee, $data['urlImagePrincipale']);

        // Retour au choix automatique
        $this->json('PATCH', "/api/produits/$idProduit/image-principale", ['id_image' => null]);
        $this->assertResponseIsSuccessful();
        $data = $this->lireProduit($idProduit);
        $this->assertNull($data['idImagePrincipale']);
        $this->assertSame($urlEnStock, $data['urlImagePrincipale']);
    }

    public function testLaPhotoDunAutreProduitEstRefusee(): void
    {
        $this->connecter(admin: true);
        $produitA = $this->creerProduit();
        $produitB = $this->creerProduit();
        [, $idImageDeB] = $this->ajouterCouleurAvecPhoto($produitB, stock: 1);

        $this->json('PATCH', '/api/produits/' . $produitA->getId() . '/image-principale', ['id_image' => $idImageDeB]);

        $this->assertResponseStatusCodeSame(404);
    }

    public function testCorpsInvalideRenvoie400(): void
    {
        $this->connecter(admin: true);
        $idProduit = $this->creerProduit()->getId();

        $this->json('PATCH', "/api/produits/$idProduit/image-principale", ['id_image' => '12']);

        $this->assertResponseStatusCodeSame(400);
    }

    public function testUnClientNePeutPasChoisir(): void
    {
        $this->connecter(admin: false);
        $produit = $this->creerProduit();
        [, $idImage] = $this->ajouterCouleurAvecPhoto($produit, stock: 1);

        $this->json('PATCH', '/api/produits/' . $produit->getId() . '/image-principale', ['id_image' => $idImage]);

        $this->assertResponseStatusCodeSame(403);
    }

    public function testSupprimerLaCouleurDeLaPhotoPrincipaleLaRetire(): void
    {
        $this->connecter(admin: true);
        // Pas d'appel réel à Cloudinary pendant le test
               static::getContainer()->set(PhotosCloudinary::class, $this->createStub(PhotosCloudinary::class));

        $produit = $this->creerProduit();
        $idProduit = $produit->getId();
        [$idDecl, $idImage] = $this->ajouterCouleurAvecPhoto($produit, stock: 1);
        [, , $urlAutre] = $this->ajouterCouleurAvecPhoto($produit, stock: 1);

        $this->json('PATCH', "/api/produits/$idProduit/image-principale", ['id_image' => $idImage]);
        $this->json('DELETE', "/api/produits/$idProduit/declinaisons/$idDecl");
        $this->assertResponseStatusCodeSame(204);

        $data = $this->lireProduit($idProduit);
        $this->assertNull($data['idImagePrincipale']);
        $this->assertSame($urlAutre, $data['urlImagePrincipale']);

        $restantes = (int) $this->em->getConnection()->fetchOne('SELECT COUNT(*) FROM IMAGE WHERE id_image = :id', ['id' => $idImage]);
        $this->assertSame(0, $restantes);
    }
}