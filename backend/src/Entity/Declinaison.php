<?php

namespace App\Entity;

use Doctrine\DBAL\Types\Types;
use Doctrine\Common\Collections\ArrayCollection;
use Doctrine\Common\Collections\Collection;
use Doctrine\ORM\Mapping as ORM;
use ApiPlatform\Metadata\ApiProperty;
use ApiPlatform\Metadata\ApiResource;
use ApiPlatform\Metadata\Get;
use ApiPlatform\Metadata\GetCollection;
use Symfony\Bridge\Doctrine\Validator\Constraints\UniqueEntity;

#[ApiResource(
    operations: [
        new Get(),
        new GetCollection(),
    ]
)]

#[ORM\Entity]
#[ORM\Table(name: 'DECLINAISON')]
#[ORM\UniqueConstraint(name: 'uniq_declinaison_produit_couleur', columns: ['id_produit', 'id_couleur'])]
#[UniqueEntity(
    fields: ['produit', 'couleur'],
    message: 'Cette couleur existe déjà pour ce produit.',
    errorPath: 'couleur'
)]
class Declinaison
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column(name: "id_declinaison", type: "integer")]
    private ?int $id = null;

    #[ORM\Column(type: "decimal", precision: 15, scale: 2, nullable: true)]
    private ?string $prix = null;

    #[ORM\Column(type: "integer", nullable: true)]
    private ?int $stock = null;

    #[ORM\ManyToOne(targetEntity: Produit::class, inversedBy: "declinaisons")]
    #[ORM\JoinColumn(name: "id_produit", referencedColumnName: "id_produit", nullable: false, onDelete: "CASCADE")]
    private Produit $produit;

    #[ApiProperty(readableLink: true)]
    #[ORM\ManyToOne(targetEntity: Couleur::class)]
    #[ORM\JoinColumn(name: "id_couleur", referencedColumnName: "id_couleur", nullable: false)]
    private Couleur $couleur;

    /** Photos de cette couleur, dans l'ordre d'ajout */
    #[ApiProperty(readableLink: true)]
    #[ORM\OneToMany(mappedBy: "declinaison", targetEntity: Image::class, cascade: ["remove"], orphanRemoval: true)]
    #[ORM\OrderBy(["id" => "ASC"])]
    private Collection $images;

    public function __construct()
    {
        $this->images = new ArrayCollection();
    }
    // getters/setters

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getPrix(): ?string
    {
        return $this->prix;
    }

    public function setPrix(?string $prix): static
    {
        $this->prix = $prix;

        return $this;
    }

    public function getStock(): ?int
    {
        return $this->stock;
    }

    public function setStock(?int $stock): static
    {
        $this->stock = $stock;

        return $this;
    }

    public function getProduit(): ?Produit
    {
        return $this->produit;
    }

    public function setProduit(?Produit $produit): static
    {
        $this->produit = $produit;

        return $this;
    }

    public function getCouleur(): ?Couleur
    {
        return $this->couleur;
    }

    public function setCouleur(?Couleur $couleur): static
    {
        $this->couleur = $couleur;

        return $this;
    }

    /**
     * @return Collection<int, Image>
     */
    public function getImages(): Collection
    {
        return $this->images;
    }
}