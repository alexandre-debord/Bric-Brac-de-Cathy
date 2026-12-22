<?php

namespace App\Security;

use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Security\Core\Exception\AuthenticationException;
use Symfony\Component\Security\Core\Exception\TooManyLoginAttemptsAuthenticationException;
use Symfony\Component\Security\Http\Authentication\AuthenticationFailureHandlerInterface;

/**
 * Réponse quand une connexion échoue :
 * - trop de tentatives (login_throttling) → 429 avec un message en français ;
 * - sinon → le gestionnaire de Lexik répond 401, comme avant.
 */
class EchecConnexionHandler implements AuthenticationFailureHandlerInterface
{
    public function __construct(
        #[Autowire(service: 'lexik_jwt_authentication.handler.authentication_failure')]
        private AuthenticationFailureHandlerInterface $gestionnaireLexik,
    ) {
    }

    public function onAuthenticationFailure(Request $request, AuthenticationException $exception): Response
    {
        if ($exception instanceof TooManyLoginAttemptsAuthenticationException) {
            // Symfony fournit le nombre de minutes restantes avant de pouvoir réessayer
            $minutes = max(1, (int) ($exception->getMessageData()['%minutes%'] ?? 15));

            return new JsonResponse(
                ['error' => sprintf(
                    'Trop de tentatives de connexion. Réessayez dans %d minute%s.',
                    $minutes,
                    $minutes > 1 ? 's' : ''
                )],
                Response::HTTP_TOO_MANY_REQUESTS
            );
        }

        return $this->gestionnaireLexik->onAuthenticationFailure($request, $exception);
    }
}