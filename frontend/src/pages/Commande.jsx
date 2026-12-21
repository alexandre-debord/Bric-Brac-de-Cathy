import { useEffect, useState } from 'react';
import { Navigate, Link, useLocation, useNavigate } from 'react-router-dom';
import { Alert, Spinner, Button } from 'react-bootstrap';
import { PlusLg } from 'react-bootstrap-icons';
import { useCart } from 'react-use-cart';
import { useAuth } from '../context/AuthContext';
import { usePanier } from '../hooks/usePanier';
import { formaterPrix } from '../utils/formaterPrix';
import FormulaireAdresse from '../components/FormulaireAdresse';
import { useApi } from '../hooks/useApi';
import '../css/Commande.css';

const ETAPES = ['Panier', 'Livraison', 'Paiement'];
const ETAPE_ACTUELLE = 1; // Livraison

export default function Commande() {
  const { estConnecte } = useAuth();
  const api = useApi();
  const { items, isEmpty, cartTotal } = usePanier();
  const location = useLocation();
  const navigate = useNavigate();
  const { emptyCart } = useCart();

  const [adresses, setAdresses] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState(null);
  const [idLivraison, setIdLivraison] = useState(null);
  const [afficherFormulaire, setAfficherFormulaire] = useState(false);
  const [envoiCommande, setEnvoiCommande] = useState(false);

  useEffect(() => {
    if (!estConnecte) return;

    api('/api/adresses')
      .then((data) => {
        setAdresses(data);
        // Présélectionne la première adresse de livraison, si le client n'a encore rien choisi
        const premiere = data.find((a) => a.type === 'livraison');
        if (premiere) setIdLivraison((actuel) => actuel ?? premiere.id);
      })
      .catch((err) => setErreur(err.message))
      .finally(() => setChargement(false));
  }, [estConnecte, api]);

  if (!estConnecte) {
    return <Navigate to="/connexion" state={{ retour: location.pathname }} replace />;
  }

  if (isEmpty) {
    return (
      <div className="cmd-page text-center">
        <title>Finaliser ma commande – Le Bric à Brac de Cathy</title>
        <h1 className="cmd-titre">Finaliser ma commande</h1>
        <p className="text-muted">Votre panier est vide.</p>
        <Button as={Link} to="/produits" variant="bordeaux">Découvrir la boutique</Button>
      </div>
    );
  }

  const adressesLivraison = adresses.filter((a) => a.type === 'livraison');
  const nombreArticles = items.reduce((total, item) => total + item.quantity, 0);

  async function handleCommander() {
    setErreur(null);
    setEnvoiCommande(true);
    try {
      const commande = await api('/api/commandes', {
        method: 'POST',
        corps: { id_adresse_livraison: idLivraison },
      });
      navigate('/commande/confirmation', { replace: true, state: { commande } });
      emptyCart();
    } catch (err) {
      setErreur(err.message);
      window.scrollTo({ top: 0, behavior: 'smooth' }); // l'alerte est en haut de la page
    } finally {
      setEnvoiCommande(false);
    }
  }

  function adresseCreee(nouvelle) {
    setAdresses((precedentes) => [...precedentes, nouvelle]);
    setIdLivraison(nouvelle.id);
    setAfficherFormulaire(false);
  }

  return (
    <div className="cmd-page">
      <title>Finaliser ma commande – Le Bric à Brac de Cathy</title>

      <ol className="cmd-etapes" aria-label="Étapes de la commande">
        {ETAPES.map((etape, i) => (
          <li
            key={etape}
            className={i < ETAPE_ACTUELLE ? 'fait' : i === ETAPE_ACTUELLE ? 'actuelle' : ''}
            aria-current={i === ETAPE_ACTUELLE ? 'step' : undefined}
          >
            <span className="num" aria-hidden="true">{i + 1}</span>
            {i < ETAPE_ACTUELLE ? <Link to="/panier">{etape}</Link> : etape}
          </li>
        ))}
      </ol>

      <h1 className="cmd-titre">Finaliser ma commande</h1>
      {erreur && <Alert variant="danger">{erreur}</Alert>}

      <div className="cmd-grille">
        {/* ─── Colonne de gauche : livraison ─── */}
        <section className="cmd-carte" aria-labelledby="titre-livraison">
          <h2 className="cmd-carte-titre" id="titre-livraison">Adresse de livraison</h2>

          {chargement ? (
            <Spinner animation="border" size="sm" role="status">
              <span className="visually-hidden">Chargement des adresses…</span>
            </Spinner>
          ) : adressesLivraison.length === 0 ? (
            <p className="text-muted mb-0">Aucune adresse enregistrée : ajoutez-en une pour continuer.</p>
          ) : (
            <fieldset className="cmd-adresses">
              <legend className="visually-hidden">Choisissez une adresse de livraison</legend>
              {adressesLivraison.map((a) => (
                <label key={a.id} className={`cmd-adresse${idLivraison === a.id ? ' choisie' : ''}`}>
                  <input
                    type="radio"
                    name="livraison"
                    checked={idLivraison === a.id}
                    onChange={() => setIdLivraison(a.id)}
                  />
                  <span>
                    <span className="cmd-adresse-ligne">{a.rue}</span>
                    <span className="cmd-adresse-ligne">{a.code_postal} {a.ville}</span>
                    <span className="cmd-adresse-ligne doux">{a.pays}</span>
                  </span>
                </label>
              ))}
            </fieldset>
          )}

          {afficherFormulaire ? (
            <FormulaireAdresse onCreee={adresseCreee} onAnnuler={() => setAfficherFormulaire(false)} />
          ) : (
            <button type="button" className="cmd-ajouter" onClick={() => setAfficherFormulaire(true)}>
              <PlusLg aria-hidden="true" className="me-2" />
              Ajouter une adresse
            </button>
          )}
        </section>

        {/* ─── Colonne de droite : récapitulatif ─── */}
        <aside className="cmd-carte cmd-recap" aria-labelledby="titre-recap">
          <h2 className="cmd-carte-titre" id="titre-recap">
            Récapitulatif <span className="text-muted fs-6">({nombreArticles} article{nombreArticles > 1 ? 's' : ''})</span>
          </h2>

          <ul className="cmd-articles">
            {items.map((item) => (
              <li key={item.id} className="cmd-article">
                <span className="cmd-article-image">
                  {item.image && <img src={item.image} alt="" />}
                  <span className="cmd-article-qte" aria-label={`Quantité : ${item.quantity}`}>{item.quantity}</span>
                </span>
                <span>
                  <span className="cmd-article-nom d-block">{item.nom}</span>
                  {item.couleur && <span className="cmd-article-couleur">{item.couleur}</span>}
                </span>
                <span className="cmd-prix">{formaterPrix(item.itemTotal)}</span>
              </li>
            ))}
          </ul>

          <div className="cmd-total">
            <span>Total</span>
            <strong className="cmd-prix">{formaterPrix(cartTotal)}</strong>
          </div>

          <Button
            variant="bordeaux"
            className="w-100 cmd-bouton"
            onClick={handleCommander}
            disabled={!idLivraison || envoiCommande}
          >
            {envoiCommande ? 'Validation…' : 'Valider la commande'}
          </Button>
          {!idLivraison && !chargement && (
            <p className="cmd-aide">Choisissez une adresse de livraison pour continuer.</p>
          )}
        </aside>
      </div>
    </div>
  );
}