import { useEffect, useRef, useState } from 'react';
import { Container, Row, Col, Nav, Offcanvas } from 'react-bootstrap';
import { List, Bag } from 'react-bootstrap-icons';
import { NavLink } from 'react-router-dom';
import { usePanier } from '../hooks/usePanier';
import { useAuth } from '../context/AuthContext';


import '../css/TopBar.css';




const TopBar = () => {
    const [showMenu, setShowMenu] = useState(false);
    const { totalItems } = usePanier();

    // Rebond du panier : à chaque fois que le nombre d'articles AUGMENTE,
    // on incrémente « rebond ». Il sert de key : React recrée les éléments
    // et l'animation CSS repart de zéro, même pour deux ajouts rapides.
    const [rebond, setRebond] = useState(0);
    const totalPrecedent = useRef(totalItems);

    useEffect(() => {
        if (totalItems > totalPrecedent.current) {
            setRebond((n) => n + 1);
        }
        totalPrecedent.current = totalItems;
    }, [totalItems]);

    const { estConnecte, deconnexion, estAdmin } = useAuth();

    const handleClose = () => setShowMenu(false);
    const handleShow = () => setShowMenu(true);

    return (
        <>
            <header className="topbar-custom">
                <Container fluid className="px-3 px-lg-4">
                    <Row className="align-items-center">


                        {/* Gauche : menu mobile + navigation sur grand écran */}
                        <Col xs={3} lg={4} className="d-flex align-items-center gap-4">
                            <button
                                className="topbar-menu-btn d-lg-none"
                                type="button"
                                aria-label="Ouvrir le menu"
                                onClick={handleShow}
                            >
                                <List size={22} />
                                <span className="d-none d-sm-inline ms-1">MENU</span>
                            </button>

                            <Nav.Link className="topbar-link d-none d-lg-inline" as={NavLink} to="/produits">
                                La Boutique
                            </Nav.Link>

                            {estAdmin && (
                                <Nav.Link className="topbar-link d-none d-lg-inline" as={NavLink} to="/admin">
                                    Admin
                                </Nav.Link>
                            )}
                        </Col>
                        {/* Centre : Titre de la marque */}

                        <Col xs={6} lg={4} className="text-center">
                            <Nav.Link className="topbar-brand" as={NavLink} to="/">
                                Le Bric à Brac de Cathy
                            </Nav.Link>
                        </Col>

                        {/* Droite : Liens */}
                        <Col xs={3} lg={4}>
                            <div className="topbar-right">

                                {estConnecte ? (
                                    <Nav.Link as={NavLink} className="topbar-link d-none d-lg-inline" to="/compte">
                                        Mon compte
                                    </Nav.Link>
                                ) : (
                                    <Nav.Link as={NavLink} className="topbar-link d-none d-lg-inline" to="/connexion">
                                        Se connecter
                                    </Nav.Link>
                                )}


                                {/* Panier */}
                                <Nav.Link
                                    className="topbar-cart-link"
                                    as={NavLink}
                                    to="/panier"
                                    aria-label={`Panier, ${totalItems} article(s)`}
                                >
                                    <Bag size={18} key={`sac-${rebond}`} className={`topbar-sac${rebond ? ' rebond' : ''}`} />
                                    <span className="d-none d-sm-inline ms-1">Panier</span>{' '}
                                    <span key={`compteur-${rebond}`} className={`topbar-compteur${rebond ? ' rebond' : ''}`}>
                                        ({totalItems})
                                    </span>
                                </Nav.Link>
                            </div>
                        </Col>

                    </Row>
                </Container>
            </header>

            {/* Panneau latéral Burger */}

            <Offcanvas
                show={showMenu}
                onHide={handleClose}
                placement="start"
                className="offcanvas-custom"
            >
                <Offcanvas.Header closeButton className="px-4 pt-4">
                    <Offcanvas.Title className="text-uppercase fs-6 offcanvas-title-spaced ">
                        Navigation
                    </Offcanvas.Title>
                </Offcanvas.Header>

                <Offcanvas.Body className="d-flex flex-column px-4 pb-4">
                    <ul className="offcanvas-menu-list">
                        <li className="offcanvas-menu-item">
                            <Nav.Link as={NavLink} to="/" className="offcanvas-menu-link" onClick={handleClose}>
                                Accueil
                            </Nav.Link>
                        </li>
                        <li className="offcanvas-menu-item">
                            <Nav.Link as={NavLink} to="/produits" className="offcanvas-menu-link" onClick={handleClose}>
                                La Boutique
                            </Nav.Link>
                        </li>
                        {estConnecte && (
                            <li className="offcanvas-menu-item">
                                <Nav.Link as={NavLink} to="/compte" className="offcanvas-menu-link" onClick={handleClose}>
                                    Mon compte
                                </Nav.Link>
                            </li>
                        )}
                        <li className="offcanvas-menu-item">
                            {estConnecte ? (
                                <Nav.Link as="button" type="button" className="offcanvas-menu-link"
                                    onClick={() => { deconnexion(); handleClose(); }}>
                                    Se déconnecter
                                </Nav.Link>
                            ) : (
                                <Nav.Link as={NavLink} to="/connexion" className="offcanvas-menu-link" onClick={handleClose}>
                                    Se connecter
                                </Nav.Link>
                            )}
                        </li>
                        <li className="offcanvas-menu-item">
                            <Nav.Link as={NavLink} to="/contact" className="offcanvas-menu-link" onClick={handleClose}>
                                Contact
                            </Nav.Link>
                        </li>
                        {estAdmin && (
                            <li className="offcanvas-menu-item">
                                <Nav.Link as={NavLink} to="/admin" className="offcanvas-menu-link"
                                    onClick={handleClose}>
                                    Admin
                                </Nav.Link>
                            </li>
                        )}
                    </ul>

                    <div className="offcanvas-footer-info">
                        <p className="m-0">© Le Bric à Brac de Cathy</p>
                        <small>Créations artisanales & fait main</small>
                    </div>
                </Offcanvas.Body>
            </Offcanvas>
        </>
    );
};

export default TopBar;