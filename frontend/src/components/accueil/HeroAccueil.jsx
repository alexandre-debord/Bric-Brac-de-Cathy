import { Link } from 'react-router-dom';
import imageHero from '../../assets/bijouxAccueil.png';
import '../../css/HeroAccueil.css';

// Chaque ligne du titre est dans un « masque » : elle glisse vers le haut
// pour apparaître, l'une après l'autre (voir HeroAccueil.css).
const LIGNES_TITRE = ['Le Bric', 'à Brac'];

export default function HeroAccueil() {
  return (
    <section className="hero">
      <div className="hero-texte">
        <p className="hero-surtitre libelle hero-entree" style={{ '--ordre': 0 }}>
          Bijoux &amp; petits articles artisanaux
        </p>

        <h1 className="hero-titre">
          {LIGNES_TITRE.map((ligne, i) => (
            <span key={ligne} className="hero-ligne">
              <span style={{ '--ordre': i + 1 }}>{ligne}</span>{' '}
            </span>
          ))}
          <span className="hero-ligne">
            <em style={{ '--ordre': 3 }}>de Cathy</em>
          </span>
        </h1>

        <p className="hero-intro hero-entree" style={{ '--ordre': 4 }}>
          Des petits trésors façonnés à la main, où chaque perle
          et chaque fil racontent une histoire. Découvrez l'art de
          l'unique.
        </p>
        <Link to="/produits" className="hero-bouton hero-entree" style={{ '--ordre': 5 }}>
          Découvrir la boutique
        </Link>
      </div>

      <div className="hero-image">
        <img src={imageHero} alt="Bijoux de présentation" />
      </div>
    </section>
  );
}