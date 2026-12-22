<?php

namespace App\Service;

use App\Entity\User;
use Psr\Log\LoggerInterface;
use Symfony\Bridge\Twig\Mime\TemplatedEmail;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\Mailer\Exception\TransportExceptionInterface;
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

    private function envoyer(TemplatedEmail $email): void
    {
        $email->from(new Address($this->adresseExpediteur, 'Le Bric à Brac de Cathy'));

        try {
            $this->mailer->send($email);
        } catch (TransportExceptionInterface $e) {
            // Serveur d'envoi en panne : on le note dans les logs sans faire planter la route.
            // Sinon, un 500 sur « mot de passe oublié » révélerait que l'email existe.
            $this->logger->error('Envoi d\'email impossible : ' . $e->getMessage());
        }
    }
}