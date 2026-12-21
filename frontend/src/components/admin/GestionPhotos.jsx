import { useState } from 'react';
import { Alert, Spinner } from 'react-bootstrap';
import { Images, XLg } from 'react-bootstrap-icons';
import { useApi } from '../../hooks/useApi';
import '../../css/AdminProduit.css';

// Mêmes règles que le serveur (ImageController) : vérifiées ici pour prévenir tout de suite
const TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const TAILLE_MAX = 2 * 1024 * 1024; // 2 Mo

export default function GestionPhotos({ idProduit, nomProduit, imagesInitiales }) {
  const api = useApi();
  const [images, setImages] = useState(imagesInitiales ?? []);
  const [envoi, setEnvoi] = useState(null);           // { fait, total } pendant l'envoi
  const [idSuppression, setIdSuppression] = useState(null);
  const [erreurs, setErreurs] = useState([]);
  const [survol, setSurvol] = useState(false);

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
    for (let i = 0; i < valides.length; i++) {
      setEnvoi({ fait: i, total: valides.length });
      const formulaire = new FormData();
      formulaire.append('image', valides[i]);
      try {
        const image = await api(`/api/produits/${idProduit}/images`, { method: 'POST', corps: formulaire });
        setImages((prec) => [...prec, image]);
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
      await api(`/api/produits/${idProduit}/images/${image.id}`, { method: 'DELETE' });
      setImages((prec) => prec.filter((i) => i.id !== image.id));
    } catch (err) {
      setErreurs([err.message]);
    } finally {
      setIdSuppression(null);
    }
  }

  return (
    <div className="admin-carte admin-carte-padding mt-4">
      <h2 className="admin-carte-titre">Photos</h2>
      <p className="admin-texte-doux">
        La première photo est celle affichée dans le catalogue. JPEG, PNG ou WebP, 2 Mo maximum par photo.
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
          {images.map((image, index) => (
            <li key={image.id} className="photo">
              <img src={image.urlImage} alt={`${nomProduit}, photo ${index + 1}`} />
              {index === 0 && <span className="photo-principale">Photo principale</span>}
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
          ))}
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
            <span><strong>Choisir des photos</strong> ou les glisser ici</span>
          </>
        )}
      </label>
    </div>
  );
}