// Photo à afficher pour un produit dans les listes (catalogue, accueil, admin…).
// Le serveur la calcule : photo choisie par l'admin, sinon photo de la 1re couleur en stock.
export function urlImageProduit(produit) {
  return produit.urlImagePrincipale ?? null;
}