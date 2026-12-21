import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import 'bootstrap/dist/css/bootstrap.min.css';
import './index.css';

// Mises en page
import SiteLayout from './components/SiteLayout.jsx';
import AdminLayout from './components/admin/AdminLayout.jsx';
import RouteAdmin from './components/RouteAdmin.jsx';

// Pages du site
import Accueil from './pages/Accueil.jsx';
import Panier from './pages/Panier.jsx';
import Produits from './pages/Produits.jsx';
import ProduitDetail from './pages/ProduitDetail.jsx';
import Connexion from './pages/Connexion.jsx';
import Commande from './pages/Commande.jsx';
import Confirmation from './pages/Confirmation.jsx';
import Inscription from './pages/Inscription.jsx';
import MotDePasseOublie from './pages/MotDePasseOublie.jsx';
import ReinitialiserMotDePasse from './pages/ReinitialiserMotDePasse.jsx';
import CompteLayout from './pages/compte/CompteLayout.jsx';
import CompteCommandes from './pages/compte/CompteCommandes.jsx';
import CompteCommandeDetail from './pages/compte/CompteCommandeDetail.jsx';
import CompteAdresses from './pages/compte/CompteAdresses.jsx';
import CompteInformations from './pages/compte/CompteInformations.jsx';
import Contact from './pages/Contact.jsx';

// Pages admin
import AdminCommandes from './pages/admin/AdminCommandes.jsx';
import AdminCommandeDetail from './pages/admin/AdminCommandeDetail.jsx'; // Importation ajoutée
import AdminProduits from './pages/admin/AdminProduits.jsx';
import AdminCategories from './pages/admin/AdminCategories.jsx';
import AdminProduitForm from './pages/admin/AdminProduitForm';

function App() {
    return (
        <BrowserRouter>
            <Routes>
                {/* Site public */}
                <Route element={<SiteLayout />}>
                    <Route path="/mot-de-passe-oublie" element={<MotDePasseOublie />} />
                    <Route path="/reinitialiser-mot-de-passe" element={<ReinitialiserMotDePasse />} />
                    <Route path="/" element={<Accueil />} />
                    <Route path="/panier" element={<Panier />} />
                    <Route path="/produits" element={<Produits />} />
                    <Route path="/produits/:id" element={<ProduitDetail />} />
                    <Route path="/connexion" element={<Connexion />} />
                    <Route path="/commande" element={<Commande />} />
                    <Route path="/commande/confirmation" element={<Confirmation />} />
                    <Route path="/inscription" element={<Inscription />} />
                    <Route path="/compte" element={<CompteLayout />}>
                        <Route index element={<CompteCommandes />} />
                        <Route path="commandes/:id" element={<CompteCommandeDetail />} />
                        <Route path="adresses" element={<CompteAdresses />} />
                        <Route path="informations" element={<CompteInformations />} />
                    </Route>
                    <Route path="/contact" element={<Contact />} />
                    <Route path="*" element={<p className="text-center py-5">Page introuvable</p>} />
                </Route>

                {/* Espace admin */}
                <Route path="/admin" element={<RouteAdmin><AdminLayout /></RouteAdmin>}>
                    <Route index element={<Navigate to="commandes" replace />} />
                    <Route path="commandes" element={<AdminCommandes />} />
                    <Route path="commandes/:id" element={<AdminCommandeDetail />} />
                    <Route path="produits" element={<AdminProduits />} />
                    <Route path="produits/nouveau" element={<AdminProduitForm />} />
                    <Route path="produits/:id" element={<AdminProduitForm />} />
                    <Route path="categories" element={<AdminCategories />} />
                </Route>
            </Routes>
        </BrowserRouter>
    );
}

export default App;
