import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type KeyboardEvent } from 'react';
import {
  ApiError,
  loginCliente,
  logoutCliente,
  reenviarPinCliente,
  registrarCliente,
  verificarPinCliente,
  type CustomerUser,
} from '../services/api';

const PENDING_VERIFICATION_KEY = 'tiendax_pending_verification_email';

type Props = {
  token: string;
  user: CustomerUser | null;
  onLogin: (token: string, user: CustomerUser) => void;
  onLogout: () => void;
  onClose: () => void;
};

function CuentaModal({ token, user, onLogin, onLogout, onClose }: Props) {
  const [modo, setModo] = useState<'login' | 'registro'>('login');
  const [formulario, setFormulario] = useState({ name: '', email: '', telefono: '', password: '', pin: '' });
  const [emailPendiente, setEmailPendiente] = useState(() => localStorage.getItem(PENDING_VERIFICATION_KEY) ?? '');
  const [error, setError] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);
  const [estadoPin, setEstadoPin] = useState<'idle' | 'verificando' | 'exitoso' | 'error'>('idle');
  const pinRefs = useRef<Array<HTMLInputElement | null>>([]);
  const cierreExitosoRef = useRef<number | null>(null);

  const pinDigits = formulario.pin.padEnd(6, ' ').slice(0, 6).split('');

  const actualizarPin = (valor: string, index: number) => {
    const digitos = valor.replace(/\D/g, '').slice(0, 6);
    const pinActual = formulario.pin.padEnd(6, ' ').slice(0, 6).split('');

    if (estadoPin !== 'verificando') {
      setEstadoPin('idle');
      setError(null);
      setMensaje(null);
    }

    digitos.split('').forEach((digito, offset) => {
      if (index + offset < 6) pinActual[index + offset] = digito;
    });

    const pin = pinActual.join('').replace(/\s/g, '').slice(0, 6);
    setFormulario((actual) => ({ ...actual, pin }));

    const siguienteIndex = Math.min(index + digitos.length, 5);
    if (digitos.length) pinRefs.current[siguienteIndex]?.focus();
  };

  const cambiarPin = (event: ChangeEvent<HTMLInputElement>, index: number) => {
    actualizarPin(event.target.value, index);
  };

  const manejarTeclaPin = (event: KeyboardEvent<HTMLInputElement>, index: number) => {
    if (event.key !== 'Backspace') return;

    if (pinDigits[index].trim()) {
      const pinActual = formulario.pin.padEnd(6, ' ').slice(0, 6).split('');
      pinActual[index] = ' ';
      setEstadoPin('idle');
      setError(null);
      setMensaje(null);
      setFormulario((actual) => ({ ...actual, pin: pinActual.join('').replace(/\s/g, '').slice(0, 6) }));
      return;
    }

    pinRefs.current[Math.max(index - 1, 0)]?.focus();
  };

  const enviar = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setCargando(true);
    setError(null);

    try {
      const data = modo === 'login'
        ? await loginCliente(formulario.email, formulario.password)
        : await registrarCliente(formulario.name, formulario.email, formulario.telefono, formulario.password);

      if ('requires_verification' in data) {
        localStorage.setItem(PENDING_VERIFICATION_KEY, data.email);
        setEmailPendiente(data.email);
        setMensaje(data.message);
        return;
      }

      onLogin(data.token, data.user);
      onClose();
    } catch (error) {
      if (error instanceof ApiError && error.payload?.requires_verification) {
        const email = error.payload.email ?? formulario.email;
        localStorage.setItem(PENDING_VERIFICATION_KEY, email);
        setEmailPendiente(email);
        setMensaje(error.message);
        return;
      }

      setError(error instanceof Error ? error.message : 'No se pudo completar la acción');
    } finally {
      setCargando(false);
    }
  };

  const verificarPinCodigo = async (pin: string) => {
    if (cargando || estadoPin === 'verificando' || estadoPin === 'exitoso') return;

    setCargando(true);
    setEstadoPin('verificando');
    setError(null);
    setMensaje(null);

    try {
      const data = await verificarPinCliente(emailPendiente, pin);
      localStorage.removeItem(PENDING_VERIFICATION_KEY);
      setEstadoPin('exitoso');
      setMensaje('Verificación exitosa. Iniciando sesión...');

      cierreExitosoRef.current = window.setTimeout(() => {
        onLogin(data.token, data.user);
        onClose();
      }, 900);
    } catch (error) {
      setEstadoPin('error');
      setError('Código incorrecto. Revisa el PIN e intenta de nuevo.');
      pinRefs.current[0]?.focus();
    } finally {
      setCargando(false);
    }
  };

  const verificarPin = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (formulario.pin.length === 6) void verificarPinCodigo(formulario.pin);
  };

  useEffect(() => {
    if (!emailPendiente || formulario.pin.length !== 6) return;
    void verificarPinCodigo(formulario.pin);
  }, [emailPendiente, formulario.pin]);

  useEffect(() => {
    return () => {
      if (cierreExitosoRef.current) window.clearTimeout(cierreExitosoRef.current);
    };
  }, []);

  const reenviarPin = async () => {
    setCargando(true);
    setError(null);
    setMensaje(null);

    try {
      const data = await reenviarPinCliente(emailPendiente);
      setMensaje(data.message);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'No se pudo reenviar el PIN');
    } finally {
      setCargando(false);
    }
  };

  const cerrarSesion = async () => {
    if (token) await logoutCliente(token).catch(() => null);
    onLogout();
    onClose();
  };

  const cerrarModal = () => {
    if (emailPendiente && !user) return;
    onClose();
  };

  const cambiarCorreo = () => {
    localStorage.removeItem(PENDING_VERIFICATION_KEY);
    setEmailPendiente('');
    setFormulario((actual) => ({ ...actual, pin: '' }));
    setEstadoPin('idle');
    setMensaje(null);
    setError(null);
  };

  return (
    <div className="cuenta-modal-backdrop" role="presentation" onMouseDown={cerrarModal}>
      <section className="cuenta-modal" role="dialog" aria-modal="true" aria-labelledby="cuenta-modal-title" onMouseDown={(event) => event.stopPropagation()}>
        <button type="button" className="cuenta-modal-close" onClick={onClose} aria-label="Cerrar cuenta">
          ×
        </button>

        {user ? (
          <div className="cuenta-profile">
            <span>Cuenta activa</span>
            <h2 id="cuenta-modal-title">Hola, {user.name}</h2>
            <p>{user.email}</p>
            <p>Teléfono: {user.telefono}</p>
            <p>Tu cuenta te permitirá recibir novedades, ofertas y una experiencia de compra más personalizada.</p>
            <button type="button" className="cuenta-primary-button" onClick={cerrarSesion}>
              Cerrar sesión
            </button>
          </div>
        ) : emailPendiente ? (
          <>
            <div className="cuenta-modal-head">
              <span>Verificación segura</span>
              <h2 id="cuenta-modal-title">Ingresa tu PIN</h2>
              <p>Enviamos un código de 6 dígitos a {emailPendiente}. Para proteger el proceso, esta ventana no se cierra al hacer clic fuera.</p>
            </div>

            <form className="cuenta-form" onSubmit={verificarPin}>
              <div className="pin-field" role="group" aria-label="PIN de seguridad de 6 dígitos">
                <span>PIN de seguridad</span>
                <div className="pin-inputs">
                  {pinDigits.map((digito, index) => (
                    <input
                      key={index}
                      ref={(input) => { pinRefs.current[index] = input; }}
                      value={digito.trim()}
                      onChange={(event) => cambiarPin(event, index)}
                      onKeyDown={(event) => manejarTeclaPin(event, index)}
                      inputMode="numeric"
                      autoComplete={index === 0 ? 'one-time-code' : 'off'}
                      maxLength={6}
                      disabled={estadoPin === 'verificando' || estadoPin === 'exitoso'}
                      required
                      aria-label={`Dígito ${index + 1} del PIN`}
                    />
                  ))}
                </div>
              </div>
              <div className={`pin-status pin-status--${estadoPin}`} aria-live="polite">
                {estadoPin === 'verificando' ? <span className="pin-spinner" aria-hidden="true" /> : null}
                {estadoPin === 'exitoso' ? <span className="pin-status-icon" aria-hidden="true">✓</span> : null}
                {estadoPin === 'error' ? <span className="pin-status-icon" aria-hidden="true">!</span> : null}
                <span>
                  {estadoPin === 'verificando'
                    ? 'Verificando código...'
                    : estadoPin === 'exitoso'
                      ? 'Verificación exitosa'
                      : estadoPin === 'error'
                        ? 'Código incorrecto'
                        : 'La verificación inicia automáticamente al completar los 6 dígitos.'}
                </span>
              </div>
              <button type="submit" className="cuenta-primary-button" disabled={cargando || formulario.pin.length !== 6 || estadoPin === 'exitoso'}>
                {estadoPin === 'verificando' ? 'Verificando...' : 'Verificar ahora'}
              </button>
              <button type="button" className="cuenta-link-button" onClick={reenviarPin} disabled={cargando}>
                Reenviar PIN
              </button>
              <button type="button" className="cuenta-link-button" onClick={cambiarCorreo}>
                Cambiar correo
              </button>
              {mensaje ? <p className="cuenta-message">{mensaje}</p> : null}
              {error ? <p className="cuenta-error">{error}</p> : null}
            </form>
          </>
        ) : (
          <>
            <div className="cuenta-modal-head">
              <span>Clientes TiendaX</span>
              <h2 id="cuenta-modal-title">{modo === 'login' ? 'Inicia sesión' : 'Crea tu cuenta'}</h2>
              <p>Guarda tus datos y recibe novedades de productos y promociones.</p>
            </div>

            <div className="cuenta-tabs">
              <button type="button" className={modo === 'login' ? 'is-active' : ''} onClick={() => setModo('login')}>
                Iniciar sesión
              </button>
              <button type="button" className={modo === 'registro' ? 'is-active' : ''} onClick={() => setModo('registro')}>
                Registrarme
              </button>
            </div>

            <form className="cuenta-form" onSubmit={enviar}>
              {modo === 'registro' ? (
                <>
                  <label>
                    Nombre
                    <input value={formulario.name} onChange={(event) => setFormulario((actual) => ({ ...actual, name: event.target.value }))} required />
                  </label>
                  <label>
                    Teléfono colombiano
                    <input
                      type="tel"
                      value={formulario.telefono}
                      onChange={(event) => setFormulario((actual) => ({ ...actual, telefono: event.target.value.replace(/\D/g, '').slice(0, 12) }))}
                      inputMode="numeric"
                      minLength={10}
                      maxLength={12}
                      required
                    />
                  </label>
                </>
              ) : null}
              <label>
                Email
                <input type="email" value={formulario.email} onChange={(event) => setFormulario((actual) => ({ ...actual, email: event.target.value }))} required />
              </label>
              <label>
                Contraseña
                <input type="password" minLength={6} value={formulario.password} onChange={(event) => setFormulario((actual) => ({ ...actual, password: event.target.value }))} required />
              </label>
              <button type="submit" className="cuenta-primary-button" disabled={cargando}>
                {cargando ? 'Procesando...' : modo === 'login' ? 'Ingresar' : 'Crear cuenta'}
              </button>
              {mensaje ? <p className="cuenta-message">{mensaje}</p> : null}
              {error ? <p className="cuenta-error">{error}</p> : null}
            </form>
          </>
        )}
      </section>
    </div>
  );
}

export default CuentaModal;
