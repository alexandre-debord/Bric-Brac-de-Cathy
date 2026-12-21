import { useEffect, useState } from 'react';
import { useApi } from '../../hooks/useApi';
import { Spinner, Alert, Table, Form, Button } from 'react-bootstrap';
import { Search } from 'react-bootstrap-icons';
import { resumePrix } from '../../utils/resumePrix';
import { formaterPrix } from '../../utils/formaterPrix';
import { urlImageProduit } from '../../utils/urlImageProduit';
import { Link } from 'react-router-dom';
import PaginationAdmin from '../../components/admin/PaginationAdmin';

const PAR_PAGE = 5;
const SEUIL_STOCK_BAS = 2;

// Minuscules et sans accents : « bracelet » trouve « Bracélet », « boucle » trouve « Boucles »
function normaliser(texte) {
  return (texte ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

function stockTotal(produit) {
  if (!produit?.declinaisons || !Array.isArray(produit.declinaisons)) {
    return 0;
  }

  return produit.declinaisons.reduce((cumul, declinaison) => {
    return cumul + (declinaison.stock ?? 0);
  }, 0);
}

function alerteStock(produit) {
  const total = stockTotal(produit);

  if (total === 0) {
    return 'epuise';
  }

  if (total <= SEUIL_STOCK_BAS) {
    return 'bas';
  }

  return null;
}

export default function AdminProduits() {
  const callApi = useApi();

  const [produits, setProduits] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState(null);

  const [recherche, setRecherche] = useState('');
  const [categorie, setCategorie] = useState('');
  const [page, setPage] = useState(1);

  // Nouveaux états pour la gestion de la mutation d'activation
  const [idEnCours, setIdEnCours] = useState(null);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    setChargement(true);
    setErreur(null);

    callApi('/api/produits')
      .then((data) => setProduits(data))
      .catch((err) => setErreur(err.message || 'Impossible de charger les produits.'))
      .finally(() => setChargement(false));
  }, [callApi]);

  const produitsFiltres = produits.filter((produit) => {
    const correspondTexte = normaliser(produit.nomDuProduit).includes(normaliser(recherche).trim());

    const correspondCategorie = !categorie || produit.categorie?.id === Number(categorie);

    return correspondTexte && correspondCategorie;
  });

  // Si la page demandée n'existe plus, on se place sur la dernière
  const nombrePages = Math.max(1, Math.ceil(produitsFiltres.length / PAR_PAGE));
  const pageActuelle = Math.min(page, nombrePages);
  const debut = (pageActuelle - 1) * PAR_PAGE;
  const produitsPage = produitsFiltres.slice(debut, debut + PAR_PAGE);

  const categoriesMap = new Map();
  produits.forEach((p) => {
    if (p.categorie) {
      categoriesMap.set(p.categorie.id, p.categorie.nomCategorie);
    }
  });
  const listeCategories = Array.from(categoriesMap.entries()).map(([id, nom]) => ({ id, nom }));

  const gererChangementRecherche = (texte) => {
    setRecherche(texte);
    setPage(1);
  };

  const gererChangementCategorie = (idCategorie) => {
    setCategorie(idCategorie);
    setPage(1);
  };

  // Fonction asynchrone basculerActif pour traiter le PATCH
  const basculerActif = async (produit) => {
    if (produit.actif) {
      const confirmation = window.confirm("Ce produit ne sera plus visible dans la boutique. Continuer ?");
      if (!confirmation) return;
    }

    setMessage(null);
    setIdEnCours(produit.id);

    try {
      const data = await callApi(`/api/produits/${produit.id}/actif`, {
        method: 'PATCH',
        corps: { actif: !produit.actif }
      });

      // Mutation locale d'une seule ligne
      setProduits((prec) =>
        prec.map((p) => (p.id === data.id ? { ...p, actif: data.actif } : p))
      );

      setMessage({
        variant: 'success',
        texte: `Le produit "${produit.nomDuProduit}" a bien été ${data.actif ? 'activé' : 'désactivé'}.`
      });
    } catch (err) {
      setMessage({
        variant: 'danger',
        texte: err.message || 'Une erreur est survenue lors du changement de statut.'
      });
    } finally {
      setIdEnCours(null);
    }
  };

  if (chargement) {
    return (
      <div className="text-center my-5">
        <Spinner animation="border" role="status" className="admin-spinner">
          <span className="visually-hidden">Chargement des produits…</span>
        </Spinner>
      </div>
    );
  }

  if (erreur) {
    return <Alert variant="danger" className="my-4">{erreur}</Alert>;
  }

  return (
    <>
      <div className="admin-detail-entete">
        <div>
          <h1 className="admin-titre">Gestion des produits</h1>
          <p className="admin-sous-titre mb-0">Ajoutez, modifiez et organisez vos créations.</p>
        </div>
        <Link to="/admin/produits/nouveau" className="admin-btn-principal text-decoration-none">
          + Ajouter un produit
        </Link>
      </div>

      {/* Barre d'outils : recherche + filtre */}
      <div className="admin-outils">
        <div className="admin-recherche">
          <Search size={14} aria-hidden="true" />
          <Form.Control
            type="search"
            placeholder="Rechercher un produit…"
            aria-label="Rechercher un produit"
            value={recherche}
            onChange={(e) => gererChangementRecherche(e.target.value)}
          />
        </div>
        <Form.Select
          className="admin-filtre"
          aria-label="Filtrer par catégorie"
          value={categorie}
          onChange={(e) => gererChangementCategorie(e.target.value)}
        >
          <option value="">Toutes les catégories</option>
          {listeCategories.map((c) => (
            <option key={c.id} value={c.id}>{c.nom}</option>
          ))}
        </Form.Select>
      </div>

      {/* Rendu des alertes de confirmation d'action */}
      {message && (
        <Alert variant={message.variant} dismissible onClose={() => setMessage(null)} className="my-3">
          {message.texte}
        </Alert>
      )}

      {produitsFiltres.length === 0 ? (
        <p className="text-muted mt-3">Aucun produit ne correspond à votre recherche.</p>
      ) : (
        <div className="admin-carte">
          <Table responsive hover className="admin-table mb-0">
            <thead>
              <tr>
                <th><span className="visually-hidden">Image</span></th>
                <th>Nom</th>
                <th>Catégorie</th>
                <th className="text-end">Prix</th>
                <th className="text-center">Stock</th>
                <th>Statut</th>
                <th className="text-end"><span className="visually-hidden">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {produitsPage.map((produit) => {
                const prix = resumePrix(produit.declinaisons);
                const image = urlImageProduit(produit);
                const alerte = alerteStock(produit);

                return (
                  <tr key={produit.id}>
                    <td className="admin-cellule-image">
                      {image
                        ? <img src={image} alt="" className="admin-miniature" />
                        : <span className="admin-miniature admin-miniature-vide" />}
                    </td>
                    <td className="fw-semibold">{produit.nomDuProduit}</td>
                    <td className="admin-texte-doux">{produit.categorie?.nomCategorie}</td>
                    <td className="text-end admin-numero">
                      {prix && <>{prix.plusieursPrix && 'dès '}{formaterPrix(prix.min)}</>}
                    </td>
                    <td className="text-center">
                      <span className={alerte ? 'admin-stock-alerte' : ''}>{stockTotal(produit)}</span>
                      {alerte === 'epuise' && <span className="badge text-bg-danger ms-2">Épuisé</span>}
                      {alerte === 'bas' && <span className="badge text-bg-warning ms-2">Stock bas</span>}
                    </td>
                    <td>
                      <span className={`badge ${produit.actif ? 'text-bg-success' : 'text-bg-secondary'}`}>
                        {produit.actif ? 'Actif' : 'Inactif'}
                      </span>
                    </td>
                    <td className="text-end">
                      <div className="d-inline-flex align-items-center gap-2">
                        <Button
                          size="sm"
                          variant={produit.actif ? 'outline-secondary' : 'outline-success'}
                          onClick={() => basculerActif(produit)}
                          disabled={idEnCours === produit.id}
                        >
                          {idEnCours === produit.id
                            ? (
                              <Spinner animation="border" size="sm">
                                <span className="visually-hidden">Envoi en cours…</span>
                              </Spinner>
                            )
                            : produit.actif ? 'Désactiver' : 'Activer'}
                        </Button>
                        <Link to={`/admin/produits/${produit.id}`} className="admin-btn-voir">Modifier</Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </Table>

          <PaginationAdmin
            page={pageActuelle}
            nombrePages={nombrePages}
            onChange={setPage}
            resume={`${debut + 1} à ${debut + produitsPage.length} sur ${produitsFiltres.length} produit${produitsFiltres.length > 1 ? 's' : ''}`}
          />
        </div>
      )}
    </>
  );
}