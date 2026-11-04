import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useApi } from '../../hooks/useApi';
import { STATUTS, libelleStatut } from '../../utils/statuts';
import { Spinner, Alert, Table } from 'react-bootstrap';
import { formaterPrix } from '../../utils/formaterPrix';
import { formaterDate } from '../../utils/formaterDate';

const LIBELLES_ACTION = {
    payee: 'Marquer comme payée',
    expediee: 'Marquer comme expédiée',
    annulee: 'Annuler la commande',
};

export default function AdminCommandeDetail() {

    const { id } = useParams();
    const callApi = useApi();

    const [commande, setCommande] = useState(null);
    const [chargement, setChargement] = useState(true);
    const [erreur, setErreur] = useState(null);
    const [envoiEnCours, setEnvoiEnCours] = useState(false);
    const [message, setMessage] = useState(null);

    useEffect(() => {
        setChargement(true);
        setErreur(null);

        callApi(`/api/commandes/${id}`)
            .then((data) => {
                setCommande(data);
            })
            .catch((err) => {
                setErreur(err.message || 'Impossible de charger le détail de la commande.');
            })
            .finally(() => {
                setChargement(false);
            });
    }, [id, callApi]);

    const prochainsStatuts = STATUTS[commande?.statut]?.suivants ?? [];


    const changerStatut = async (nouveau) => {
        if (nouveau === 'annulee') {
            const confirmer = window.confirm("Êtes-vous sûre de vouloir annuler cette commande ? Cette action est définitive et remettra les articles en stock.");
            if (!confirmer) return;
        }

        setEnvoiEnCours(true);
        setMessage(null);

        try {
            const data = await callApi(`/api/commandes/${id}/statut`, {
                method: 'PATCH',
                corps: { statut: nouveau }
            });

            setCommande((prec) => ({ ...prec, statut: data.statut }));
            setMessage({ type: 'success', texte: 'Le statut de la commande a bien été mis à jour.' });
        } catch (err) {
            setMessage({ type: 'danger', texte: err.message || 'Une erreur est survenue.' });
        } finally {
            setEnvoiEnCours(false);
        }
    };

    if (chargement) {
        return (
            <div className="text-center my-5">
                <Spinner animation="border" role="status" className="admin-spinner">
                    <span className="visually-hidden">Chargement de la commande…</span>
                </Spinner>
            </div>
        );
    }

    if (erreur) {
        return <Alert variant="danger" className="my-4">{erreur}</Alert>;
    }

    const confStatut = STATUTS[commande.statut];

    return (
        <>
            <Link to="/admin/commandes" className="admin-retour">← Toutes les commandes</Link>

            <div className="admin-detail-entete">
                <div>
                    <h1 className="admin-titre">Commande #{commande.id}</h1>
                    <p className="admin-sous-titre mb-0">Passée le {formaterDate(commande.date)}</p>
                </div>
                <span className={`badge text-bg-${confStatut?.couleur ?? 'secondary'} admin-badge-grand`}>
                    {libelleStatut(commande.statut)}
                </span>
            </div>

            {message && (
                <Alert variant={message.variant} className="mt-3" dismissible onClose={() => setMessage(null)}>
                    {message.texte}
                </Alert>
            )}

            <div className="admin-detail-grille">
                {/* Articles */}
                <section className="admin-carte">
                    <h2 className="admin-carte-titre">Articles</h2>
                    <Table responsive className="admin-table mb-0">
                        <thead>
                            <tr>
                                <th>Produit</th>
                                <th className="text-center">Quantité</th>
                                <th className="text-end">Prix unitaire</th>
                                <th className="text-end">Sous-total</th>
                            </tr>
                        </thead>
                        <tbody>
                            {commande.lignes.map((ligne, index) => (
                                <tr key={index}>
                                    <td>
                                        <span className="fw-semibold">{ligne.produit}</span>
                                        <span className="admin-texte-doux d-block">{ligne.couleur}</span>
                                    </td>
                                    <td className="text-center">{ligne.quantite}</td>
                                    <td className="text-end">{formaterPrix(Number(ligne.prix_unit))}</td>
                                    <td className="text-end">{formaterPrix(Number(ligne.sous_total))}</td>
                                </tr>
                            ))}
                        </tbody>
                        <tfoot>
                            <tr>
                                <td colSpan={3} className="text-end fw-semibold">Total</td>
                                <td className="text-end admin-total">{formaterPrix(Number(commande.total_ht))}</td>
                            </tr>
                        </tfoot>
                    </Table>
                </section>

                {/* Colonne de droite : statut + adresse */}
                <div className="d-flex flex-column gap-3">
                    <section className="admin-carte admin-carte-padding">
                        <h2 className="admin-carte-titre px-0 pt-0">Statut</h2>
                        {prochainsStatuts.length > 0 ? (
                            <div className="d-grid gap-2">
                                {prochainsStatuts.map((statut) => (
                                    <button
                                        key={statut}
                                        type="button"
                                        className={statut === 'annulee' ? 'admin-btn-danger' : 'admin-btn-principal'}
                                        onClick={() => changerStatut(statut)}
                                        disabled={envoiEnCours}
                                    >
                                        {LIBELLES_ACTION[statut] ?? libelleStatut(statut)}
                                    </button>
                                ))}
                            </div>
                        ) : (
                            <p className="admin-texte-doux mb-0">
                                Cette commande est terminée : son statut ne peut plus changer.
                            </p>
                        )}
                    </section>

                    <section className="admin-carte admin-carte-padding">
                        <h2 className="admin-carte-titre px-0 pt-0">Livraison</h2>
                        <address className="mb-0">
                            {commande.adresse_livraison.rue}<br />
                            {commande.adresse_livraison.code_postal} {commande.adresse_livraison.ville}<br />
                            {commande.adresse_livraison.pays}
                        </address>
                    </section>
                </div>
            </div>
        </>
    );
}
