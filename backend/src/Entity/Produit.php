<?php

namespace App\Entity;

use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;
use Doctrine\Common\Collections\ArrayCollection;
use Doctrine\Common\Collections\Collection;
use ApiPlatform\Metadata\ApiResource;
use ApiPlatform\Doctrine\Orm\Filter\SearchFilter;
use ApiPlatform\Metadata\ApiFilter;
use ApiPlatform\Metadata\ApiProperty;
use ApiPlatform\Metadata\GetCollection;
use ApiPlatform\Metadata\Get;
use Symfony\Component\Validator\Constraints as Assert;

#[ApiResource(
    operations: [
        new GetCollection(),
        new Get(),
    ],
    paginationEnabled: false
)]
#[ORM\Entity]
#[ORM\Table(name: "PRODUIT")]
#[ApiFilter(SearchFilter::class, properties: ['nomDuProduit' => 'partial', 'categorie' => 'exact'])]
class Produit
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column(name: "id_produit", type: "integer")]
    private ?int $id = null;

    #[ORM\Column(type: 'string', length: 50)]
    #[Assert\NotBlank(message: 'Le nom du produit est obligatoire.')]
    #[Assert\Length(
        max: 50,
        maxMessage: 'Le nom du produit ne peut pas dépasser {{ limit }} caractères.'
    )]
    private ?string $nomDuProduit = null;

    #[ORM\Column(type: "text", nullable: true)]
    #[Assert\NotBlank(message: 'La description du produit est obligatoire.')]
    private ?string $description = null;

    #[ORM\Column(name: "creation_produit", type: "datetime_immutable", nullable: true)]
    private ?\DateTimeInterface $creationProduit = null;

    // Ajout de la propriété actif (initialisée à true pour PHP)
    #[ORM\Column(type: "boolean", options: ["default" => true])]
    private bool $actif = true;

    #[ORM\ManyToOne(targetEntity: Categorie::class)]
    #[ORM\JoinColumn(name: "id_categorie", referencedColumnName: "id_categorie", nullable: false)]
    private Categorie $categorie;

    #[ApiProperty(readableLink: true)]
    #[ORM\OneToMany(mappedBy: "produit", targetEntity: Declinaison::class, cascade: ["remove"], orphanRemoval: true)]
    private Collection $declinaisons;

    #[ORM\OneToMany(mappedBy: "produit", targetEntity: Image::class, cascade: ["remove"], orphanRemoval: true)]
    private Collection $images;

    public function __construct()
    {
        $this->declinaisons = new ArrayCollection();
        $this->images = new ArrayCollection();
    }

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getNomDuProduit(): ?string
    {
        return $this->nomDuProduit;
    }

    public function setNomDuProduit(string $nomDuProduit): static
    {
        $this->nomDuProduit = $nomDuProduit;

        return $this;
    }

    public function getDescription(): ?string
    {
        return $this->description;
    }

    public function setDescription(?string $description): static
    {
        $this->description = $description;

        return $this;
    }

    public function getCreationProduit(): ?\DateTimeInterface
    {
        return $this->creationProduit;
    }

    public function setCreationProduit(?\DateTimeInterface $creationProduit): static
    {
        $this->creationProduit = $creationProduit;

        return $this;
    }

    // Getter pour le booléen utilisant la convention "is..."
    public function isActif(): bool
    {
        return $this->actif;
    }

    // Setter pour le booléen
    public function setActif(bool $actif): static
    {
        $this->actif = $actif;

        return $this;
    }

    public function getCategorie(): ?Categorie
    {
        return $this->categorie;
    }

    public function setCategorie(?Categorie $categorie): static
    {
        $this->categorie = $categorie;

        return $this;
    }

    /**
     * @return Collection<int, Declinaison>
     */
    public function getDeclinaisons(): Collection
    {
        return $this->declinaisons;
    }

    public function addDeclinaison(Declinaison $declinaison): static
    {
        if (!$this->declinaisons->contains($declinaison)) {
            $this->declinaisons->add($declinaison);
            $declinaison->setProduit($this);
        }

        return $this;
    }

    public function removeDeclinaison(Declinaison $declinaison): static
    {
        if ($this->declinaisons->removeElement($declinaison)) {
            if ($declinaison->getProduit() === $this) {
                $declinaison->setProduit(null);
            }
        }

        return $this;
    }

    /**
     * @return Collection<int, Image>
     */
    public function getImages(): Collection
    {
        return $this->images;
    }

    public function addImage(Image $image): static
    {
        if (!$this->images->contains($image)) {
            $this->images->add($image);
            $image->setProduit($this);
        }

        return $this;
    }

    public function removeImage(Image $image): static
    {
        if ($this->images->removeElement($image)) {
            if ($image->getProduit() === $this) {
                $image->setProduit(null);
            }
        }

        return $this;
    }
}
