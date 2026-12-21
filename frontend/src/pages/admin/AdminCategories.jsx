import { useEffect, useState } from 'react';
import { useApi } from '../../hooks/useApi';
import { Spinner, Alert, Table, Form, Button, Modal, Dropdown } from 'react-bootstrap';
import { ThreeDotsVertical } from 'react-bootstrap-icons';

// Limites = la "length" des colonnes dans Categorie.php (mêmes valeurs que le contrôleur)
const NOM_MAX = 20;
const DESCRIPTION_MAX = 50;

// Le serveur renvoie un tableau de messages par champ : on les met bout à bout
function texteErreur(valeur) {
  if (!valeur) return null;
  return Array.isArray(valeur) ? valeur.join(' ') : valeur;
}

function trierParNom(liste) {
  return [...liste].sort((a, b) => a.nomCategorie.localeCompare(b.nomCategorie, 'fr'));
}

export default function AdminCategories() {
  const callApi = useApi();

  const [categories, setCategories] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState(null);
  const [message, setMessage] = useState(null);

  // Formulaire d'ajout
  const [nom, setNom] = useState('');
  const [description, setDescription] = useState('');
  const [erreursAjout, setErreursAjout] = useState({});
  const [ajoutEnCours, setAjoutEnCours] = useState(false);

  // Modification dans une fenêtre (modale) : la catégorie modifiée, ou null si fermée
  const [categorieEdition, setCategorieEdition] = useState(null);
  const [nomEdition, setNomEdition] = useState('');
  const [descriptionEdition, setDescriptionEdition] = useState('');
  const [erreursEdition, setErreursEdition] = useState({});

  const [enregistrementEnCours, setEnregistrementEnCours] = useState(false);

  // Id de la ligne en cours de suppression
  const [idEnCours, setIdEnCours] = useState(null);

  useEffect(() => {
    setChargement(true);
    setErreur(null);

    // limit=100 : l'API pagine par 10 par défaut, on veut toutes les catégories
    callApi('/api/categories?limit=100')
      .then((reponse) => setCategories(trierParNom(reponse.data)))
      .catch((err) => setErreur(err.message || 'Impossible de charger les catégories.'))
      .finally(() => setChargement(false));
  }, [callApi]);

  async function ajouter(e) {
    e.preventDefault();
    setMessage(null);
    setErreursAjout({});
    setAjoutEnCours(true);

    try {
      const creee = await callApi('/api/categories', {
        method: 'POST',
        corps: { nomCategorie: nom, description },
      });
      setCategories((prec) => trierParNom([...prec, creee]));
      setNom('');
      setDescription('');
      setMessage({ variant: 'success', texte: `La catégorie « ${creee.nomCategorie} » a été ajoutée.` });
    } catch (err) {
      if (err.champs) {
        setErreursAjout(err.champs);
      } else {
        setMessage({ variant: 'danger', texte: err.message });
      }
    } finally {
      setAjoutEnCours(false);
    }
  }

  function commencerEdition(categorie) {
    setMessage(null);
    setCategorieEdition(categorie);
    setNomEdition(categorie.nomCategorie);
    setDescriptionEdition(categorie.description ?? '');
    setErreursEdition({});
  }

  function fermerEdition() {
    if (enregistrementEnCours) return;
    setCategorieEdition(null);
    setErreursEdition({});
  }

  async function enregistrer(e) {
    e.preventDefault();
    setMessage(null);
    setErreursEdition({});
    setEnregistrementEnCours(true);

    try {
      const modifiee = await callApi(`/api/categories/${categorieEdition.id}`, {
        method: 'PUT',
        corps: { nomCategorie: nomEdition, description: descriptionEdition },
      });
      setCategories((prec) => trierParNom(prec.map((c) => (c.id === modifiee.id ? modifiee : c))));
      setCategorieEdition(null);
      setMessage({ variant: 'success', texte: `La catégorie « ${modifiee.nomCategorie} » a été modifiée.` });
    } catch (err) {
      if (err.champs) {
        setErreursEdition(err.champs);
      } else {
        setErreursEdition({ general: err.message });
      }
    } finally {
      setEnregistrementEnCours(false);
    }
  }

  async function supprimer(categorie) {
    if (!window.confirm(`Supprimer la catégorie « ${categorie.nomCategorie} » ?`)) return;

    setMessage(null);
    setIdEnCours(categorie.id);

    try {
      await callApi(`/api/categories/${categorie.id}`, { method: 'DELETE' });
      setCategories((prec) => prec.filter((c) => c.id !== categorie.id));
      setMessage({ variant: 'success', texte: `La catégorie « ${categorie.nomCategorie} » a été supprimée.` });
    } catch (err) {
      // 409 : la catégorie contient des produits, le message du serveur l'explique
      setMessage({ variant: 'danger', texte: err.message });
    } finally {
      setIdEnCours(null);
    }
  }

  if (chargement) {
    return (
      <div className="text-center my-5">
        <Spinner animation="border" role="status" className="admin-spinner">
          <span className="visually-hidden">Chargement des catégories…</span>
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
          <h1 className="admin-titre">Gestion des catégories</h1>
          <p className="admin-sous-titre mb-0">Organisez vos créations par catégorie.</p>
        </div>
      </div>

      {message && (
        <Alert variant={message.variant} dismissible onClose={() => setMessage(null)} className="my-3">
          {message.texte}
        </Alert>
      )}

      {/* Formulaire d'ajout */}
      <div className="admin-carte admin-carte-padding mb-4">
        <h2 className="admin-carte-titre px-0 pt-0">Ajouter une catégorie</h2>
        <Form onSubmit={ajouter} noValidate>
          <div className="row g-3 align-items-start">
            <Form.Group className="col-md-4" controlId="ajout-nom">
              <Form.Label>Nom</Form.Label>
              <Form.Control
                value={nom}
                maxLength={NOM_MAX}
                onChange={(e) => setNom(e.target.value)}
                isInvalid={Boolean(erreursAjout.nomCategorie)}
                required
              />
              <Form.Control.Feedback type="invalid">{texteErreur(erreursAjout.nomCategorie)}</Form.Control.Feedback>
            </Form.Group>

            <Form.Group className="col-md-6" controlId="ajout-description">
              <Form.Label>Description <span className="admin-texte-doux">(facultative)</span></Form.Label>
              <Form.Control
                value={description}
                maxLength={DESCRIPTION_MAX}
                onChange={(e) => setDescription(e.target.value)}
                isInvalid={Boolean(erreursAjout.description)}
              />
              <Form.Control.Feedback type="invalid">{texteErreur(erreursAjout.description)}</Form.Control.Feedback>
            </Form.Group>

            <div className="col-md-2 d-flex align-items-end">
              <Button type="submit" className="admin-btn-principal w-100 mt-md-4" disabled={ajoutEnCours || nom.trim() === ''}>
                {ajoutEnCours ? 'Ajout…' : 'Ajouter'}
              </Button>
            </div>
          </div>
        </Form>
      </div>

      {/* Liste */}
      {categories.length === 0 ? (
        <p className="text-muted">Aucune catégorie pour l'instant : ajoutez la première ci-dessus.</p>
      ) : (
        <div className="admin-carte">
          <Table responsive hover className="admin-table mb-0">
            <thead>
              <tr>
                <th>Nom</th>
                <th className="d-none d-md-table-cell">Description</th>
                <th className="text-end"><span className="visually-hidden">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {categories.map((categorie) => {
                const occupe = idEnCours === categorie.id;

                return (
                  <tr key={categorie.id}>
                    <td className="fw-semibold">
                      {categorie.nomCategorie}
                      {/* Sur mobile, la description passe sous le nom */}
                      {categorie.description && (
                        <div className="d-md-none admin-texte-doux fw-normal small">{categorie.description}</div>
                      )}
                    </td>
                    <td className="admin-texte-doux d-none d-md-table-cell">{categorie.description || '—'}</td>
                    <td className="text-end">
                      {/* Ordinateur : deux boutons visibles */}
                      <div className="d-none d-md-inline-flex align-items-center gap-2">
                        <Button size="sm" variant="outline-secondary" onClick={() => commencerEdition(categorie)} disabled={idEnCours !== null}>
                          Modifier
                        </Button>
                        <Button size="sm" variant="outline-danger" onClick={() => supprimer(categorie)} disabled={idEnCours !== null}>
                          {occupe ? 'Suppression…' : 'Supprimer'}
                        </Button>
                      </div>

                      {/* Mobile : un menu ⋮ */}
                      <Dropdown align="end" className="d-md-none">
                        <Dropdown.Toggle
                          size="sm"
                          variant="outline-secondary"
                          className="admin-toggle-actions"
                          aria-label={`Actions pour ${categorie.nomCategorie}`}
                          disabled={idEnCours !== null}
                        >
                          {occupe
                            ? <Spinner animation="border" size="sm"><span className="visually-hidden">Suppression…</span></Spinner>
                            : <ThreeDotsVertical aria-hidden="true" />}
                        </Dropdown.Toggle>
                        <Dropdown.Menu>
                          <Dropdown.Item as="button" onClick={() => commencerEdition(categorie)}>Modifier</Dropdown.Item>
                          <Dropdown.Item as="button" className="text-danger" onClick={() => supprimer(categorie)}>Supprimer</Dropdown.Item>
                        </Dropdown.Menu>
                      </Dropdown>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
          <div className="admin-pied-tableau">
            <span className="admin-texte-doux">{categories.length} catégorie{categories.length > 1 ? 's' : ''}</span>
          </div>
        </div>
      )}
      {/* Fenêtre de modification */}
      <Modal show={categorieEdition !== null} onHide={fermerEdition} centered>
        <Form onSubmit={enregistrer} noValidate>
          <Modal.Header closeButton>
            <Modal.Title as="h2" className="h5">Modifier la catégorie</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            {erreursEdition.general && <Alert variant="danger">{erreursEdition.general}</Alert>}

            <Form.Group className="mb-3" controlId="edition-nom">
              <Form.Label>Nom</Form.Label>
              <Form.Control
                value={nomEdition}
                maxLength={NOM_MAX}
                onChange={(e) => setNomEdition(e.target.value)}
                isInvalid={Boolean(erreursEdition.nomCategorie)}
                autoFocus
              />
              <Form.Control.Feedback type="invalid">{texteErreur(erreursEdition.nomCategorie)}</Form.Control.Feedback>
            </Form.Group>

            <Form.Group controlId="edition-description">
              <Form.Label>Description <span className="admin-texte-doux">(facultative)</span></Form.Label>
              <Form.Control
                value={descriptionEdition}
                maxLength={DESCRIPTION_MAX}
                onChange={(e) => setDescriptionEdition(e.target.value)}
                isInvalid={Boolean(erreursEdition.description)}
              />
              <Form.Control.Feedback type="invalid">{texteErreur(erreursEdition.description)}</Form.Control.Feedback>
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="outline-secondary" onClick={fermerEdition} disabled={enregistrementEnCours}>Annuler</Button>
            <Button type="submit" className="admin-btn-principal" disabled={enregistrementEnCours || nomEdition.trim() === ''}>
              {enregistrementEnCours ? 'Enregistrement…' : 'Enregistrer'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </>
  );
}