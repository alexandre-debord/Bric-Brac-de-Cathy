/**
 * Transforme une chaîne de date ISO (ex: "2026-10-18T14:06:56+00:00")
 * en une chaîne au format français abrégé : « 18 oct. 2026 ».
 */
export function formaterDate(texte) {
    if (!texte) return '';
    
    const date = new Date(texte);
    
    // Configuration demandée : jour en chiffres, mois abrégé, année complète
    return date.toLocaleDateString('fr-FR', {
        day: 'numeric',   // ou '2-digit'
        month: 'short',   // 'short' donne 'oct.', 'janv.', etc.
        year: 'numeric'   // 'numeric' donne '2026'
    });
}
