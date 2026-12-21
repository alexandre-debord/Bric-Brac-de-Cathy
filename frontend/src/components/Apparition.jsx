import { useEffect, useRef, useState } from 'react';

// Fait apparaître son contenu en fondu, en montant légèrement,
// la première fois qu'il arrive à l'écran.
// <Apparition as="li" delai={100}> … </Apparition>
export default function Apparition({ as: Balise = 'div', delai = 0, className = '', style, children, ...autres }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    // Navigateur trop ancien : on affiche directement
    if (!('IntersectionObserver' in window)) {
      setVisible(true);
      return;
    }

    const observateur = new IntersectionObserver(
      ([entree]) => {
        if (entree.isIntersecting) {
          setVisible(true);
          observateur.disconnect(); // une seule fois : pas de nouvelle animation en remontant
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -40px 0px' }
    );

    observateur.observe(element);
    return () => observateur.disconnect();
  }, []);

  return (
    <Balise
      ref={ref}
      className={`apparition${visible ? ' visible' : ''} ${className}`.trim()}
      style={{ ...style, '--delai': `${delai}ms` }}
      {...autres}
    >
      {children}
    </Balise>
  );
}