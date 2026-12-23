import { useState } from 'react';
import { Alert, Spinner } from 'react-bootstrap';
import { Images, Star, StarFill, XLg } from 'react-bootstrap-icons';
import { useApi } from '../../hooks/useApi';
import '../../css/AdminProduit.css';

// Mêmes règles que le serveur (ImageController) : vérifiées ici pour prévenir tout de suite
const TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const TAILLE_MAX = 2 * 1024 * 1024; // 2 Mo

/**
 * Photos d'UNE couleur. La liste est gardée par le parent (GestionDeclinaisons),
 * qui affiche aussi le nombre de photos de chaque couleur.
 */
export default function GestionPhotos({
  idProduit, idDeclinaison, nomCouleur, images, onImagesChange,
  idImagePrincipale, onChoisirPrincipale, choixEnCours,
}) {
  const api = useApi();
  const [envoi, setEnvoi] = useState(null);           // { fait, total } pendant l'envoi
  const [idSuppression, setIdSuppression] = useState(null);
  const [erreurs, setErreurs] = useState([]);
  const [survol, setSurvol] = useState(false);

  const urlImages = `/api/produits/${idProduit}/declinaisons/${idDeclinaison}/images`;

  async function envoyer(fichiers) {
    const liste = Array.from(fichiers);
    if (liste.length === 0) return;

    const problemes = [];
    const valides = liste.filter((f) => {
      if (!TYPES.includes(f.type)) { problemes.push(`${f.name} : formats acceptés JPEG, PNG ou WebP.`); return false; }
      if (f.size > TAILLE_MAX) { problemes.push(`${f.name} : 2 Mo maximum.`); return false; }
      return true;
    });

    setErreurs(problemes);
    if (valides.length === 0) return;

    // Une photo après l'autre : le serveur en reçoit une par requête
    let liste2 = images;
    for (let i = 0; i < valides.length; i++) {
      setEnvoi({ fait: i, total: valides.length });
      const formulaire = new FormData();
      formulaire.append('image', valides[i]);
      try {
        const image = await api(urlImages, { method: 'POST', corps: formulaire });
        liste2 = [...liste2, image];
        onImagesChange(liste2);
      } catch (err) {
        setErreurs((prec) => [...prec, `${valides[i].name} : ${err.message}`]);
      }
    }
    setEnvoi(null);
  }

  async function supprimer(image) {
    if (!window.confirm('Supprimer cette photo ?')) return;

    setIdSuppression(image.id);
    try {
      await api(`${urlImages}/${image.id}`, { method: 'DELETE' });
      onImagesChange(images.filter((i) => i.id !== image.id), image.id);
    } catch (err) {
      setErreurs([err.message]);
    } finally {
      setIdSuppression(null);
    }
  }

  return (
    <div className="decl-photos">
      <p className="admin-texte-doux mb-2">
        Photos de la couleur <strong>{nomCouleur}</strong>, affichées quand le client la choisit.
        L'étoile désigne la photo du catalogue. JPEG, PNG ou WebP, 2 Mo maximum.
      </p>

      {erreurs.length > 0 && (
        <Alert variant="danger" dismissible onClose={() => setErreurs([])}>
          <ul className="mb-0 ps-3">
            {erreurs.map((texte) => <li key={texte}>{texte}</li>)}
          </ul>
        </Alert>
      )}

      {images.length > 0 && (
        <ul className="photos-grille">
          {images.map((image, index) => {
            const principale = image.id === idImagePrincipale;
            return (
              <li key={image.id} className={`photo${principale ? ' photo--principale' : ''}`}>
                <img src={image.urlImage} alt={`${nomCouleur}, photo ${index + 1}`} />

                {/* Un clic choisit la photo du catalogue ; un 2e clic revient au choix automatique */}
                <button
                  type="button"
                  className="photo-etoile"
                  onClick={() => onChoisirPrincipale(principale ? null : image.id)}
                  disabled={choixEnCours}
                  aria-pressed={principale}
                  aria-label={principale
                    ? `Photo ${index + 1} : photo du catalogue (cliquer pour retirer)`
                    : `Utiliser la photo ${index + 1} dans le catalogue`}
                  title={principale ? 'Photo du catalogue' : 'Utiliser dans le catalogue'}
                >
                  {principale ? <StarFill size={15} aria-hidden="true" /> : <Star size={15} aria-hidden="true" />}
                </button>
                {principale && <span className="photo-principale">Photo du catalogue</span>}

                <button
                  type="button"
                  className="photo-supprimer"
                  onClick={() => supprimer(image)}
                  disabled={idSuppression === image.id}
                  aria-label={`Supprimer la photo ${index + 1}`}
                >
                  {idSuppression === image.id
                    ? <Spinner animation="border" size="sm" />
                    : <XLg size={14} aria-hidden="true" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {/* Zone de dépôt : clic ou glisser-déposer */}
      <label
        className={`photos-depot${survol ? ' survol' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setSurvol(true); }}
        onDragLeave={() => setSurvol(false)}
        onDrop={(e) => { e.preventDefault(); setSurvol(false); if (!envoi) envoyer(e.dataTransfer.files); }}
      >
        <input
          type="file"
          accept={TYPES.join(',')}
          multiple
          disabled={Boolean(envoi)}
          onChange={(e) => { envoyer(e.target.files); e.target.value = ''; }}
        />
        {envoi ? (
          <>
            <Spinner animation="border" size="sm" />
            <span aria-live="polite">Envoi de la photo {envoi.fait + 1} sur {envoi.total}…</span>
          </>
        ) : (
          <>
            <Images size={26} aria-hidden="true" />
            <span><strong>Ajouter des photos</strong> ou les glisser ici</span>
          </>
        )}
      </label>
    </div>
  );
}