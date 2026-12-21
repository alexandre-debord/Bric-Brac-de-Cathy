import { useEffect, useState } from 'react';
import { Alert, Button, Form, Table } from 'react-bootstrap';
import { useApi } from '../../hooks/useApi';
import '../../css/AdminProduit.css';

// Prix pour un champ texte : "12.50" → "12,50"
const prixAffiche = (prix) => (prix == null ? '' : String(prix).replace('.', ','));

// Le serveur renvoie un tableau de messages par champ : on garde le premier
const premier = (liste) => (Array.isArray(liste) ? liste[0] : liste) ?? null;

export default function GestionDeclinaisons({ idProduit, declinaisonsInitiales }) {
  const api = useApi();

  // Chaque ligne garde ses valeurs saisies (prix, stock) à côté des valeurs enregistrées
  const versLigne = (d) => ({ ...d, prixSaisi: prixAffiche(d.prix), stockSaisi: String(d.stock ?? 0) });
  const [lignes, setLignes] = useState(() => (declinaisonsInitiales ?? []).map(versLigne));
  const [message, setMessage] = useState(null);
  const [erreursLigne, setErreursLigne] = useState({}); // { [id]: { prix, stock } }
  const [idEnCours, setIdEnCours] = useState(null);

  // Ajout
  const [couleur, setCouleur] = useState('');
  const [prix, setPrix] = useState('');
  const [stock, setStock] = useState('1');
  const [erreursAjout, setErreursAjout] = useState({});
  const [ajoutEnCours, setAjoutEnCours] = useState(false);

  // Couleurs existantes, proposées pendant la saisie (liste publique, non bloquante)
  const [suggestions, setSuggestions] = useState([]);
  useEffect(() => {
    api('/api/couleurs')
      .then((data) => setSuggestions(Array.isArray(data) ? data.map((c) => c.choixCouleur).filter(Boolean) : []))
      .catch(() => setSuggestions([]));
  }, [api]);

  function changerLigne(id, champ, valeur) {
    setLignes((prec) => prec.map((l) => (l.id === id ? { ...l, [champ]: valeur } : l)));
  }

  // Un champ vide ou non numérique part tel quel : le serveur répondra 400 avec un message clair
  const versEntier = (texte) => (/^\d+$/.test(texte.trim()) ? Number(texte) : texte);

  async function ajouter(e) {
    e.preventDefault();
    setMessage(null);
    setErreursAjout({});
    setAjoutEnCours(true);
    try {
      const creee = await api(`/api/produits/${idProduit}/declinaisons`, {
        method: 'POST',
        corps: { couleur, prix, stock: versEntier(stock) },
      });
      setLignes((prec) => [...prec, versLigne(creee)]);
      setCouleur('');
      setPrix('');
      setStock('1');
      setMessage({ variant: 'success', texte: `Couleur « ${creee.couleur.choixCouleur} » ajoutée.` });
    } catch (err) {
      if (err.champs) setErreursAjout(err.champs);
      else setMessage({ variant: 'danger', texte: err.message });
    } finally {
      setAjoutEnCours(false);
    }
  }

  async function enregistrer(ligne) {
    setMessage(null);
    setErreursLigne((prec) => ({ ...prec, [ligne.id]: {} }));
    setIdEnCours(ligne.id);
    try {
      const modifiee = await api(`/api/produits/${idProduit}/declinaisons/${ligne.id}`, {
        method: 'PATCH',
        corps: { prix: ligne.prixSaisi, stock: versEntier(ligne.stockSaisi) },
      });
      setLignes((prec) => prec.map((l) => (l.id === modifiee.id ? versLigne(modifiee) : l)));
      setMessage({ variant: 'success', texte: `« ${modifiee.couleur.choixCouleur} » mise à jour.` });
    } catch (err) {
      if (err.champs) setErreursLigne((prec) => ({ ...prec, [ligne.id]: err.champs }));
      else setMessage({ variant: 'danger', texte: err.message });
    } finally {
      setIdEnCours(null);
    }
  }

  async function supprimer(ligne) {
    if (!window.confirm(`Supprimer la couleur « ${ligne.couleur.choixCouleur} » ?`)) return;

    setMessage(null);
    setIdEnCours(ligne.id);
    try {
      await api(`/api/produits/${idProduit}/declinaisons/${ligne.id}`, { method: 'DELETE' });
      setLignes((prec) => prec.filter((l) => l.id !== ligne.id));
      setMessage({ variant: 'success', texte: `Couleur « ${ligne.couleur.choixCouleur} » supprimée.` });
    } catch (err) {
      // 409 : déjà vendue, le message du serveur conseille de mettre le stock à 0
      setMessage({ variant: 'danger', texte: err.message });
    } finally {
      setIdEnCours(null);
    }
  }

  // La ligne a-t-elle été modifiée depuis le dernier enregistrement ?
  const modifiee = (l) => l.prixSaisi !== prixAffiche(l.prix) || l.stockSaisi !== String(l.stock ?? 0);

  return (
    <div className="admin-carte admin-carte-padding mt-4">
      <h2 className="admin-carte-titre">Couleurs, prix et stock</h2>
      <p className="admin-texte-doux">
        Chaque couleur a son prix et son stock. Un produit sans couleur ne peut pas être acheté.
      </p>

      {message && (
        <Alert variant={message.variant} dismissible onClose={() => setMessage(null)}>
          {message.texte}
        </Alert>
      )}

      {lignes.length === 0 ? (
        <Alert variant="warning" className="mb-0">
          Aucune couleur pour l'instant : ce produit n'est pas encore achetable.
        </Alert>
      ) : (
        <Table responsive className="admin-table decl-table mb-0">
          <thead>
            <tr>
              <th>Couleur</th>
              <th>Prix (€)</th>
              <th>Stock</th>
              <th className="text-end"><span className="visually-hidden">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {lignes.map((l) => {
              const erreurs = erreursLigne[l.id] ?? {};
              const occupe = idEnCours === l.id;
              return (
                <tr key={l.id}>
                  <td className="fw-semibold">
                    {l.couleur.choixCouleur}
                    {l.stock === 0 && <span className="badge text-bg-danger ms-2">Épuisé</span>}
                  </td>
                  <td>
                    <Form.Control
                      size="sm"
                      inputMode="decimal"
                      aria-label={`Prix de la couleur ${l.couleur.choixCouleur}`}
                      value={l.prixSaisi}
                      onChange={(e) => changerLigne(l.id, 'prixSaisi', e.target.value)}
                      isInvalid={Boolean(erreurs.prix)}
                    />
                    <Form.Control.Feedback type="invalid">{premier(erreurs.prix)}</Form.Control.Feedback>
                  </td>
                  <td>
                    <Form.Control
                      size="sm"
                      type="number"
                      min={0}
                      step={1}
                      aria-label={`Stock de la couleur ${l.couleur.choixCouleur}`}
                      value={l.stockSaisi}
                      onChange={(e) => changerLigne(l.id, 'stockSaisi', e.target.value)}
                      isInvalid={Boolean(erreurs.stock)}
                    />
                    <Form.Control.Feedback type="invalid">{premier(erreurs.stock)}</Form.Control.Feedback>
                  </td>
                  <td className="text-end">
                    <div className="d-inline-flex gap-2">
                      <Button size="sm" variant="outline-success" onClick={() => enregistrer(l)}
                        disabled={occupe || !modifiee(l)}>
                        {occupe ? '…' : 'Enregistrer'}
                      </Button>
                      <Button size="sm" variant="outline-danger" onClick={() => supprimer(l)} disabled={occupe}
                        aria-label={`Supprimer la couleur ${l.couleur.choixCouleur}`}>
                        Supprimer
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      )}

      {/* Ajout d'une couleur */}
      <Form onSubmit={ajouter} noValidate className="decl-ajout">
        <Form.Group className="decl-couleur" controlId="decl-couleur">
          <Form.Label>Nouvelle couleur</Form.Label>
          <Form.Control
            list="couleurs-existantes"
            maxLength={50}
            placeholder="Bordeaux, Vert sapin…"
            value={couleur}
            onChange={(e) => setCouleur(e.target.value)}
            isInvalid={Boolean(erreursAjout.couleur)}
          />
          <datalist id="couleurs-existantes">
            {suggestions.map((nom) => <option key={nom} value={nom} />)}
          </datalist>
          <Form.Control.Feedback type="invalid">{premier(erreursAjout.couleur)}</Form.Control.Feedback>
        </Form.Group>

        <Form.Group controlId="decl-prix">
          <Form.Label>Prix (€)</Form.Label>
          <Form.Control
            inputMode="decimal"
            placeholder="12,50"
            value={prix}
            onChange={(e) => setPrix(e.target.value)}
            isInvalid={Boolean(erreursAjout.prix)}
          />
          <Form.Control.Feedback type="invalid">{premier(erreursAjout.prix)}</Form.Control.Feedback>
        </Form.Group>

        <Form.Group controlId="decl-stock">
          <Form.Label>Stock</Form.Label>
          <Form.Control
            type="number"
            min={0}
            step={1}
            value={stock}
            onChange={(e) => setStock(e.target.value)}
            isInvalid={Boolean(erreursAjout.stock)}
          />
          <Form.Control.Feedback type="invalid">{premier(erreursAjout.stock)}</Form.Control.Feedback>
        </Form.Group>

        <div className="decl-bouton">
          <button type="submit" className="admin-btn-principal" disabled={ajoutEnCours || couleur.trim() === ''}>
            {ajoutEnCours ? 'Ajout…' : 'Ajouter'}
          </button>
        </div>
      </Form>
    </div>
  );
}