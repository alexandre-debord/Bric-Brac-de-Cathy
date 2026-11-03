export const STATUTS = {
    en_attente_paiement: {
        libelle: 'En attente de paiement',
        couleur: 'warning', 
        suivants: ['payee', 'annulee']
    },
    payee: {
        libelle: 'Payée',
        couleur: 'primary', 
        suivants: ['expediee', 'annulee']
    },
    expediee: {
        libelle: 'Expédiée',
        couleur: 'success', 
        suivants: []
    },
    annulee: {
        libelle: 'Annulée',
        couleur: 'secondary', 
        suivants: []
    }
};


export function libelleStatut(code) {

    return STATUTS[code]?.libelle ?? code;
}