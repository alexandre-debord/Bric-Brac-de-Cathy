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
use Symfony\Component\Serializer\Attribute\Ignore;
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

    /**
     * Photo choisie par l'admin pour le catalogue (une des photos de ses couleurs).
     * Si la photo est supprimée, la base remet la colonne à NULL.
     */
    #[ORM\ManyToOne(targetEntity: Image::class)]
    #[ORM\JoinColumn(name: "id_image_principale", referencedColumnName: "id_image", nullable: true, onDelete: "SET NULL")]
    #[Ignore]
    private ?Image $imagePrincipale = null;

    public function __construct()
    {
        $this->declinaisons = new ArrayCollection();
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

    public function getImagePrincipale(): ?Image
    {
        return $this->imagePrincipale;
    }

    public function setImagePrincipale(?Image $image): static
    {
        $this->imagePrincipale = $image;

        return $this;
    }

    /** Id de la photo choisie par l'admin (null si aucune) : sert à l'admin et à la fiche produit */
    public function getIdImagePrincipale(): ?int
    {
        return $this->imagePrincipale?->getId();
    }

    /**
     * Adresse de la photo à montrer dans le catalogue :
     * la photo choisie, sinon la 1re photo de la 1re couleur en stock,
     * sinon la 1re photo trouvée. Null si le produit n'a aucune photo.
     */
    public function getUrlImagePrincipale(): ?string
    {
        if ($this->imagePrincipale !== null) {
            return $this->imagePrincipale->getUrlImage();
        }

        $secours = null;
        foreach ($this->declinaisons as $declinaison) {
            $premiere = $declinaison->getImages()->first();
            if ($premiere === false) {
                continue;
            }
            if ($declinaison->getStock() > 0) {
                return $premiere->getUrlImage();
            }
            $secours ??= $premiere->getUrlImage();
        }

        return $secours;
    }
}