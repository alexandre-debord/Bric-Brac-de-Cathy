<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Auto-generated Migration: Please modify to your needs!
 */
final class Version20261222144703 extends AbstractMigration
{
    public function getDescription(): string
    {
        return '';
    }

    public function up(Schema $schema): void
    {
        // 1. Retirer l'ancien lien IMAGE → PRODUIT
        $this->addSql('ALTER TABLE image DROP FOREIGN KEY `image_ibfk_1`');
        $this->addSql('DROP INDEX IDX_3269C6EFF7384557 ON image');

        // 2. Photos d'un produit qui n'a aucune couleur : impossible de les rattacher, on les retire
        $this->addSql('DELETE FROM image WHERE NOT EXISTS (
            SELECT 1 FROM DECLINAISON d WHERE d.id_produit = image.id_produit
        )');

        // 3. Renommer la colonne : à ce moment, elle contient encore des numéros de PRODUIT
        $this->addSql('ALTER TABLE image CHANGE id_produit id_declinaison INT NOT NULL');

        // 4. Remplacer chaque numéro de produit par sa 1re couleur (la plus ancienne)
        $this->addSql('UPDATE image SET id_declinaison = (
            SELECT MIN(d.id_declinaison) FROM DECLINAISON d WHERE d.id_produit = image.id_declinaison
        )');

        // 5. Nouveau lien IMAGE → DECLINAISON
        $this->addSql('ALTER TABLE image ADD CONSTRAINT FK_3269C6EF96883256 FOREIGN KEY (id_declinaison) REFERENCES DECLINAISON (id_declinaison) ON DELETE CASCADE');
        $this->addSql('CREATE INDEX IDX_3269C6EF96883256 ON image (id_declinaison)');

        // 6. Photo principale du produit (vide au départ : choix automatique)
        $this->addSql('ALTER TABLE produit ADD id_image_principale INT DEFAULT NULL');
        $this->addSql('ALTER TABLE produit ADD CONSTRAINT FK_16E0123D9C17104D FOREIGN KEY (id_image_principale) REFERENCES IMAGE (id_image) ON DELETE SET NULL');
        $this->addSql('CREATE INDEX IDX_16E0123D9C17104D ON produit (id_image_principale)');
    }

    public function down(Schema $schema): void
    {
        // Revenir en arrière perdrait l'information « quelle photo va avec quelle couleur »
        $this->throwIrreversibleMigrationException('Les photos sont maintenant rattachées aux couleurs.');
    }
}
