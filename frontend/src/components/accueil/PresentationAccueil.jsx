import imagePresentation from "../../assets/presentationAccueil.jpg"; 
import '../../css/PresentationAccueil.css';
import Apparition from '../Apparition';

export default function PresentationAccueil() {
    return (
        <section className="presentation">
            <Apparition className="presentation-image">
                <img src={imagePresentation} alt="Bague dorée suspendue à une chaîne, devant un livre ouvert et des feuilles d'automne" />
            </Apparition>

            <Apparition className="presentation-texte" delai={150}>
                <p className="libelle presentation-surtitre">Le Geste de l'Artisane</p>
                <h2 className="presentation-titre">
                    La matière entre les mains, <em>le temps qui s'attarde.</em>
                </h2>
                <p className="presentation-paragraphe">Dans son atelier, Cathy sélectionne chaque perle, tord chaque fil,
                    assemble chaque couleur. Rien n'est laissé au hasard —
                    seulement au temps, à la patience et à l'envie de créer quelque
                    chose de profondément personnel.</p>
            </Apparition>
        </section>
    );
}