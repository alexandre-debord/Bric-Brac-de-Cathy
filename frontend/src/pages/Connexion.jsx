import { useState } from 'react';
import { Form, Button, Alert, InputGroup } from 'react-bootstrap';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Eye, EyeSlash } from 'react-bootstrap-icons';
import { useAuth } from '../context/AuthContext';
import AuthPanneau from '../components/AuthPanneau';
import '../css/Auth.css';

export default function Connexion() {
  const { connexion } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [afficherMdp, setAfficherMdp] = useState(false);
  const [erreur, setErreur] = useState(null);
  const [envoi, setEnvoi] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setErreur(null);
    setEnvoi(true);
    try {
      await connexion(email, motDePasse);
      navigate(location.state?.retour ?? '/', { replace: true });
    } catch (err) {
      setErreur(err.message);
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <div className="auth-page">
      <title>Connexion – Le Bric à Brac de Cathy</title>

      <div className="auth-carte">
        <AuthPanneau titre="Heureuse de vous revoir." />

        {/* Formulaire */}
        <div className="auth-formulaire">
          <p className="libelle mb-0">Mon compte</p>
          <h1 className="auth-titre">Connexion</h1>
          <p className="auth-sous-titre">Connectez-vous pour retrouver votre panier et vos commandes.</p>

          {/* Message laissé par une autre page, ex. après la réinitialisation du mot de passe */}
          {location.state?.info && !erreur && <Alert variant="success">{location.state.info}</Alert>}
          {erreur && <Alert variant="danger">{erreur}</Alert>}

          <Form onSubmit={handleSubmit}>
            <Form.Group className="mb-3" controlId="email">
              <Form.Label>Email</Form.Label>
              <Form.Control
                type="email"
                required
                autoComplete="email"
                placeholder="vous@exemple.fr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Form.Group>

            <Form.Group className="mb-3" controlId="motDePasse">
              <div className="auth-ligne-label">
                <Form.Label>Mot de passe</Form.Label>
                <Link to="/mot-de-passe-oublie" className="auth-lien-discret">Mot de passe oublié ?</Link>
              </div>
              <InputGroup>
                <Form.Control
                  type={afficherMdp ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={motDePasse}
                  onChange={(e) => setMotDePasse(e.target.value)}
                />
                <Button
                  type="button"
                  className="auth-oeil"
                  onClick={() => setAfficherMdp((v) => !v)}
                  aria-label={afficherMdp ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                  aria-pressed={afficherMdp}
                >
                  {afficherMdp ? <EyeSlash size={18} /> : <Eye size={18} />}
                </Button>
              </InputGroup>
            </Form.Group>

            <Button type="submit" variant="bordeaux" disabled={envoi} className="w-100 auth-bouton">
              {envoi ? 'Connexion…' : 'Se connecter'}
            </Button>
          </Form>

          <div className="auth-separateur">Pas encore de compte ?</div>

          <Link to="/inscription" state={location.state} className="btn btn-contour-bordeaux w-100">
            Créer un compte
          </Link>
        </div>
      </div>
    </div>
  );
}