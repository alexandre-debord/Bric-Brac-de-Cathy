import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Alert, Spinner } from 'react-bootstrap';
import { ArrowLeft } from 'react-bootstrap-icons';
import { useApi } from '../../hooks/useApi';
import { formaterPrix } from '../../utils/formaterPrix';
import { formaterDate } from '../../utils/formaterDate';
import { libelleStatut } from '../../utils/statuts';

export default function CompteCommandeDetail() {
  const { id } = useParams();
  const api = useApi();
  const [commande, setCommande] = useState(null);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState(null);

  useEffect(() => {
    setChargement(true);
    setErreur(null);
    // La commande d'un autre client renvoie 404 (protection IDOR côté serveur)
    api(`/api/commandes/${id}`)
      .then((data) => setCommande(data))
      .catch((err) => setErreur(err.status === 404 ? 'Commande introuvable.' : err.message))
      .finally(() => setChargement(false));
  }, [api, id]);

  const retour = (
    <Link to="/compte" className="compte-retour">
      <ArrowLeft aria-hidden="true" /> Toutes mes commandes
    </Link>
  );

  if (chargement) {
    return (
      <>
        {retour}
        <Spinner animation="border" size="sm" role="status">
          <span className="visually-hidden">Chargement de la commande…</span>
        </Spinner>
      </>
    );
  }

  if (erreur) {
    return <>{retour}<Alert variant="danger">{erreur}</Alert></>;
  }

  const a = commande.adresse_livraison;

  return (
    <>
      {retour}

      <section className="compte-carte" aria-labelledby="titre-commande">
        <div className="d-flex flex-wrap justify-content-between align-items-start gap-2">
          <div>
            <h2 className="compte-carte-titre" id="titre-commande">Commande n° {commande.id}</h2>
            <p className="compte-carte-aide mb-3">Passée le {formaterDate(commande.date)}</p>
          </div>
          <span className={`compte-statut compte-statut--${commande.statut}`}>{libelleStatut(commande.statut)}</span>
        </div>

        <table className="compte-lignes">
          <thead>
            <tr>
              <th scope="col">Article</th>
              <th scope="col" className="num">Qté</th>
              <th scope="col" className="num">Prix</th>
              <th scope="col" className="num">Total</th>
            </tr>
          </thead>
          <tbody>
            {commande.lignes.map((l, i) => (
              <tr key={i}>
                <td>
                  <strong>{l.produit}</strong>
                  {l.couleur && <span className="d-block text-muted small">{l.couleur}</span>}
                </td>
                <td className="num">{l.quantite}</td>
                <td className="num">{formaterPrix(Number(l.prix_unit))}</td>
                <td className="num">{formaterPrix(Number(l.sous_total))}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="compte-total-ligne">
          <span>Total</span>
          <span>{formaterPrix(Number(commande.total_ht))}</span>
        </div>
      </section>

      <section className="compte-carte" aria-labelledby="titre-livraison">
        <h2 className="compte-carte-titre" id="titre-livraison">Livraison</h2>
        <address className="mb-0">
          <span className="compte-adresse-ligne">{a.rue}</span>
          <span className="compte-adresse-ligne">{a.code_postal} {a.ville}</span>
          <span className="compte-adresse-ligne doux">{a.pays}</span>
        </address>
      </section>
    </>
  );
}