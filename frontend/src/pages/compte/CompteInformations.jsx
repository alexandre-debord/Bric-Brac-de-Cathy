import { useEffect, useState } from 'react';
import { Alert, Button, Form, InputGroup, Row, Col } from 'react-bootstrap';
import { Eye, EyeSlash } from 'react-bootstrap-icons';
import { useApi } from '../../hooks/useApi';
import { useAuth } from '../../context/AuthContext';
import ReglesMotDePasse, { MDP_MIN } from '../../components/ReglesMotDePasse';
import '../../css/Auth.css'; // bouton œil et règles du mot de passe

// Le serveur renvoie des tableaux de messages par champ : on garde le premier
const premier = (liste) => (Array.isArray(liste) ? liste[0] : liste) ?? null;

export default function CompteInformations() {
  const api = useApi();
  const { utilisateur, majUtilisateur } = useAuth();

  // ─── Profil ───
  const [prenom, setPrenom] = useState('');
  const [nom, setNom] = useState('');
  const [erreursProfil, setErreursProfil] = useState({});
  const [messageProfil, setMessageProfil] = useState(null);
  const [envoiProfil, setEnvoiProfil] = useState(false);

  // Remplit le formulaire dès que le profil est chargé
  useEffect(() => {
    if (utilisateur) {
      setPrenom(utilisateur.prenom ?? '');
      setNom(utilisateur.nom ?? '');
    }
  }, [utilisateur]);

  async function enregistrerProfil(e) {
    e.preventDefault();
    setErreursProfil({});
    setMessageProfil(null);
    setEnvoiProfil(true);
    try {
      const profil = await api('/api/me', { method: 'PATCH', corps: { prenom, nom } });
      majUtilisateur(profil); // le « Bonjour … » du titre se met à jour
      setMessageProfil({ variant: 'success', texte: 'Vos informations ont été enregistrées.' });
    } catch (err) {
      if (err.champs) setErreursProfil(err.champs);
      else setMessageProfil({ variant: 'danger', texte: err.message });
    } finally {
      setEnvoiProfil(false);
    }
  }

  // ─── Mot de passe ───
  const [actuel, setActuel] = useState('');
  const [nouveau, setNouveau] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [afficherMdp, setAfficherMdp] = useState(false);
  const [erreursMdp, setErreursMdp] = useState({});
  const [messageMdp, setMessageMdp] = useState(null);
  const [envoiMdp, setEnvoiMdp] = useState(false);

  async function changerMotDePasse(e) {
    e.preventDefault();
    setErreursMdp({});
    setMessageMdp(null);

    if (nouveau !== confirmation) {
      setErreursMdp({ confirmation: 'Les deux mots de passe ne correspondent pas.' });
      return;
    }

    setEnvoiMdp(true);
    try {
      await api('/api/me/mot-de-passe', { method: 'POST', corps: { actuel, nouveau } });
      setActuel('');
      setNouveau('');
      setConfirmation('');
      setMessageMdp({ variant: 'success', texte: 'Votre mot de passe a été modifié.' });
    } catch (err) {
      if (err.champs) {
        setErreursMdp({ actuel: premier(err.champs.actuel), nouveau: premier(err.champs.nouveau) });
      } else {
        setMessageMdp({ variant: 'danger', texte: err.message });
      }
    } finally {
      setEnvoiMdp(false);
    }
  }

  const typeMdp = afficherMdp ? 'text' : 'password';

  return (
    <>
      {/* ─── Profil ─── */}
      <section className="compte-carte" aria-labelledby="titre-infos">
        <h2 className="compte-carte-titre" id="titre-infos">Mes informations</h2>
        <p className="compte-carte-aide">Le nom utilisé pour vos commandes.</p>

        {messageProfil && <Alert variant={messageProfil.variant}>{messageProfil.texte}</Alert>}

        <Form onSubmit={enregistrerProfil}>
          <Row>
            <Col sm={6}>
              <Form.Group className="mb-3" controlId="infos-prenom">
                <Form.Label>Prénom</Form.Label>
                <Form.Control required maxLength={20} autoComplete="given-name"
                  value={prenom} onChange={(e) => setPrenom(e.target.value)}
                  isInvalid={Boolean(erreursProfil.prenom)} />
                <Form.Control.Feedback type="invalid">{premier(erreursProfil.prenom)}</Form.Control.Feedback>
              </Form.Group>
            </Col>
            <Col sm={6}>
              <Form.Group className="mb-3" controlId="infos-nom">
                <Form.Label>Nom</Form.Label>
                <Form.Control required maxLength={20} autoComplete="family-name"
                  value={nom} onChange={(e) => setNom(e.target.value)}
                  isInvalid={Boolean(erreursProfil.nom)} />
                <Form.Control.Feedback type="invalid">{premier(erreursProfil.nom)}</Form.Control.Feedback>
              </Form.Group>
            </Col>
          </Row>

          <Form.Group className="mb-3" controlId="infos-email">
            <Form.Label>Email</Form.Label>
            <Form.Control type="email" value={utilisateur?.email ?? ''} disabled aria-describedby="aide-email" />
            <Form.Text id="aide-email" muted>L'email ne peut pas être modifié pour l'instant.</Form.Text>
          </Form.Group>

          <Button type="submit" variant="bordeaux" disabled={envoiProfil}>
            {envoiProfil ? 'Enregistrement…' : 'Enregistrer'}
          </Button>
        </Form>
      </section>

      {/* ─── Mot de passe ─── */}
      <section className="compte-carte" aria-labelledby="titre-mdp">
        <h2 className="compte-carte-titre" id="titre-mdp">Mot de passe</h2>
        <p className="compte-carte-aide">Pour votre sécurité, votre mot de passe actuel vous est demandé.</p>

        {messageMdp && <Alert variant={messageMdp.variant}>{messageMdp.texte}</Alert>}

        <Form onSubmit={changerMotDePasse}>
          <Form.Group className="mb-3" controlId="mdp-actuel">
            <Form.Label>Mot de passe actuel</Form.Label>
            <InputGroup hasValidation>
              <Form.Control type={typeMdp} required autoComplete="current-password"
                value={actuel} onChange={(e) => setActuel(e.target.value)}
                isInvalid={Boolean(erreursMdp.actuel)} />
              <Button type="button" className="auth-oeil" onClick={() => setAfficherMdp((v) => !v)}
                aria-label={afficherMdp ? 'Masquer les mots de passe' : 'Afficher les mots de passe'}
                aria-pressed={afficherMdp}>
                {afficherMdp ? <EyeSlash size={18} /> : <Eye size={18} />}
              </Button>
              <Form.Control.Feedback type="invalid">{erreursMdp.actuel}</Form.Control.Feedback>
            </InputGroup>
          </Form.Group>

          <Form.Group className="mb-3" controlId="mdp-nouveau">
            <Form.Label>Nouveau mot de passe</Form.Label>
            <Form.Control type={typeMdp} required minLength={MDP_MIN} autoComplete="new-password"
              aria-describedby="regles-mdp-compte"
              value={nouveau} onChange={(e) => setNouveau(e.target.value)}
              isInvalid={Boolean(erreursMdp.nouveau)} />
            <Form.Control.Feedback type="invalid">{erreursMdp.nouveau}</Form.Control.Feedback>
          </Form.Group>

          <Form.Group className="mb-2" controlId="mdp-confirmation">
            <Form.Label>Confirmer le nouveau mot de passe</Form.Label>
            <Form.Control type={typeMdp} required autoComplete="new-password"
              value={confirmation} onChange={(e) => setConfirmation(e.target.value)}
              isInvalid={Boolean(erreursMdp.confirmation)} />
            <Form.Control.Feedback type="invalid">{erreursMdp.confirmation}</Form.Control.Feedback>
          </Form.Group>

          <ReglesMotDePasse id="regles-mdp-compte" motDePasse={nouveau} confirmation={confirmation} />

          <Button type="submit" variant="bordeaux" disabled={envoiMdp}>
            {envoiMdp ? 'Modification…' : 'Changer le mot de passe'}
          </Button>
        </Form>
      </section>
    </>
  );
}