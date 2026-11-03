import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { Offcanvas } from 'react-bootstrap';
import { Bag, Gem, Tags, List, BoxArrowRight, Shop } from 'react-bootstrap-icons';
import { useAuth } from '../../context/AuthContext';
import '../../css/Admin.css';

const LIENS = [
  { to: '/admin/commandes', libelle: 'Commandes', Icone: Bag },
  { to: '/admin/produits', libelle: 'Produits', Icone: Gem },
  { to: '/admin/categories', libelle: 'Catégories', Icone: Tags },
];

function Marque() {
  return (
    <div className="admin-marque">
      <span className="admin-marque-nom">Le Bric à Brac de Cathy</span>
      <span className="admin-marque-sous">Atelier &amp; administration</span>
    </div>
  );
}

function NavAdmin({ onNaviguer }) {
  return (
    <nav aria-label="Administration" className="d-flex flex-column flex-grow-1">
      <ul className="admin-nav">
        {LIENS.map(({ to, libelle, Icone }) => (
          <li key={to}>
            <NavLink to={to} className="admin-nav-lien" onClick={onNaviguer}>
              <Icone size={16} aria-hidden="true" />
              <span>{libelle}</span>
            </NavLink>
          </li>
        ))}
      </ul>
      <NavLink to="/" className="admin-retour-site" onClick={onNaviguer}>
        <Shop size={14} aria-hidden="true" /> Voir la boutique
      </NavLink>
    </nav>
  );
}

export default function AdminLayout() {
  const { utilisateur, deconnexion } = useAuth();
  const [menuOuvert, setMenuOuvert] = useState(false);
  const fermerMenu = () => setMenuOuvert(false);

  return (
    <div className="admin">
      {/* Ordinateur : barre latérale fixe */}
      <aside className="admin-sidebar d-none d-lg-flex">
        <Marque />
        <NavAdmin />
      </aside>

      {/* Mobile : même navigation dans un panneau */}
      <Offcanvas show={menuOuvert} onHide={fermerMenu} placement="start" className="admin-offcanvas">
        <Offcanvas.Header closeButton closeVariant="white">
          <Marque />
        </Offcanvas.Header>
        <Offcanvas.Body className="d-flex flex-column">
          <NavAdmin onNaviguer={fermerMenu} />
        </Offcanvas.Body>
      </Offcanvas>

      <div className="admin-principal">
        <header className="admin-entete">
          <button
            type="button"
            className="admin-burger d-lg-none"
            aria-label="Ouvrir le menu d'administration"
            onClick={() => setMenuOuvert(true)}
          >
            <List size={22} />
          </button>

          <div className="admin-utilisateur ms-auto">
            <span className="admin-utilisateur-nom">{utilisateur?.nom}</span>
            <span className="admin-utilisateur-role">Administratrice</span>
          </div>

          <button type="button" className="admin-deconnexion" onClick={deconnexion}>
            <BoxArrowRight size={14} aria-hidden="true" /> Déconnexion
          </button>
        </header>

        <main className="admin-contenu">
          <Outlet />
        </main>
      </div>
    </div>
  );
}