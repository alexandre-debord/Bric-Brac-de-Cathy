import { useState } from 'react';
import { Form, Button, Alert } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { EnvelopeCheck } from 'react-bootstrap-icons';
import { apiFetch } from '../utils/apiFetch';
import AuthPanneau from '../components/AuthPanneau';
import '../css/Auth.css';

export default function MotDePasseOublie() {
  const [email, setEmail] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState(null);
  const [confirmation, setConfirmation] = useState(null); // message du serveur une fois envoyé
  const [lienTest, setLienTest] = useState(null);         // seulement en développement

  async function handleSubmit(e) {
    e.preventDefault();
    setErreur(null);
    setEnvoi(true);
    try {
      // Route publique : apiFetch, pas useApi
      const data = await apiFetch('/api/forgot-password', {
        method: 'POST',
        corps: { email },
      });
      setConfirmation(data.message);

      // En développement, l'API renvoie le jeton (en production : null).
      // On affiche le lien pour pouvoir tester sans envoi d'email.
      if (data.token) {
        setLienTest(`/reinitialiser-mot-de-passe?token=${encodeURIComponent(data.token)}`);
      }
    } catch (err) {
      setErreur(err.message);
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <div className="auth-page">
      <title>Mot de passe oublié – Le Bric à Brac de Cathy</title>

      <div className="auth-carte">
        <AuthPanneau titre="Un oubli, ça arrive." />

        <div className="auth-formulaire">
          <p className="libelle mb-0">Mon compte</p>
          <h1 className="auth-titre">Mot de passe oublié</h1>

          {confirmation ? (
            // ─── Après l'envoi : même message que l'email existe ou non ───
            <div className="auth-etat" aria-live="polite">
              <div className="auth-etat-icone" aria-hidden="true">
                <EnvelopeCheck size={26} />
              </div>
              <p>{confirmation}</p>
              <p className="auth-sous-titre">
                Pensez à regarder dans vos courriers indésirables. Le lien est valable une heure.
              </p>

              {lienTest && (
                <Alert variant="warning" className="text-start small">
                  <strong>Mode développement :</strong> aucun email n'est envoyé.{' '}
                  <Link to={lienTest}>Ouvrir le lien de réinitialisation</Link>
                </Alert>
              )}

              <Link to="/connexion" className="btn btn-contour-bordeaux w-100">
                Retour à la connexion
              </Link>
            </div>
          ) : (
            // ─── Formulaire ───
            <>
              <p className="auth-sous-titre">
                Indiquez l'email de votre compte : nous vous enverrons un lien pour choisir un nouveau mot de passe.
              </p>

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

                <Button type="submit" variant="bordeaux" disabled={envoi} className="w-100 auth-bouton">
                  {envoi ? 'Envoi…' : 'Recevoir le lien'}
                </Button>
              </Form>

              <div className="auth-separateur">Vous vous en souvenez ?</div>
              <Link to="/connexion" className="btn btn-contour-bordeaux w-100">
                Retour à la connexion
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}