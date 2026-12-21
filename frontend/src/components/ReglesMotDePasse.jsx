import { CheckCircleFill, Circle } from 'react-bootstrap-icons';

export const MDP_MIN = 8;

// Les règles du mot de passe, cochées en direct pendant la saisie.
// Utilisé par l'inscription et par la réinitialisation.
export default function ReglesMotDePasse({ motDePasse, confirmation, id }) {
  const regles = [
    { ok: motDePasse.length >= MDP_MIN, texte: `${MDP_MIN} caractères minimum` },
    { ok: confirmation !== '' && confirmation === motDePasse, texte: 'Les deux mots de passe sont identiques' },
  ];

  return (
    <ul className="auth-regles" id={id}>
      {regles.map(({ ok, texte }) => (
        <li key={texte} className={ok ? 'ok' : ''}>
          {ok ? <CheckCircleFill size={14} aria-hidden="true" /> : <Circle size={14} aria-hidden="true" />}
          <span>{texte}</span>
          <span className="visually-hidden">{ok ? ' : respecté' : ' : pas encore respecté'}</span>
        </li>
      ))}
    </ul>
  );
}