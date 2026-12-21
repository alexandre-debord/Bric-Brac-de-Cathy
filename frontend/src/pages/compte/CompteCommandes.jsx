import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert, Spinner } from 'react-bootstrap';
import { ChevronRight } from 'react-bootstrap-icons';
import { useApi } from '../../hooks/useApi';
import { formaterPrix } from '../../utils/formaterPrix';
import { formaterDate } from '../../utils/formaterDate';
import { libelleStatut } from '../../utils/statuts';

export default function CompteCommandes() {
  const api = useApi();
  const [commandes, setCommandes] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState(null);

  useEffect(() => {
    // Côté serveur, un client ne reçoit que SES commandes, de la plus récente à la plus ancienne
    api('/api/commandes')
      .then((data) => setCommandes(data))
      .catch((err) => setErreur(err.message))
      .finally(() => setChargement(false));
  }, [api]);

  return (
    <section className="compte-carte" aria-labelledby="titre-commandes">
      <h2 className="compte-carte-titre" id="titre-commandes">Mes commandes</h2>
      <p className="compte-carte-aide">Retrouvez vos commandes et suivez leur avancement.</p>

      {chargement ? (
        <Spinner animation="border" size="sm" role="status">
          <span className="visually-hidden">Chargement des commandes…</span>
        </Spinner>
      ) : erreur ? (
        <Alert variant="danger">{erreur}</Alert>
      ) : commandes.length === 0 ? (
        <div className="compte-vide">
          <p>Vous n'avez pas encore passé de commande.</p>
          <Link to="/produits" className="btn btn-bordeaux">Découvrir la boutique</Link>
        </div>
      ) : (
        <ul className="compte-commandes">
          {commandes.map((c) => (
            <li key={c.id}>
              <Link to={`/compte/commandes/${c.id}`} className="compte-commande">
                <span>
                  <span className="compte-commande-num">Commande n° {c.id}</span>{' '}
                  <span className={`compte-statut compte-statut--${c.statut} ms-2`}>{libelleStatut(c.statut)}</span>
                </span>
                <span className="compte-commande-total">{formaterPrix(Number(c.total_ht))}</span>
                <span className="compte-commande-meta">
                  {formaterDate(c.date)} · {c.nombre_articles} article{c.nombre_articles > 1 ? 's' : ''}
                </span>
                <ChevronRight aria-hidden="true" className="compte-commande-fleche" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}