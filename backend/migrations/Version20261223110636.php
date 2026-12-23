<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Auto-generated Migration: Please modify to your needs!
 */
final class Version20261223110636 extends AbstractMigration
{
    public function getDescription(): string
    {
        return '';
    }

    public function up(Schema $schema): void
    {
        // this up() migration is auto-generated, please modify it to your needs
        $this->addSql('CREATE TABLE ADRESSE (id_adresse INT AUTO_INCREMENT NOT NULL, type VARCHAR(50) DEFAULT NULL, rue VARCHAR(255) DEFAULT NULL, ville VARCHAR(50) DEFAULT NULL, code_postal VARCHAR(50) DEFAULT NULL, pays VARCHAR(50) DEFAULT NULL, actif TINYINT DEFAULT 1 NOT NULL, id_utilisateur INT NOT NULL, INDEX IDX_FC1AF60C50EAE44 (id_utilisateur), PRIMARY KEY (id_adresse)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('CREATE TABLE AVIS (id_avis INT AUTO_INCREMENT NOT NULL, notation INT DEFAULT NULL, commentaire LONGTEXT DEFAULT NULL, creation_avis DATETIME DEFAULT NULL, id_produit INT NOT NULL, id_commande INT NOT NULL, INDEX IDX_B9044644F7384557 (id_produit), INDEX IDX_B90446443E314AE8 (id_commande), PRIMARY KEY (id_avis)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('CREATE TABLE CATEGORIE (id_categorie INT AUTO_INCREMENT NOT NULL, nom_categorie VARCHAR(20) NOT NULL, description VARCHAR(50) DEFAULT NULL, PRIMARY KEY (id_categorie)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('CREATE TABLE COMMANDE (id_commande INT AUTO_INCREMENT NOT NULL, statut_commande VARCHAR(25) DEFAULT NULL, total_ht NUMERIC(10, 2) DEFAULT NULL, taux_tva NUMERIC(5, 2) DEFAULT NULL, date_commande DATETIME DEFAULT NULL, modification DATETIME DEFAULT NULL, id_adresse_facturation INT DEFAULT NULL, id_adresse_livraison INT NOT NULL, id_utilisateur INT NOT NULL, INDEX IDX_A8D93A319F0F341E (id_adresse_facturation), INDEX IDX_A8D93A31FA3C61DE (id_adresse_livraison), INDEX IDX_A8D93A3150EAE44 (id_utilisateur), PRIMARY KEY (id_commande)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('CREATE TABLE COULEUR (id_couleur INT AUTO_INCREMENT NOT NULL, choix_couleur VARCHAR(50) DEFAULT NULL, PRIMARY KEY (id_couleur)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('CREATE TABLE DECLINAISON (id_declinaison INT AUTO_INCREMENT NOT NULL, prix NUMERIC(15, 2) DEFAULT NULL, stock INT DEFAULT NULL, id_produit INT NOT NULL, id_couleur INT NOT NULL, INDEX IDX_3996D49F7384557 (id_produit), INDEX IDX_3996D49E2902E95 (id_couleur), UNIQUE INDEX uniq_declinaison_produit_couleur (id_produit, id_couleur), PRIMARY KEY (id_declinaison)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('CREATE TABLE IMAGE (id_image INT AUTO_INCREMENT NOT NULL, url_image VARCHAR(250) DEFAULT NULL, id_declinaison INT NOT NULL, INDEX IDX_3269C6EF96883256 (id_declinaison), PRIMARY KEY (id_image)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('CREATE TABLE LIGNE_DE_COMMANDE (id_ligne_de_commande INT AUTO_INCREMENT NOT NULL, quantite INT NOT NULL, prix_unit NUMERIC(15, 2) NOT NULL, id_declinaison INT NOT NULL, id_commande INT NOT NULL, INDEX IDX_B933F89996883256 (id_declinaison), INDEX IDX_B933F8993E314AE8 (id_commande), PRIMARY KEY (id_ligne_de_commande)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('CREATE TABLE PAIEMENT (id_paiement INT AUTO_INCREMENT NOT NULL, id_transaction VARCHAR(100) NOT NULL, methode VARCHAR(30) DEFAULT NULL, status VARCHAR(30) DEFAULT NULL, creation_paiement DATETIME DEFAULT NULL, montant NUMERIC(10, 2) DEFAULT NULL, id_commande INT NOT NULL, UNIQUE INDEX UNIQ_77EFE6526A25C826 (id_transaction), UNIQUE INDEX UNIQ_77EFE6523E314AE8 (id_commande), PRIMARY KEY (id_paiement)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('CREATE TABLE PANIER (id_panier INT AUTO_INCREMENT NOT NULL, creation_panier DATETIME DEFAULT NULL, modification_panier DATETIME DEFAULT NULL, id_utilisateur INT NOT NULL, UNIQUE INDEX UNIQ_D434CA7450EAE44 (id_utilisateur), PRIMARY KEY (id_panier)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('CREATE TABLE PANIER_LIGNE (id_panier_ligne INT AUTO_INCREMENT NOT NULL, quantite INT NOT NULL, id_panier INT NOT NULL, id_declinaison INT NOT NULL, INDEX IDX_EC43B8182FBB81F (id_panier), INDEX IDX_EC43B81896883256 (id_declinaison), UNIQUE INDEX uniq_panier_declinaison (id_panier, id_declinaison), PRIMARY KEY (id_panier_ligne)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('CREATE TABLE PRODUIT (id_produit INT AUTO_INCREMENT NOT NULL, nom_du_produit VARCHAR(50) NOT NULL, description LONGTEXT DEFAULT NULL, creation_produit DATETIME DEFAULT NULL, actif TINYINT DEFAULT 1 NOT NULL, id_categorie INT NOT NULL, id_image_principale INT DEFAULT NULL, INDEX IDX_16E0123DC9486A13 (id_categorie), INDEX IDX_16E0123D9C17104D (id_image_principale), PRIMARY KEY (id_produit)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('CREATE TABLE RESET_MDP (id_reset_mdp INT AUTO_INCREMENT NOT NULL, token VARCHAR(100) NOT NULL, expiration DATETIME NOT NULL, creation_mdp DATETIME DEFAULT NULL, id_utilisateur INT NOT NULL, INDEX IDX_4FB96ABB50EAE44 (id_utilisateur), UNIQUE INDEX uk_reset_token (token), PRIMARY KEY (id_reset_mdp)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('CREATE TABLE UTILISATEUR (id_utilisateur INT AUTO_INCREMENT NOT NULL, email VARCHAR(255) NOT NULL, password_hash VARCHAR(255) NOT NULL, nom VARCHAR(20) NOT NULL, prenom VARCHAR(20) NOT NULL, role VARCHAR(20) DEFAULT \'user\' NOT NULL, UNIQUE INDEX UNIQ_901FF15BE7927C74 (email), PRIMARY KEY (id_utilisateur)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('ALTER TABLE ADRESSE ADD CONSTRAINT FK_FC1AF60C50EAE44 FOREIGN KEY (id_utilisateur) REFERENCES UTILISATEUR (id_utilisateur) ON DELETE CASCADE');
        $this->addSql('ALTER TABLE AVIS ADD CONSTRAINT FK_B9044644F7384557 FOREIGN KEY (id_produit) REFERENCES PRODUIT (id_produit) ON DELETE CASCADE');
        $this->addSql('ALTER TABLE AVIS ADD CONSTRAINT FK_B90446443E314AE8 FOREIGN KEY (id_commande) REFERENCES COMMANDE (id_commande) ON DELETE CASCADE');
        $this->addSql('ALTER TABLE COMMANDE ADD CONSTRAINT FK_A8D93A319F0F341E FOREIGN KEY (id_adresse_facturation) REFERENCES ADRESSE (id_adresse)');
        $this->addSql('ALTER TABLE COMMANDE ADD CONSTRAINT FK_A8D93A31FA3C61DE FOREIGN KEY (id_adresse_livraison) REFERENCES ADRESSE (id_adresse)');
        $this->addSql('ALTER TABLE COMMANDE ADD CONSTRAINT FK_A8D93A3150EAE44 FOREIGN KEY (id_utilisateur) REFERENCES UTILISATEUR (id_utilisateur)');
        $this->addSql('ALTER TABLE DECLINAISON ADD CONSTRAINT FK_3996D49F7384557 FOREIGN KEY (id_produit) REFERENCES PRODUIT (id_produit) ON DELETE CASCADE');
        $this->addSql('ALTER TABLE DECLINAISON ADD CONSTRAINT FK_3996D49E2902E95 FOREIGN KEY (id_couleur) REFERENCES COULEUR (id_couleur)');
        $this->addSql('ALTER TABLE IMAGE ADD CONSTRAINT FK_3269C6EF96883256 FOREIGN KEY (id_declinaison) REFERENCES DECLINAISON (id_declinaison) ON DELETE CASCADE');
        $this->addSql('ALTER TABLE LIGNE_DE_COMMANDE ADD CONSTRAINT FK_B933F89996883256 FOREIGN KEY (id_declinaison) REFERENCES DECLINAISON (id_declinaison)');
        $this->addSql('ALTER TABLE LIGNE_DE_COMMANDE ADD CONSTRAINT FK_B933F8993E314AE8 FOREIGN KEY (id_commande) REFERENCES COMMANDE (id_commande) ON DELETE CASCADE');
        $this->addSql('ALTER TABLE PAIEMENT ADD CONSTRAINT FK_77EFE6523E314AE8 FOREIGN KEY (id_commande) REFERENCES COMMANDE (id_commande)');
        $this->addSql('ALTER TABLE PANIER ADD CONSTRAINT FK_D434CA7450EAE44 FOREIGN KEY (id_utilisateur) REFERENCES UTILISATEUR (id_utilisateur) ON DELETE CASCADE');
        $this->addSql('ALTER TABLE PANIER_LIGNE ADD CONSTRAINT FK_EC43B8182FBB81F FOREIGN KEY (id_panier) REFERENCES PANIER (id_panier) ON DELETE CASCADE');
        $this->addSql('ALTER TABLE PANIER_LIGNE ADD CONSTRAINT FK_EC43B81896883256 FOREIGN KEY (id_declinaison) REFERENCES DECLINAISON (id_declinaison) ON DELETE CASCADE');
        $this->addSql('ALTER TABLE PRODUIT ADD CONSTRAINT FK_16E0123DC9486A13 FOREIGN KEY (id_categorie) REFERENCES CATEGORIE (id_categorie)');
        $this->addSql('ALTER TABLE PRODUIT ADD CONSTRAINT FK_16E0123D9C17104D FOREIGN KEY (id_image_principale) REFERENCES IMAGE (id_image) ON DELETE SET NULL');
        $this->addSql('ALTER TABLE RESET_MDP ADD CONSTRAINT FK_4FB96ABB50EAE44 FOREIGN KEY (id_utilisateur) REFERENCES UTILISATEUR (id_utilisateur) ON DELETE CASCADE');
    }

    public function down(Schema $schema): void
    {
        // this down() migration is auto-generated, please modify it to your needs
        $this->addSql('ALTER TABLE ADRESSE DROP FOREIGN KEY FK_FC1AF60C50EAE44');
        $this->addSql('ALTER TABLE AVIS DROP FOREIGN KEY FK_B9044644F7384557');
        $this->addSql('ALTER TABLE AVIS DROP FOREIGN KEY FK_B90446443E314AE8');
        $this->addSql('ALTER TABLE COMMANDE DROP FOREIGN KEY FK_A8D93A319F0F341E');
        $this->addSql('ALTER TABLE COMMANDE DROP FOREIGN KEY FK_A8D93A31FA3C61DE');
        $this->addSql('ALTER TABLE COMMANDE DROP FOREIGN KEY FK_A8D93A3150EAE44');
        $this->addSql('ALTER TABLE DECLINAISON DROP FOREIGN KEY FK_3996D49F7384557');
        $this->addSql('ALTER TABLE DECLINAISON DROP FOREIGN KEY FK_3996D49E2902E95');
        $this->addSql('ALTER TABLE IMAGE DROP FOREIGN KEY FK_3269C6EF96883256');
        $this->addSql('ALTER TABLE LIGNE_DE_COMMANDE DROP FOREIGN KEY FK_B933F89996883256');
        $this->addSql('ALTER TABLE LIGNE_DE_COMMANDE DROP FOREIGN KEY FK_B933F8993E314AE8');
        $this->addSql('ALTER TABLE PAIEMENT DROP FOREIGN KEY FK_77EFE6523E314AE8');
        $this->addSql('ALTER TABLE PANIER DROP FOREIGN KEY FK_D434CA7450EAE44');
        $this->addSql('ALTER TABLE PANIER_LIGNE DROP FOREIGN KEY FK_EC43B8182FBB81F');
        $this->addSql('ALTER TABLE PANIER_LIGNE DROP FOREIGN KEY FK_EC43B81896883256');
        $this->addSql('ALTER TABLE PRODUIT DROP FOREIGN KEY FK_16E0123DC9486A13');
        $this->addSql('ALTER TABLE PRODUIT DROP FOREIGN KEY FK_16E0123D9C17104D');
        $this->addSql('ALTER TABLE RESET_MDP DROP FOREIGN KEY FK_4FB96ABB50EAE44');
        $this->addSql('DROP TABLE ADRESSE');
        $this->addSql('DROP TABLE AVIS');
        $this->addSql('DROP TABLE CATEGORIE');
        $this->addSql('DROP TABLE COMMANDE');
        $this->addSql('DROP TABLE COULEUR');
        $this->addSql('DROP TABLE DECLINAISON');
        $this->addSql('DROP TABLE IMAGE');
        $this->addSql('DROP TABLE LIGNE_DE_COMMANDE');
        $this->addSql('DROP TABLE PAIEMENT');
        $this->addSql('DROP TABLE PANIER');
        $this->addSql('DROP TABLE PANIER_LIGNE');
        $this->addSql('DROP TABLE PRODUIT');
        $this->addSql('DROP TABLE RESET_MDP');
        $this->addSql('DROP TABLE UTILISATEUR');
    }
}
