export class ErreurApi extends Error {
  constructor(message, status, champs = null) {
    super(message);
    this.status = status;
    this.champs = champs; // ex. { email: ["Format d'email invalide."] }
  }
}

export async function apiFetch(chemin, { method = 'GET', corps, token } = {}) {
  // Un FormData (envoi de fichier) part tel quel : c'est le navigateur qui écrit
  // le Content-Type "multipart/form-data" avec sa délimitation. Le reste part en JSON.
  const estFormulaire = corps instanceof FormData;

  const headers = {};
  if (corps !== undefined && !estFormulaire) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let body;
  if (corps !== undefined) body = estFormulaire ? corps : JSON.stringify(corps);

  let reponse;
  try {
    reponse = await fetch(`${import.meta.env.VITE_API_URL}${chemin}`, { method, headers, body });
  } catch {
    // fetch ne rejette QUE si la requête n'a pas pu partir ou aboutir (serveur arrêté, CORS…)
    throw new ErreurApi('Impossible de contacter le serveur.', 0);
  }

  // Certaines réponses n'ont pas de corps JSON : on ne plante pas pour autant
  const data = await reponse.json().catch(() => null);

  if (!reponse.ok) {
    throw new ErreurApi(
      data?.error ?? (data?.errors ? 'Certains champs sont invalides.' : 'Erreur serveur, réessaie plus tard.'),
      reponse.status,
      data?.errors ?? null,
    );
  }
  return data;
}