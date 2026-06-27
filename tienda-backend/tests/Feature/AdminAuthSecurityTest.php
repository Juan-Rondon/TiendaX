<?php

namespace Tests\Feature;

use App\Models\AdminToken;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Tests\TestCase;

class AdminAuthSecurityTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_login_is_rate_limited_after_failed_attempts(): void
    {
        $email = 'security-rate-limit@example.com';
        $rateLimitKey = 'admin-login:' . $email . '|127.0.0.1';

        RateLimiter::clear($rateLimitKey);

        for ($attempt = 1; $attempt <= 5; $attempt++) {
            $this->postJson('/api/admin/login', [
                'email' => $email,
                'password' => 'wrong-password',
            ])->assertStatus(422);
        }

        $this->postJson('/api/admin/login', [
            'email' => $email,
            'password' => 'wrong-password',
        ])->assertStatus(429)
            ->assertJsonStructure(['message', 'retry_after']);

        RateLimiter::clear($rateLimitKey);
    }

    public function test_admin_login_keeps_only_one_active_token_per_admin(): void
    {
        $email = 'security-single-session@example.com';
        $password = 'StrongPassword123!';

        $user = User::query()->create([
            'name' => 'Security Admin',
            'email' => $email,
            'telefono' => '3200000000',
            'password' => Hash::make($password),
            'is_admin' => true,
            'email_verified_at' => now(),
        ]);

        $this->postJson('/api/admin/login', [
            'email' => $email,
            'password' => $password,
        ])->assertOk();

        $this->postJson('/api/admin/login', [
            'email' => $email,
            'password' => $password,
        ])->assertOk();

        $this->assertSame(1, AdminToken::query()->where('user_id', $user->id)->count());

        $user->delete();
    }
}
