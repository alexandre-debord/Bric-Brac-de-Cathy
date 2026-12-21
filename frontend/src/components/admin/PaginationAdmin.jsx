import { ChevronLeft, ChevronRight } from 'react-bootstrap-icons';
import '../../css/Pagination.css';

// Les numéros à afficher : la première, la dernière, et les voisines de la page actuelle.
// Les trous sont remplacés par « … » : 1 … 4 5 6 … 12
function numeros(page, total) {
  const garder = new Set([1, total, page - 1, page, page + 1]);
  const liste = [];
  for (let n = 1; n <= total; n++) {
    if (garder.has(n)) liste.push(n);
    else if (liste[liste.length - 1] !== '…') liste.push('…');
  }
  return liste;
}

// Pagination centrée, réutilisable dans toutes les listes de l'admin
export default function PaginationAdmin({ page, nombrePages, onChange, resume }) {
  return (
    <div className="pagination-admin">
      {nombrePages > 1 && (
        <nav aria-label="Pagination">
          <ul>
            <li>
              <button type="button" className="fleche" onClick={() => onChange(page - 1)}
                disabled={page === 1} aria-label="Page précédente">
                <ChevronLeft aria-hidden="true" />
              </button>
            </li>

            {numeros(page, nombrePages).map((n, i) => (
              <li key={n === '…' ? `trou-${i}` : n}>
                {n === '…' ? (
                  <span className="trou" aria-hidden="true">…</span>
                ) : (
                  <button type="button" onClick={() => onChange(n)}
                    aria-current={n === page ? 'page' : undefined}
                    aria-label={`Page ${n}`}>
                    {n}
                  </button>
                )}
              </li>
            ))}

            <li>
              <button type="button" className="fleche" onClick={() => onChange(page + 1)}
                disabled={page === nombrePages} aria-label="Page suivante">
                <ChevronRight aria-hidden="true" />
              </button>
            </li>
          </ul>
        </nav>
      )}

      {resume && <p className="resume" aria-live="polite">{resume}</p>}
    </div>
  );
}