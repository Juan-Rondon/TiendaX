<?php

namespace App\Http\Controllers;

use App\Models\AdminToken;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;

class AdminAuthController extends Controller
{
    private const MAX_LOGIN_ATTEMPTS = 5;
    private const LOGIN_LOCK_SECONDS = 900;
    private const TOKEN_TTL_HOURS = 4;

    public function login(Request $request)
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $rateLimitKey = $this->loginRateLimitKey($request, $data['email']);

        if (RateLimiter::tooManyAttempts($rateLimitKey, self::MAX_LOGIN_ATTEMPTS)) {
            $seconds = RateLimiter::availableIn($rateLimitKey);

            $this->logSecurityEvent($request, $data['email'], 'admin_login_blocked');

            return response()->json([
                'message' => 'Demasiados intentos fallidos. Intenta nuevamente en ' . ceil($seconds / 60) . ' minutos.',
                'retry_after' => $seconds,
            ], 429);
        }

        $user = User::query()->where('email', $data['email'])->first();

        if (!$user || !$user->is_admin || !Hash::check($data['password'], $user->password)) {
            RateLimiter::hit($rateLimitKey, self::LOGIN_LOCK_SECONDS);
            $this->logSecurityEvent($request, $data['email'], 'admin_login_failed');

            return response()->json(['message' => 'Credenciales inválidas'], 422);
        }

        RateLimiter::clear($rateLimitKey);

        $plainToken = Str::random(64);

        AdminToken::query()->where('expires_at', '<', now())->delete();
        AdminToken::query()->where('user_id', $user->id)->delete();

        AdminToken::query()->create([
            'user_id' => $user->id,
            'token_hash' => hash('sha256', $plainToken),
            'expires_at' => now()->addHours(self::TOKEN_TTL_HOURS),
        ]);

        return response()->json([
            'token' => $plainToken,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
            ],
        ]);
    }

    public function me(Request $request)
    {
        $user = $request->user();

        return response()->json([
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
        ]);
    }

    public function logout(Request $request)
    {
        $request->attributes->get('admin_token')?->delete();

        return response()->json(['message' => 'Sesión cerrada']);
    }

    private function loginRateLimitKey(Request $request, string $email): string
    {
        return 'admin-login:' . Str::lower($email) . '|' . $request->ip();
    }

    private function logSecurityEvent(Request $request, string $email, string $event): void
    {
        Log::warning($event, [
            'email' => Str::lower($email),
            'ip' => $request->ip(),
            'user_agent' => Str::limit((string) $request->userAgent(), 180),
        ]);
    }
}
