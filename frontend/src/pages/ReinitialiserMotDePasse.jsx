import { useState } from 'react';
import { Form, Button, Alert, InputGroup } from 'react-bootstrap';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeSlash, ExclamationTriangle } from 'react-bootstrap-icons';
import { apiFetch } from '../utils/apiFetch';
import AuthPanneau from '../components/AuthPanneau';
import ReglesMotDePasse, { MDP_MIN } from '../components/ReglesMotDePasse';
import '../css/Auth.css';

export default function ReinitialiserMotDePasse() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token'); // le lien reçu par email : …?token=abc123

  const [motDePasse, setMotDePasse] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [afficherMdp, setAfficherMdp] = useState(false);
  const [erreur, setErreur] = useState(null);
  const [lienInvalide, setLienInvalide] = useState(false);
  const [erreurMdp, setErreurMdp] = useState(null);
  const [envoi, setEnvoi] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setErreur(null);
    setErreurMdp(null);

    if (motDePasse !== confirmation) {
      setErreurMdp('Les deux mots de passe ne correspondent pas.');
      return;
    }

    setEnvoi(true);
    try {
      await apiFetch('/api/reset-password', {
        method: 'POST',
        corps: { token, password: motDePasse },
      });
      // Succès : direction la connexion, avec un message de confirmation
      navigate('/connexion', {
        replace: true,
        state: { info: 'Votre mot de passe a été modifié. Vous pouvez vous connecter.' },
      });
    } catch (err) {
      if (err.champs?.plainPassword) {
        // Le mot de passe ne respecte pas les règles de l'entité User
        setErreurMdp(err.champs.plainPassword[0]);
      } else if (err.status === 400 && err.message === 'Lien invalide ou expiré.') {
        setLienInvalide(true);
      } else {
        setErreur(err.message);
      }
      setEnvoi(false);
    }
  }

  // Pas de jeton dans l'adresse, ou jeton refusé par le serveur
  const afficherLienInvalide = !token || lienInvalide;

  return (
    <div className="auth-page">
      <title>Nouveau mot de passe – Le Bric à Brac de Cathy</title>

      <div className="auth-carte">
        <AuthPanneau titre="Un nouveau départ." />

        <div className="auth-formulaire">
          <p className="libelle mb-0">Mon compte</p>
          <h1 className="auth-titre">Nouveau mot de passe</h1>

          {afficherLienInvalide ? (
            <div className="auth-etat">
              <div className="auth-etat-icone" aria-hidden="true">
                <ExclamationTriangle size={24} />
              </div>
              <p>Ce lien est invalide ou a expiré.</p>
              <p className="auth-sous-titre">
                Un lien ne sert qu'une seule fois et reste valable une heure. Demandez-en un nouveau.
              </p>
              <Link to="/mot-de-passe-oublie" className="btn btn-bordeaux w-100 auth-bouton">
                Demander un nouveau lien
              </Link>
            </div>
          ) : (
            <>
              <p className="auth-sous-titre">Choisissez votre nouveau mot de passe.</p>

              {erreur && <Alert variant="danger">{erreur}</Alert>}

              <Form onSubmit={handleSubmit}>
                <Form.Group className="mb-3" controlId="motDePasse">
                  <Form.Label>Nouveau mot de passe</Form.Label>
                  <InputGroup hasValidation>
                    <Form.Control
                      type={afficherMdp ? 'text' : 'password'}
                      required
                      minLength={MDP_MIN}
                      autoComplete="new-password"
                      aria-describedby="regles-mdp"
                      value={motDePasse}
                      onChange={(e) => setMotDePasse(e.target.value)}
                      isInvalid={Boolean(erreurMdp)}
                    />
                    <Button
                      type="button"
                      className="auth-oeil"
                      onClick={() => setAfficherMdp((v) => !v)}
                      aria-label={afficherMdp ? 'Masquer les mots de passe' : 'Afficher les mots de passe'}
                      aria-pressed={afficherMdp}
                    >
                      {afficherMdp ? <EyeSlash size={18} /> : <Eye size={18} />}
                    </Button>
                    <Form.Control.Feedback type="invalid">{erreurMdp}</Form.Control.Feedback>
                  </InputGroup>
                </Form.Group>

                <Form.Group className="mb-2" controlId="confirmation">
                  <Form.Label>Confirmer le mot de passe</Form.Label>
                  <Form.Control
                    type={afficherMdp ? 'text' : 'password'}
                    required
                    autoComplete="new-password"
                    value={confirmation}
                    onChange={(e) => setConfirmation(e.target.value)}
                  />
                </Form.Group>

                <ReglesMotDePasse id="regles-mdp" motDePasse={motDePasse} confirmation={confirmation} />

                <Button type="submit" variant="bordeaux" disabled={envoi} className="w-100 auth-bouton">
                  {envoi ? 'Enregistrement…' : 'Enregistrer le mot de passe'}
                </Button>
              </Form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}