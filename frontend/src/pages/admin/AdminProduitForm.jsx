import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useApi } from '../../hooks/useApi';
import { Form, Spinner, Alert } from 'react-bootstrap';
import GestionDeclinaisons from '../../components/admin/GestionDeclinaisons';
import GestionPhotos from '../../components/admin/GestionPhotos';

export default function AdminProduitForm() {
    const { id } = useParams();
    const callApi = useApi();
    const navigate = useNavigate();

    const estModification = id !== undefined;

    const [nom, setNom] = useState('');
    const [description, setDescription] = useState('');
    const [categorie, setCategorie] = useState('');

    const [categories, setCategories] = useState([]);
    // Le produit tel que chargé (avec ses déclinaisons et ses photos), en modification seulement
    const [produitCharge, setProduitCharge] = useState(null);
    const [chargement, setChargement] = useState(true);
    const [erreur, setErreur] = useState(null);
    const [erreursChamps, setErreursChamps] = useState({});
    const [envoiEnCours, setEnvoiEnCours] = useState(false);
    const [message, setMessage] = useState(null);

    // Nouvel état pour gérer la suppression indépendamment du formulaire d'enregistrement
    const [suppressionEnCours, setSuppressionEnCours] = useState(false);

    // Chargement initial des catégories et du produit
    useEffect(() => {
        setChargement(true);
        setErreur(null);

        const promesseCategories = callApi('/api/categories?limit=100');
        const promesseProduit = estModification
            ? callApi(`/api/produits/${id}`)
            : Promise.resolve(null);

        Promise.all([promesseCategories, promesseProduit])
            .then(([donneesCategories, donneesProduit]) => {
                setCategories(donneesCategories.data);

                setProduitCharge(donneesProduit);

                if (donneesProduit) {
                    setNom(donneesProduit.nomDuProduit ?? '');
                    setDescription(donneesProduit.description ?? '');
                    setCategorie(donneesProduit.categorie?.id ? String(donneesProduit.categorie.id) : '');
                }
            })
            .catch((err) => {
                if (err.status === 404) {
                    setErreur('Produit introuvable.');
                } else {
                    setErreur(err.message || 'Une erreur est survenue lors du chargement des données.');
                }
            })
            .finally(() => {
                setChargement(false);
            });
    }, [id, callApi, estModification]);

    // Enregistrement / Modification du produit
    const enregistrer = async (e) => {
        e.preventDefault();
        setErreursChamps({});
        setMessage(null);

        const corpsRequete = {
            nomDuProduit: nom,
            description: description,
            categorie: categorie === '' ? null : Number(categorie)
        };

        setEnvoiEnCours(true);

        try {
            if (estModification) {
                await callApi(`/api/produits/${id}`, {
                    method: 'PUT',
                    corps: corpsRequete
                });
                setMessage({ variant: 'success', texte: 'Modifications enregistrées.' });
            } else {
                const data = await callApi('/api/produits', {
                    method: 'POST',
                    corps: corpsRequete
                });
                setMessage({
                    variant: 'success',
                    texte: 'Produit créé. Vous pouvez maintenant ajouter ses couleurs et ses photos.'
                });
                navigate(`/admin/produits/${data.id}`, { replace: true });
            }
        } catch (err) {
            if (err.champs) {
                setErreursChamps(err.champs);
                setMessage({ variant: 'danger', texte: 'Corrigez les champs en rouge.' });
            } else {
                setMessage({ variant: 'danger', texte: err.message || 'Une erreur est survenue.' });
            }
        } finally {
            setEnvoiEnCours(false);
        }
    };

    // Nouvelle fonction asynchrone pour la suppression définitive ou l'interception du 409
    const supprimer = async () => {
        const confirmation = window.confirm("Supprimer définitivement ce produit ? Cette action est irréversible.");
        if (!confirmation) return;

        setMessage(null);
        setSuppressionEnCours(true);

        try {
            await callApi(`/api/produits/${id}`, {
                method: 'DELETE'
            });
            // Redirection immédiate en cas de succès 204
            navigate('/admin/produits');
        } catch (err) {
            // Affiche l'erreur transmise (ex: le 409 si le produit est lié à une commande)
            setMessage({ variant: 'danger', texte: err.message || 'Impossible de supprimer ce produit.' });
        } finally {
            setSuppressionEnCours(false);
        }
    };

    if (chargement) {
        return (
            <div className="text-center my-5">
                <Spinner animation="border" role="status" className="admin-spinner">
                    <span className="visually-hidden">Chargement du formulaire…</span>
                </Spinner>
            </div>
        );
    }

    if (erreur) {
        return (
            <>
                <Link to="/admin/produits" className="admin-retour">← Retour aux produits</Link>
                <Alert variant="danger" className="my-4">{erreur}</Alert>
            </>
        );
    }

    return (
        <>
            <Link to="/admin/produits" className="admin-retour">← Retour aux produits</Link>
            <h1 className="admin-titre">{estModification ? 'Modifier le produit' : 'Nouveau produit'}</h1>

            {message && (
                <Alert variant={message.variant} dismissible onClose={() => setMessage(null)} className="my-3">
                    {message.texte}
                </Alert>
            )}

            <div className="admin-carte admin-carte-padding">
                <h2 className="admin-carte-titre">Informations</h2>

                <Form noValidate onSubmit={enregistrer}>
                    <Form.Group className="mb-3" controlId="nom">
                        <Form.Label>Nom du produit</Form.Label>
                        <Form.Control
                            type="text"
                            maxLength={50}
                            value={nom}
                            onChange={(e) => setNom(e.target.value)}
                            isInvalid={Boolean(erreursChamps.nomDuProduit)}
                        />
                        <Form.Control.Feedback type="invalid">
                            {erreursChamps.nomDuProduit?.[0]}
                        </Form.Control.Feedback>
                    </Form.Group>

                    <Form.Group className="mb-3" controlId="description">
                        <Form.Label>Description</Form.Label>
                        <Form.Control
                            as="textarea"
                            rows={5}
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            isInvalid={Boolean(erreursChamps.description)}
                        />
                        <Form.Control.Feedback type="invalid">
                            {erreursChamps.description?.[0]}
                        </Form.Control.Feedback>
                    </Form.Group>

                    <Form.Group className="mb-4" controlId="categorie">
                        <Form.Label>Catégorie</Form.Label>
                        <Form.Select
                            value={categorie}
                            onChange={(e) => setCategorie(e.target.value)}
                            isInvalid={Boolean(erreursChamps.categorie)}
                        >
                            <option value="">Choisissez une catégorie…</option>
                            {categories.map((c) => (
                                <option key={c.id} value={c.id}>{c.nomCategorie}</option>
                            ))}
                        </Form.Select>
                        <Form.Control.Feedback type="invalid">
                            {erreursChamps.categorie?.[0]}
                        </Form.Control.Feedback>
                    </Form.Group>

                    <button type="submit" className="admin-btn-principal" disabled={envoiEnCours}>
                        {envoiEnCours ? 'Enregistrement…' : 'Enregistrer'}
                    </button>
                </Form>
            </div>

            {/* Couleurs et photos : seulement une fois le produit créé (il faut son id) */}
            {estModification && produitCharge && (
                <>
                    {/* key : si on passe à un autre produit, les sections repartent de zéro */}
                    <GestionDeclinaisons
                        key={`decl-${produitCharge.id}`}
                        idProduit={produitCharge.id}
                        declinaisonsInitiales={produitCharge.declinaisons}
                    />
                    <GestionPhotos
                        key={`photos-${produitCharge.id}`}
                        idProduit={produitCharge.id}
                        nomProduit={produitCharge.nomDuProduit}
                        imagesInitiales={produitCharge.images}
                    />
                </>
            )}

            {/* Insertion de la Zone de danger uniquement en édition */}
            {estModification && (
                <div className="admin-carte admin-carte-padding mt-4">
                    <h2 className="admin-carte-titre">Supprimer le produit</h2>
                    <p className="admin-texte-doux mb-3">
                        La suppression est définitive. Un produit déjà vendu ne peut pas être supprimé :
                        désactivez-le depuis la liste des produits.
                    </p>
                    <button
                        type="button"
                        className="admin-btn-danger"
                        onClick={supprimer}
                        disabled={suppressionEnCours}
                    >
                        {suppressionEnCours ? 'Suppression…' : 'Supprimer ce produit'}
                    </button>
                </div>
            )}
        </>
    );
}