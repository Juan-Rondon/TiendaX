<?php

namespace App\Http\Middleware;

use App\Models\AdminToken;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureAdminToken
{
    public function handle(Request $request, Closure $next): Response
    {
        $token = $request->bearerToken();

        if (!$token) {
            return response()->json(['message' => 'No autenticado'], 401);
        }

        $adminToken = AdminToken::query()
            ->with('user')
            ->where('token_hash', hash('sha256', $token))
            ->first();

        if (!$adminToken || !$adminToken->user?->is_admin) {
            return response()->json(['message' => 'No autorizado'], 403);
        }

        if ($adminToken->expires_at && $adminToken->expires_at->isPast()) {
            $adminToken->delete();
            return response()->json(['message' => 'Sesión expirada'], 401);
        }

        $request->setUserResolver(fn () => $adminToken->user);
        $request->attributes->set('admin_token', $adminToken);

        return $next($request);
    }
}
