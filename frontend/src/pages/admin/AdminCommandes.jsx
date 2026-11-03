import { useEffect, useState } from 'react';
import { useApi } from '../../hooks/useApi';
import { Link } from 'react-router-dom';
import { Spinner, Alert, Table } from 'react-bootstrap';
import { formaterPrix } from '../../utils/formaterPrix';
import { formaterDate } from '../../utils/formaterDate';
import { STATUTS, libelleStatut } from '../../utils/statuts';


export default function AdminCommandes() {

    const [commandes, setCommandes] = useState([]);
    const [chargement, setChargement] = useState(true);
    const [erreur, setErreur] = useState(null);

    const callApi = useApi();

   
    useEffect(() => {
        setChargement(true);
        setErreur(null);

        callApi('/api/commandes')
            .then((data) => {
                setCommandes(data);
            })
            .catch((err) => {
                setErreur(err.message || 'Une erreur est survenue lors du chargement des commandes.');
            })
            .finally(() => {
                setChargement(false);
            });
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

        return (
        <>
            <h1 className="admin-titre">Suivi des commandes</h1>
            <p className="admin-sous-titre">
                {commandes.length} commande{commandes.length > 1 ? 's' : ''}
            </p>

            {commandes.length === 0 ? (
                <p className="text-muted">Aucune commande pour le moment.</p>
            ) : (
                <div className="admin-carte">
                    <Table responsive hover className="admin-table mb-0">
                        <thead>
                            <tr>
                                <th>N°</th>
                                <th>Date</th>
                                <th className="text-center">Articles</th>
                                <th className="text-end">Montant</th>
                                <th className="text-center">Statut</th>
                                <th className="text-end"><span className="visually-hidden">Actions</span></th>
                            </tr>
                        </thead>
                        <tbody>
                            {commandes.map((c) => (
                                <tr key={c.id}>
                                    <td className="admin-numero">#{c.id}</td>
                                    <td>{formaterDate(c.date)}</td>
                                    <td className="text-center">{c.nombre_articles}</td>
                                    <td className="text-end fw-semibold">{formaterPrix(Number(c.total_ht))}</td>
                                    <td className="text-center">
                                        <span className={`badge text-bg-${STATUTS[c.statut]?.couleur ?? 'secondary'}`}>
                                            {libelleStatut(c.statut)}
                                        </span>
                                    </td>
                                    <td className="text-end">
                                        <Link to={`/admin/commandes/${c.id}`} className="admin-btn-voir">
                                            Voir
                                        </Link>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </Table>
                </div>
            )}
        </>
    );
    }


 
