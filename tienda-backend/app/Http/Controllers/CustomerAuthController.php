<?php

namespace App\Http\Controllers;

use App\Models\CustomerToken;
use App\Models\EmailVerificationPin;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;

class CustomerAuthController extends Controller
{
    public function register(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'telefono' => ['required', 'regex:/^(57)?3\d{9}$/'],
            'password' => ['required', 'string', 'min:6'],
        ]);

        $user = User::query()->create([
            'name' => $data['name'],
            'email' => $data['email'],
            'telefono' => $this->normalizarTelefono($data['telefono']),
            'password' => $data['password'],
            'is_admin' => false,
        ]);

        $this->enviarPin($user);

        return response()->json([
            'message' => 'Te enviamos un PIN de verificación al correo.',
            'email' => $user->email,
            'requires_verification' => true,
        ], 201);
    }

    public function login(Request $request)
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $user = User::query()->where('email', $data['email'])->first();

        if (!$user || $user->is_admin || !Hash::check($data['password'], $user->password)) {
            return response()->json(['message' => 'Credenciales inválidas'], 422);
        }

        if (!$user->email_verified_at) {
            $this->enviarPin($user);

            return response()->json([
                'message' => 'Debes verificar tu correo. Te enviamos un nuevo PIN.',
                'email' => $user->email,
                'requires_verification' => true,
            ], 409);
        }

        return response()->json($this->crearSesion($user));
    }

    public function verifyPin(Request $request)
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'pin' => ['required', 'digits:6'],
        ]);

        $user = User::query()
            ->where('email', $data['email'])
            ->where('is_admin', false)
            ->first();

        if (!$user) {
            return response()->json(['message' => 'No encontramos esta cuenta.'], 404);
        }

        if ($user->email_verified_at) {
            return response()->json($this->crearSesion($user));
        }

        $pin = EmailVerificationPin::query()
            ->where('user_id', $user->id)
            ->latest()
            ->first();

        if (!$pin || $pin->expires_at->isPast()) {
            return response()->json(['message' => 'El PIN expiró. Solicita uno nuevo.'], 422);
        }

        if ($pin->attempts >= 5) {
            return response()->json(['message' => 'Demasiados intentos. Solicita un nuevo PIN.'], 429);
        }

        if (!Hash::check($data['pin'], $pin->pin_hash)) {
            $pin->increment('attempts');
            return response()->json(['message' => 'PIN inválido.'], 422);
        }

        $user->forceFill(['email_verified_at' => now()])->save();
        EmailVerificationPin::query()->where('user_id', $user->id)->delete();

        return response()->json($this->crearSesion($user));
    }

    public function resendPin(Request $request)
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
        ]);

        $user = User::query()
            ->where('email', $data['email'])
            ->where('is_admin', false)
            ->first();

        if (!$user) {
            return response()->json(['message' => 'No encontramos esta cuenta.'], 404);
        }

        if ($user->email_verified_at) {
            return response()->json(['message' => 'Este correo ya está verificado.']);
        }

        $this->enviarPin($user);

        return response()->json(['message' => 'Te enviamos un nuevo PIN.']);
    }

    public function me(Request $request)
    {
        $user = $request->user();

        return response()->json([
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'telefono' => $user->telefono,
        ]);
    }

    public function logout(Request $request)
    {
        $request->attributes->get('customer_token')?->delete();

        return response()->json(['message' => 'Sesión cerrada']);
    }

    private function crearSesion(User $user): array
    {
        $plainToken = Str::random(64);

        CustomerToken::query()->create([
            'user_id' => $user->id,
            'token_hash' => hash('sha256', $plainToken),
            'expires_at' => now()->addDays(30),
        ]);

        return [
            'token' => $plainToken,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'telefono' => $user->telefono,
            ],
        ];
    }

    private function normalizarTelefono(string $telefono): string
    {
        $digitos = preg_replace('/\D/', '', $telefono) ?? '';

        if (strlen($digitos) === 12 && str_starts_with($digitos, '57')) {
            return substr($digitos, 2);
        }

        return $digitos;
    }

    private function enviarPin(User $user): void
    {
        $pin = (string) random_int(100000, 999999);

        EmailVerificationPin::query()->where('user_id', $user->id)->delete();
        EmailVerificationPin::query()->create([
            'user_id' => $user->id,
            'email' => $user->email,
            'pin_hash' => Hash::make($pin),
            'expires_at' => now()->addMinutes(10),
        ]);

        $nombre = e($user->name);
        $email = e($user->email);
        $logoPath = base_path('../tienda-frontend/src/assets/logo.svg');
        $logoSrc = file_exists($logoPath)
            ? 'data:image/svg+xml;base64,' . base64_encode(file_get_contents($logoPath))
            : '';
        $pinHtml = collect(str_split($pin))
            ->map(fn ($digito) => '<span style="display:inline-block;width:42px;height:48px;line-height:48px;margin:0 4px;border-radius:12px;background:#eff6ff;color:#1d4ed8;font-size:26px;font-weight:900;text-align:center;letter-spacing:0;">' . e($digito) . '</span>')
            ->implode('');

        $html = <<<HTML
<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Verifica tu cuenta TiendaX</title>
</head>
<body style="margin:0;padding:0;background:#eaf2ff;font-family:Arial,Helvetica,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:linear-gradient(135deg,#eaf2ff 0%,#f8fbff 42%,#fff4df 100%);padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border-radius:24px;overflow:hidden;box-shadow:0 20px 50px rgba(15,23,42,0.12);">
          <tr>
            <td style="position:relative;padding:30px 28px;background:radial-gradient(circle at 18% 18%,rgba(255,255,255,0.34) 0,rgba(255,255,255,0) 28%),radial-gradient(circle at 88% 12%,rgba(251,191,36,0.34) 0,rgba(251,191,36,0) 24%),linear-gradient(135deg,#1d4ed8 0%,#4f46e5 48%,#7c3aed 100%);color:#ffffff;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="vertical-align:middle;">
                    <table role="presentation" cellspacing="0" cellpadding="0">
                      <tr>
                        <td style="width:62px;height:62px;border-radius:20px;background:rgba(255,255,255,0.18);border:1px solid rgba(255,255,255,0.28);text-align:center;vertical-align:middle;">
                          <img src="{$logoSrc}" width="50" height="50" alt="Logo TiendaX" style="display:block;margin:0 auto;border:0;outline:none;text-decoration:none;">
                        </td>
                        <td style="padding-left:14px;vertical-align:middle;">
                          <div style="font-size:22px;font-weight:900;letter-spacing:0.03em;line-height:1;">TiendaX</div>
                          <div style="margin-top:5px;color:#dbeafe;font-size:12px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;">Verificación segura</div>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
              <h1 style="margin:24px 0 0;font-size:28px;line-height:1.15;">Activa tu cuenta</h1>
              <p style="margin:8px 0 0;color:#e0ecff;font-size:15px;line-height:1.5;">Confirma tu correo y continúa comprando con una experiencia personalizada.</p>
            </td>
          </tr>
          <tr>
            <td style="padding:30px 28px;">
              <p style="margin:0 0 14px;font-size:16px;line-height:1.55;">Hola <strong>{$nombre}</strong>,</p>
              <p style="margin:0 0 22px;color:#475569;font-size:15px;line-height:1.6;">Usa este código de seguridad para confirmar el correo <strong>{$email}</strong>.</p>
              <div style="margin:24px 0;text-align:center;white-space:nowrap;">{$pinHtml}</div>
              <p style="margin:22px 0 0;color:#475569;font-size:14px;line-height:1.6;">Este código vence en <strong>10 minutos</strong>. Si no solicitaste este registro, puedes ignorar este mensaje con tranquilidad.</p>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 28px;background:#f8fafc;color:#64748b;font-size:12px;line-height:1.5;text-align:center;">
              TiendaX · Marketplace con entregas en Bogotá<br>
              Este es un mensaje automático, por favor no respondas a este correo.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
HTML;

        Mail::html(
            $html,
            fn ($message) => $message
                ->to($user->email)
                ->subject('Verifica tu cuenta TiendaX')
        );
    }
}
