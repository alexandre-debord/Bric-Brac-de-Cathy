import { useEffect, useState } from 'react';
import { Alert, Button, Form, Modal, Row, Col, Spinner } from 'react-bootstrap';
import { PlusLg } from 'react-bootstrap-icons';
import { useApi } from '../../hooks/useApi';

const VIDE = { rue: '', code_postal: '', ville: '', pays: 'France' };

export default function CompteAdresses() {
  const api = useApi();
  const [adresses, setAdresses] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState(null);
  const [message, setMessage] = useState(null);

  // Fenêtre d'ajout / de modification : null = fermée, sinon { id (null si ajout), champs }
  const [edition, setEdition] = useState(null);
  const [erreurEdition, setErreurEdition] = useState(null);
  const [envoi, setEnvoi] = useState(false);
  const [idSuppression, setIdSuppression] = useState(null);

  useEffect(() => {
    api('/api/adresses')
      .then((data) => setAdresses(data))
      .catch((err) => setErreur(err.message))
      .finally(() => setChargement(false));
  }, [api]);

  function ouvrirAjout() {
    setMessage(null);
    setErreurEdition(null);
    setEdition({ id: null, type: 'livraison', champs: { ...VIDE } });
  }

  function ouvrirModification(a) {
    setMessage(null);
    setErreurEdition(null);
    setEdition({
      id: a.id,
      type: a.type,
      champs: { rue: a.rue, code_postal: a.code_postal, ville: a.ville, pays: a.pays },
    });
  }

  function changerChamp(nom, valeur) {
    setEdition((e) => ({ ...e, champs: { ...e.champs, [nom]: valeur } }));
  }

  async function enregistrer(e) {
    e.preventDefault();
    setErreurEdition(null);
    setEnvoi(true);

    const corps = { type: edition.type, ...edition.champs };
    try {
      if (edition.id === null) {
        const creee = await api('/api/adresses', { method: 'POST', corps });
        setAdresses((prec) => [...prec, creee]);
        setMessage({ variant: 'success', texte: 'Adresse ajoutée.' });
      } else {
        const modifiee = await api(`/api/adresses/${edition.id}`, { method: 'PUT', corps });
        // Si l'adresse servait déjà à une commande, le serveur a créé une copie avec un NOUVEL id :
        // on remplace donc l'ancienne ligne par celle reçue, quel que soit son id.
        setAdresses((prec) => prec.map((a) => (a.id === edition.id ? modifiee : a)));
        setMessage({ variant: 'success', texte: 'Adresse modifiée.' });
      }
      setEdition(null);
    } catch (err) {
      setErreurEdition(err.message);
    } finally {
      setEnvoi(false);
    }
  }

  async function supprimer(a) {
    if (!window.confirm(`Supprimer l'adresse « ${a.rue}, ${a.ville} » ?`)) return;

    setMessage(null);
    setIdSuppression(a.id);
    try {
      await api(`/api/adresses/${a.id}`, { method: 'DELETE' });
      setAdresses((prec) => prec.filter((x) => x.id !== a.id));
      setMessage({ variant: 'success', texte: 'Adresse supprimée.' });
    } catch (err) {
      setMessage({ variant: 'danger', texte: err.message });
    } finally {
      setIdSuppression(null);
    }
  }

  return (
    <section className="compte-carte" aria-labelledby="titre-adresses">
      <h2 className="compte-carte-titre" id="titre-adresses">Mes adresses</h2>
      <p className="compte-carte-aide">
        Modifier ou supprimer une adresse ne change pas celle de vos commandes déjà passées.
      </p>

      {message && (
        <Alert variant={message.variant} dismissible onClose={() => setMessage(null)}>
          {message.texte}
        </Alert>
      )}

      {chargement ? (
        <Spinner animation="border" size="sm" role="status">
          <span className="visually-hidden">Chargement des adresses…</span>
        </Spinner>
      ) : erreur ? (
        <Alert variant="danger">{erreur}</Alert>
      ) : (
        <div className="compte-adresses">
          {adresses.map((a) => (
            <div key={a.id} className="compte-adresse">
              <address className="mb-0">
                <span className="compte-adresse-ligne">{a.rue}</span>
                <span className="compte-adresse-ligne">{a.code_postal} {a.ville}</span>
                <span className="compte-adresse-ligne doux">{a.pays}</span>
              </address>
              <div className="d-flex gap-2">
                <Button size="sm" variant="outline-secondary" onClick={() => ouvrirModification(a)}
                  aria-label={`Modifier l'adresse ${a.rue}, ${a.ville}`}>
                  Modifier
                </Button>
                <Button size="sm" variant="outline-danger" onClick={() => supprimer(a)}
                  disabled={idSuppression === a.id}
                  aria-label={`Supprimer l'adresse ${a.rue}, ${a.ville}`}>
                  {idSuppression === a.id ? 'Suppression…' : 'Supprimer'}
                </Button>
              </div>
            </div>
          ))}

          <button type="button" className="compte-ajouter" onClick={ouvrirAjout}>
            <PlusLg size={22} aria-hidden="true" />
            Ajouter une adresse
          </button>
        </div>
      )}

      {/* Fenêtre d'ajout / de modification */}
      <Modal show={edition !== null} onHide={() => !envoi && setEdition(null)} centered>
        {edition && (
          <Form onSubmit={enregistrer}>
            <Modal.Header closeButton>
              <Modal.Title as="h2" className="h5">
                {edition.id === null ? 'Nouvelle adresse' : "Modifier l'adresse"}
              </Modal.Title>
            </Modal.Header>
            <Modal.Body>
              {erreurEdition && <Alert variant="danger">{erreurEdition}</Alert>}

              <Form.Group className="mb-3" controlId="compte-rue">
                <Form.Label>Numéro et rue</Form.Label>
                <Form.Control required maxLength={255} autoComplete="street-address" autoFocus
                  placeholder="12 rue des Artisans"
                  value={edition.champs.rue} onChange={(e) => changerChamp('rue', e.target.value)} />
              </Form.Group>

              <Row>
                <Col sm={4}>
                  <Form.Group className="mb-3" controlId="compte-cp">
                    <Form.Label>Code postal</Form.Label>
                    <Form.Control required inputMode="numeric" pattern="\d{5}" maxLength={5} autoComplete="postal-code"
                      value={edition.champs.code_postal} onChange={(e) => changerChamp('code_postal', e.target.value)} />
                  </Form.Group>
                </Col>
                <Col sm={8}>
                  <Form.Group className="mb-3" controlId="compte-ville">
                    <Form.Label>Ville</Form.Label>
                    <Form.Control required maxLength={50} autoComplete="address-level2"
                      value={edition.champs.ville} onChange={(e) => changerChamp('ville', e.target.value)} />
                  </Form.Group>
                </Col>
              </Row>

              <Form.Group controlId="compte-pays">
                <Form.Label>Pays</Form.Label>
                <Form.Control required maxLength={50} autoComplete="country-name"
                  value={edition.champs.pays} onChange={(e) => changerChamp('pays', e.target.value)} />
              </Form.Group>
            </Modal.Body>
            <Modal.Footer>
              <Button variant="outline-secondary" onClick={() => setEdition(null)} disabled={envoi}>Annuler</Button>
              <Button type="submit" variant="bordeaux" disabled={envoi}>
                {envoi ? 'Enregistrement…' : 'Enregistrer'}
              </Button>
            </Modal.Footer>
          </Form>
        )}
      </Modal>
    </section>
  );
}