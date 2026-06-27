<?php

namespace App\Http\Middleware;

use App\Models\CustomerToken;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureCustomerToken
{
    public function handle(Request $request, Closure $next): Response
    {
        $token = $request->bearerToken();

        if (!$token) {
            return response()->json(['message' => 'No autenticado'], 401);
        }

        $customerToken = CustomerToken::query()
            ->with('user')
            ->where('token_hash', hash('sha256', $token))
            ->first();

        if (!$customerToken || $customerToken->user?->is_admin) {
            return response()->json(['message' => 'No autorizado'], 403);
        }

        if ($customerToken->expires_at && $customerToken->expires_at->isPast()) {
            $customerToken->delete();
            return response()->json(['message' => 'Sesión expirada'], 401);
        }

        $request->setUserResolver(fn () => $customerToken->user);
        $request->attributes->set('customer_token', $customerToken);

        return $next($request);
    }
}
