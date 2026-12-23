<?php

namespace App\Entity;

use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Serializer\Attribute\Ignore;

/**
 * Une photo, rattachée à une couleur (déclinaison) d'un produit.
 * Le fichier est stocké chez Cloudinary, on ne garde que son adresse.
 */
#[ORM\Entity]
#[ORM\Table(name: "IMAGE")]
class Image
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column(name: "id_image", type: "integer")]
    private ?int $id = null;

    #[ORM\Column(name: "url_image", type: "string", length: 250, nullable: true)]
    private ?string $urlImage = null;

    #[ORM\ManyToOne(targetEntity: Declinaison::class, inversedBy: "images")]
    #[ORM\JoinColumn(name: "id_declinaison", referencedColumnName: "id_declinaison", nullable: false, onDelete: "CASCADE")]
    #[Ignore]
    private Declinaison $declinaison;

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getUrlImage(): ?string
    {
        return $this->urlImage;
    }

    public function setUrlImage(?string $urlImage): static
    {
        $this->urlImage = $urlImage;

        return $this;
    }

    public function getDeclinaison(): Declinaison
    {
        return $this->declinaison;
    }

    public function setDeclinaison(Declinaison $declinaison): static
    {
        $this->declinaison = $declinaison;

        return $this;
    }
}