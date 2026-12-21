import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Spinner, Alert, Table, Form } from 'react-bootstrap';
import PaginationAdmin from '../../components/admin/PaginationAdmin';
import { Search } from 'react-bootstrap-icons';
import { useApi } from '../../hooks/useApi';
import { formaterPrix } from '../../utils/formaterPrix';
import { formaterDate } from '../../utils/formaterDate';
import { STATUTS, libelleStatut } from '../../utils/statuts';
import '../../css/AdminCommandes.css';

const PAR_PAGE = 5;

// Les dossiers, dans l'ordre d'importance pour Cathy : d'abord ce qu'il faut expédier
const DOSSIERS = [
  { cle: 'payee', libelle: 'À expédier', statuts: ['payee'], urgent: true },
  { cle: 'en_attente_paiement', libelle: 'En attente de paiement', statuts: ['en_attente_paiement'] },
  { cle: 'expediee', libelle: 'Expédiées', statuts: ['expediee'] },
  { cle: 'annulee', libelle: 'Annulées', statuts: ['annulee'] },
  { cle: 'toutes', libelle: 'Toutes', statuts: null },
];

// Minuscules et sans accents : « Hélène » se trouve en tapant « helene »
const normaliser = (texte) =>
  String(texte ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

function correspond(commande, recherche) {
  const r = normaliser(recherche).replace(/^#/, '').trim();
  if (r === '') return true;

  const c = commande.client ?? {};
  const champs = [
    String(commande.id),
    c.nom,
    c.prenom,
    `${c.prenom ?? ''} ${c.nom ?? ''}`,
    `${c.nom ?? ''} ${c.prenom ?? ''}`,
    c.email,
  ];
  return champs.some((champ) => normaliser(champ).includes(r));
}

export default function AdminCommandes() {
  const callApi = useApi();
  const [commandes, setCommandes] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState(null);
  const [recherche, setRecherche] = useState('');
  const [page, setPage] = useState(1);

  // Le dossier ouvert est gardé dans l'adresse (?dossier=…) : il survit au retour arrière
  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    setChargement(true);
    setErreur(null);
    callApi('/api/commandes')
      .then((data) => setCommandes(data))
      .catch((err) => setErreur(err.message || 'Une erreur est survenue lors du chargement des commandes.'))
      .finally(() => setChargement(false));
  }, [callApi]);

  if (chargement) {
    return (
      <div className="text-center my-5">
        <Spinner animation="border" role="status" className="admin-spinner">
          <span className="visually-hidden">Chargement des commandes…</span>
        </Spinner>
      </div>
    );
  }

  if (erreur) {
    return <Alert variant="danger" className="my-4">{erreur}</Alert>;
  }

  // La recherche s'applique à tous les dossiers : leurs compteurs suivent
  const trouvees = commandes.filter((c) => correspond(c, recherche));
  const dans = (dossier) => (dossier.statuts === null
    ? trouvees
    : trouvees.filter((c) => dossier.statuts.includes(c.statut)));

  // Dossier par défaut : « À expédier » s'il contient quelque chose, sinon « Toutes »
  const aExpedier = commandes.filter((c) => c.statut === 'payee').length;
  const cleDemandee = searchParams.get('dossier');
  const dossier = DOSSIERS.find((d) => d.cle === cleDemandee)
    ?? (aExpedier > 0 ? DOSSIERS[0] : DOSSIERS[DOSSIERS.length - 1]);
  const affichees = dans(dossier);

  // Pagination : 5 commandes par page. Si la page demandée n'existe plus
  // (après une recherche, par exemple), on se place sur la dernière.
  const nombrePages = Math.max(1, Math.ceil(affichees.length / PAR_PAGE));
  const pageActuelle = Math.min(page, nombrePages);
  const debut = (pageActuelle - 1) * PAR_PAGE;
  const pageDeCommandes = affichees.slice(debut, debut + PAR_PAGE);

  return (
    <>
      <h1 className="admin-titre">Suivi des commandes</h1>
      <p className="admin-sous-titre">
        {commandes.length} commande{commandes.length > 1 ? 's' : ''}
        {aExpedier > 0 && <> · <strong>{aExpedier} à expédier</strong></>}
      </p>

      {commandes.length === 0 ? (
        <p className="text-muted">Aucune commande pour le moment.</p>
      ) : (
        <>
          <ul className="dossiers" aria-label="Dossiers de commandes">
            {DOSSIERS.map((d) => {
              const nombre = dans(d).length;
              return (
                <li key={d.cle}>
                  <button
                    type="button"
                    aria-pressed={d.cle === dossier.cle}
                    onClick={() => { setSearchParams({ dossier: d.cle }); setPage(1); }}
                  >
                    {d.libelle}
                    <span className={`compte${d.urgent && nombre > 0 ? ' urgent' : ''}`}>{nombre}</span>
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="admin-outils">
            <div className="admin-recherche">
              <Search size={14} aria-hidden="true" />
              <Form.Control
                type="search"
                placeholder="N° de commande, nom ou email du client…"
                aria-label="Rechercher une commande"
                value={recherche}
                onChange={(e) => { setRecherche(e.target.value); setPage(1); }}
              />
            </div>
          </div>

          {affichees.length === 0 ? (
            <p className="text-muted mt-3" aria-live="polite">
              {recherche
                ? `Aucune commande ne correspond à « ${recherche} » dans ce dossier.`
                : 'Aucune commande dans ce dossier.'}
            </p>
          ) : (
            <div className="admin-carte">
              <Table responsive hover className="admin-table mb-0">
                <thead>
                  <tr>
                    <th>N°</th>
                    <th>Client</th>
                    <th>Date</th>
                    <th className="text-center">Articles</th>
                    <th className="text-end">Montant</th>
                    <th className="text-center">Statut</th>
                    <th className="text-end"><span className="visually-hidden">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {pageDeCommandes.map((c) => (
                    <tr key={c.id}>
                      <td className="admin-numero">#{c.id}</td>
                      <td>
                        <span className="cmd-client-nom">{c.client ? `${c.client.prenom} ${c.client.nom}` : '—'}</span>
                        {c.client?.email && <span className="cmd-client-email">{c.client.email}</span>}
                      </td>
                      <td>{formaterDate(c.date)}</td>
                      <td className="text-center">{c.nombre_articles}</td>
                      <td className="text-end fw-semibold">{formaterPrix(Number(c.total_ht))}</td>
                      <td className="text-center">
                        <span className={`badge text-bg-${STATUTS[c.statut]?.couleur ?? 'secondary'}`}>
                          {libelleStatut(c.statut)}
                        </span>
                      </td>
                      <td className="text-end">
                        <Link to={`/admin/commandes/${c.id}`} className="admin-btn-voir">Voir</Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
              <PaginationAdmin
                page={pageActuelle}
                nombrePages={nombrePages}
                onChange={setPage}
                resume={`${debut + 1} à ${debut + pageDeCommandes.length} sur ${affichees.length} commande${affichees.length > 1 ? 's' : ''}`}
              />
            </div>
          )}
        </>
      )}
    </>
  );
}