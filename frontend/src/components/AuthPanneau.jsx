import { CheckLg } from 'react-bootstrap-icons';

const AVANTAGES = [
  'Retrouvez votre panier sur tous vos appareils',
  'Suivez vos commandes, de la préparation à l’envoi',
  'Enregistrez vos adresses pour commander plus vite',
];

// Panneau bordeaux de gauche, commun à la connexion et à l'inscription.
// Décoratif : il répète des informations, donc caché aux lecteurs d'écran.
export default function AuthPanneau({ titre }) {
  return (
    <aside className="auth-panneau" aria-hidden="true">
      <div>
        <p className="libelle mb-0">Le Bric à Brac de Cathy</p>
        <p className="auth-panneau-titre">{titre}</p>
      </div>
      <ul className="auth-avantages">
        {AVANTAGES.map((texte) => (
          <li key={texte}>
            <CheckLg size={16} />
            <span>{texte}</span>
          </li>
        ))}
      </ul>
    </aside>
  );
}