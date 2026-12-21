import { Navigate, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Spinner } from 'react-bootstrap';
import { BoxSeam, GeoAlt, Person, BoxArrowRight } from 'react-bootstrap-icons';
import { useAuth } from '../../context/AuthContext';
import '../../css/Compte.css';

const LIENS = [
  { to: '/compte', fin: true, icone: BoxSeam, texte: 'Mes commandes' },
  { to: '/compte/adresses', fin: false, icone: GeoAlt, texte: 'Mes adresses' },
  { to: '/compte/informations', fin: false, icone: Person, texte: 'Mes informations' },
];

// Cadre commun aux pages de l'espace client : protection, titre et menu.
export default function CompteLayout() {
  const { estConnecte, utilisateur, chargementUtilisateur, deconnexion } = useAuth();
  const location = useLocation();

  // Pas connecté : direction la connexion, puis retour ici
  if (!estConnecte) {
    return <Navigate to="/connexion" state={{ retour: location.pathname }} replace />;
  }

  return (
    <div className="compte-page">
      <title>Mon compte – Le Bric à Brac de Cathy</title>

      <p className="libelle mb-0">Mon compte</p>
      <h1 className="compte-titre">
        {chargementUtilisateur
          ? <Spinner animation="border" size="sm" role="status"><span className="visually-hidden">Chargement…</span></Spinner>
          : `Bonjour${utilisateur?.prenom ? ` ${utilisateur.prenom}` : ''}`}
      </h1>

      <div className="compte-grille">
        <nav aria-label="Mon compte">
          <ul className="compte-menu">
            {LIENS.map(({ to, fin, icone: Icone, texte }) => (
              <li key={to}>
                <NavLink to={to} end={fin}>
                  <Icone aria-hidden="true" />
                  {texte}
                </NavLink>
              </li>
            ))}
            <li>
              <button type="button" className="compte-deconnexion" onClick={deconnexion}>
                <BoxArrowRight aria-hidden="true" />
                Se déconnecter
              </button>
            </li>
          </ul>
        </nav>

        <div>
          <Outlet />
        </div>
      </div>
    </div>
  );
}