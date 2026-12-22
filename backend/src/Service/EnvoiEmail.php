<?php

namespace App\Service;

use App\Entity\Commande;
use App\Entity\User;
use Psr\Log\LoggerInterface;
use Symfony\Bridge\Twig\Mime\TemplatedEmail;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\Mailer\MailerInterface;
use Symfony\Component\Mime\Address;

/**
 * Tous les emails envoyés par la boutique passent par ici :
 * même expéditeur, même gestion des erreurs.
 */
class EnvoiEmail
{
    public function __construct(
        private MailerInterface $mailer,
        private LoggerInterface $logger,
        private CalculateurTotal $calculateur,
        #[Autowire(env: 'FRONT_URL')]
        private string $urlFront,
        #[Autowire(env: 'MAILER_FROM')]
        private string $adresseExpediteur,
    ) {
    }

    public function reinitialisationMotDePasse(User $user, string $token): void
    {
        $lien = rtrim($this->urlFront, '/') . '/reinitialiser-mot-de-passe?token=' . urlencode($token);

        $email = (new TemplatedEmail())
            ->to($user->getEmail())
            ->subject('Réinitialisation de votre mot de passe')
            ->htmlTemplate('emails/reinitialisation.html.twig')
            ->textTemplate('emails/reinitialisation.txt.twig')
            ->context([
                'prenom' => $user->getPrenom(),
                'lien'   => $lien,
            ]);

        $this->envoyer($email);
    }

    /** Paiement reçu : récapitulatif complet de la commande */
    public function commandePayee(Commande $commande): void
    {
        $this->envoyerSurCommande(
            $commande,
            sprintf('Commande n°%d confirmée', $commande->getId()),
            'commande_payee'
        );
    }

    /** Colis parti */
    public function commandeExpediee(Commande $commande): void
    {
        $this->envoyerSurCommande(
            $commande,
            sprintf('Votre commande n°%d est en route', $commande->getId()),
            'commande_expediee'
        );
    }

    /** Commande annulée (par la boutique, ou paiement jamais reçu) */
    public function commandeAnnulee(Commande $commande): void
    {
        $this->envoyerSurCommande(
            $commande,
            sprintf('Commande n°%d annulée', $commande->getId()),
            'commande_annulee'
        );
    }

    /** Partie commune aux trois emails de commande : destinataire, récapitulatif, lien */
    private function envoyerSurCommande(Commande $commande, string $sujet, string $gabarit): void
    {
        $client = $commande->getUtilisateur();

        $email = (new TemplatedEmail())
            ->to($client->getEmail())
            ->subject($sujet)
            ->htmlTemplate("emails/$gabarit.html.twig")
            ->textTemplate("emails/$gabarit.txt.twig")
            ->context([
                'prenom'       => $client->getPrenom(),
                'commande'     => $this->recapitulatif($commande),
                'lien_contact' => rtrim($this->urlFront, '/') . '/contact',
            ]);

        $this->envoyer($email);
    }

    /**
     * Prépare des données simples pour les gabarits (Twig n'a pas à connaître les entités).
     * Les montants sont calculés en centimes, comme partout ailleurs, puis formatés.
     */
    private function recapitulatif(Commande $commande): array
    {
        $lignes = [];
        $totalCentimes = 0;

        foreach ($commande->getLignesCommande() as $ligne) {
            $declinaison = $ligne->getDeclinaison();
            $sousTotal = $this->calculateur->enCentimes($ligne->getPrixUnit()) * $ligne->getQuantite();
            $totalCentimes += $sousTotal;

            $lignes[] = [
                'produit'    => $declinaison->getProduit()->getNomDuProduit(),
                'couleur'    => $declinaison->getCouleur()?->getChoixCouleur(),
                'quantite'   => $ligne->getQuantite(),
                'prix_unit'  => $this->euros($this->calculateur->enCentimes($ligne->getPrixUnit())),
                'sous_total' => $this->euros($sousTotal),
            ];
        }

        $adresse = $commande->getAdresseLivraison();

        return [
            'numero'  => $commande->getId(),
            'date'    => $commande->getDateCommande()->format('d/m/Y'),
            'lignes'  => $lignes,
            'total'   => $this->euros($totalCentimes),
            'adresse' => [
                'rue'         => $adresse->getRue(),
                'code_postal' => $adresse->getCodePostal(),
                'ville'       => $adresse->getVille(),
                'pays'        => $adresse->getPays(),
            ],
            'lien'    => rtrim($this->urlFront, '/') . '/compte/commandes/' . $commande->getId(),
        ];
    }

    /** 1490 → "14,90 €" (espace insécable avant le symbole) */
    private function euros(int $centimes): string
    {
        return number_format($centimes / 100, 2, ',', "\u{202F}") . "\u{00A0}€";
    }

    private function envoyer(TemplatedEmail $email): void
    {
        $email->from(new Address($this->adresseExpediteur, 'Le Bric à Brac de Cathy'));

        try {
            $this->mailer->send($email);
        } catch (\Throwable $e) {
            // Serveur d'envoi en panne, gabarit introuvable… : on le note dans les logs
            // sans faire planter la route. L'action principale (changement de statut,
            // demande de mot de passe) a déjà réussi, l'email n'est qu'une conséquence.
            // Sans ça, un 500 sur « mot de passe oublié » révélerait aussi que l'email existe.
            $this->logger->error('Envoi d\'email impossible : ' . $e->getMessage(), ['exception' => $e]);
        }
    }
}