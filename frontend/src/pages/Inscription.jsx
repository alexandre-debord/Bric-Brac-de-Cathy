import { useState } from 'react';
import { Form, Button, Alert, Row, Col, InputGroup } from 'react-bootstrap';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Eye, EyeSlash } from 'react-bootstrap-icons';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../utils/apiFetch';
import AuthPanneau from '../components/AuthPanneau';
import ReglesMotDePasse, { MDP_MIN } from '../components/ReglesMotDePasse';
import '../css/Auth.css';

export default function Inscription() {
  const { connexion } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [prenom, setPrenom] = useState('');
  const [nom, setNom] = useState('');
  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [afficherMdp, setAfficherMdp] = useState(false);
  const [erreur, setErreur] = useState(null);             // message général
  const [erreursChamps, setErreursChamps] = useState({}); // { email: '...', motDePasse: '...' }
  const [envoi, setEnvoi] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setErreur(null);
    setErreursChamps({});

    // 1. Vérification locale : elle n'a pas besoin du serveur
    if (motDePasse !== confirmation) {
      setErreursChamps({ confirmation: 'Les deux mots de passe ne correspondent pas.' });
      return;
    }

    setEnvoi(true);
    try {
      // 2. Création du compte (route publique : apiFetch, pas useApi)
      await apiFetch('/api/register', {
        method: 'POST',
        corps: { email, password: motDePasse, nom, prenom },
      });
    } catch (err) {
      const c = err.champs ?? {};
      setErreursChamps({
        prenom: c.prenom?.[0],
        nom: c.nom?.[0],
        email: c.email?.[0],
        motDePasse: c.plainPassword?.[0],
      });
      setErreur(err.message);
      setEnvoi(false);
      return;
    }

    // 3. Compte créé : connexion automatique (et fusion du panier)
    try {
      await connexion(email, motDePasse);
      navigate(location.state?.retour ?? '/', { replace: true });
    } catch {
      // Cas rare : le compte existe, mais la connexion a échoué
      navigate('/connexion', { replace: true, state: location.state });
    } finally {
      setEnvoi(false);
    }
  }

  const boutonOeil = (
    <Button
      type="button"
      className="auth-oeil"
      onClick={() => setAfficherMdp((v) => !v)}
      aria-label={afficherMdp ? 'Masquer les mots de passe' : 'Afficher les mots de passe'}
      aria-pressed={afficherMdp}
    >
      {afficherMdp ? <EyeSlash size={18} /> : <Eye size={18} />}
    </Button>
  );

  return (
    <div className="auth-page">
      <title>Créer un compte – Le Bric à Brac de Cathy</title>

      <div className="auth-carte">
        <AuthPanneau titre="Bienvenue dans l’atelier." />

        <div className="auth-formulaire">
          <p className="libelle mb-0">Mon compte</p>
          <h1 className="auth-titre">Créer un compte</h1>
          <p className="auth-sous-titre">Quelques informations, et votre panier vous suivra partout.</p>

          {erreur && <Alert variant="danger">{erreur}</Alert>}

          <Form onSubmit={handleSubmit}>
            <Row>
              <Col sm={6}>
                <Form.Group className="mb-3" controlId="prenom">
                  <Form.Label>Prénom</Form.Label>
                  <Form.Control required maxLength={20} autoComplete="given-name"
                    value={prenom} onChange={(e) => setPrenom(e.target.value)}
                    isInvalid={Boolean(erreursChamps.prenom)} />
                  <Form.Control.Feedback type="invalid">{erreursChamps.prenom}</Form.Control.Feedback>
                </Form.Group>
              </Col>
              <Col sm={6}>
                <Form.Group className="mb-3" controlId="nom">
                  <Form.Label>Nom</Form.Label>
                  <Form.Control required maxLength={20} autoComplete="family-name"
                    value={nom} onChange={(e) => setNom(e.target.value)}
                    isInvalid={Boolean(erreursChamps.nom)} />
                  <Form.Control.Feedback type="invalid">{erreursChamps.nom}</Form.Control.Feedback>
                </Form.Group>
              </Col>
            </Row>

            <Form.Group className="mb-3" controlId="email">
              <Form.Label>Email</Form.Label>
              <Form.Control type="email" required maxLength={255} autoComplete="email"
                placeholder="vous@exemple.fr"
                value={email} onChange={(e) => setEmail(e.target.value)}
                isInvalid={Boolean(erreursChamps.email)} />
              <Form.Control.Feedback type="invalid">{erreursChamps.email}</Form.Control.Feedback>
            </Form.Group>

            <Form.Group className="mb-3" controlId="motDePasse">
              <Form.Label>Mot de passe</Form.Label>
              {/* hasValidation : sans lui, Bootstrap n'affiche pas le message d'erreur dans un InputGroup */}
              <InputGroup hasValidation>
                <Form.Control type={afficherMdp ? 'text' : 'password'} required minLength={MDP_MIN}
                  autoComplete="new-password" aria-describedby="regles-mdp"
                  value={motDePasse} onChange={(e) => setMotDePasse(e.target.value)}
                  isInvalid={Boolean(erreursChamps.motDePasse)} />
                {boutonOeil}
                <Form.Control.Feedback type="invalid">{erreursChamps.motDePasse}</Form.Control.Feedback>
              </InputGroup>
            </Form.Group>

            <Form.Group className="mb-2" controlId="confirmation">
              <Form.Label>Confirmer le mot de passe</Form.Label>
              <Form.Control type={afficherMdp ? 'text' : 'password'} required autoComplete="new-password"
                value={confirmation} onChange={(e) => setConfirmation(e.target.value)}
                isInvalid={Boolean(erreursChamps.confirmation)} />
              <Form.Control.Feedback type="invalid">{erreursChamps.confirmation}</Form.Control.Feedback>
            </Form.Group>

            <ReglesMotDePasse id="regles-mdp" motDePasse={motDePasse} confirmation={confirmation} />

            <Button type="submit" variant="bordeaux" className="w-100 auth-bouton" disabled={envoi}>
              {envoi ? 'Création du compte…' : 'Créer mon compte'}
            </Button>
          </Form>

          <div className="auth-separateur">Déjà un compte ?</div>

          <Link to="/connexion" state={location.state} className="btn btn-contour-bordeaux w-100">
            Se connecter
          </Link>
        </div>
      </div>
    </div>
  );
}