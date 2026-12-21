import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from 'react-bootstrap';
import { Envelope, Facebook, Check2 } from 'react-bootstrap-icons';
import Apparition from '../components/Apparition';
import '../css/Contact.css';

// Coordonnées de la boutique : les mêmes que dans le pied de page (Footer.jsx)
const EMAIL = 'contact@bricabraccathy.fr';
const FACEBOOK = 'https://www.facebook.com/profile.php?id=61573876764453';

// Lien mailto avec l'objet déjà rempli
function lienEmail(objet) {
  return `mailto:${EMAIL}?subject=${encodeURIComponent(objet)}`;
}

export default function Contact() {
  const [copie, setCopie] = useState(false);

  async function copierEmail() {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopie(true);
      setTimeout(() => setCopie(false), 2000);
    } catch {
      // Presse-papiers refusé par le navigateur : l'adresse reste affichée en clair
    }
  }

  return (
    <>
      <title>Contact – Le Bric à Brac de Cathy</title>
      <meta name="description" content="Contactez Cathy pour une question sur une création ou une commande : par email ou sur Facebook." />

      <section className="contact-bandeau">
        <div className="contact-bandeau-contenu">
          <p className="libelle mb-0">Contact</p>
          <h1 className="contact-titre">Parlons de votre <em>prochain bijou.</em></h1>
          <p className="contact-intro">
            Une question sur une création, une commande ou une idée de cadeau ?
            Écrivez à Cathy : elle vous répond personnellement.
          </p>
        </div>
      </section>

      <div className="contact-page">
        <ul className="contact-cartes">
          {/* Email */}
          <Apparition as="li">
            <div className="contact-carte">
              <span className="contact-icone" aria-hidden="true"><Envelope size={20} /></span>
              <h2>Par email</h2>
              <p>Pour toute question, sur un bijou comme sur une commande.</p>
              <p className="contact-valeur">{EMAIL}</p>
              <div className="contact-actions">
                <Button href={lienEmail('Question sur la boutique')} variant="bordeaux">
                  Écrire un email
                </Button>
                <Button variant="outline-secondary" onClick={copierEmail} aria-live="polite">
                  {copie ? <><Check2 aria-hidden="true" className="me-1" />Adresse copiée</> : "Copier l'adresse"}
                </Button>
              </div>
            </div>
          </Apparition>

          {/* Facebook */}
          <Apparition as="li" delai={100}>
            <div className="contact-carte">
              <span className="contact-icone" aria-hidden="true"><Facebook size={20} /></span>
              <h2>Sur Facebook</h2>
              <p>Les dernières créations, les nouvelles de l'atelier et les messages privés.</p>
              <p className="contact-valeur">Le Bric à Brac de Cathy</p>
              <div className="contact-actions">
                <Button href={FACEBOOK} target="_blank" rel="noreferrer" variant="bordeaux">
                  Voir la page <span className="visually-hidden">(ouvre un nouvel onglet)</span>
                </Button>
              </div>
            </div>
          </Apparition>
        </ul>

        <div className="contact-encart">
          <p>
            <strong>Une question sur une commande ?</strong> Indiquez son numéro dans votre message,
            vous le trouverez dans votre espace client.
          </p>
          <Link to="/compte" className="btn btn-contour-bordeaux">Mes commandes</Link>
        </div>
      </div>
    </>
  );
}