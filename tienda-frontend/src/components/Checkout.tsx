import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { useCarrito } from '../context/CarritoContext';
import { formatCOP } from '../utils/formatCurrency';
import type { CustomerUser } from '../services/api';

type Props = {
  cliente: CustomerUser | null;
};

function Checkout({ cliente }: Props) {
  const { carrito } = useCarrito();
  const numeroWhatsapp = '573203341159';
  const ciudadCobertura = 'Bogotá';
  const [formulario, setFormulario] = useState({
    nombre: '',
    email: '',
    telefono: '',
    direccion: '',
  });
  const [confirmacion, setConfirmacion] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!cliente) return;

    setFormulario((actual) => ({
      ...actual,
      nombre: actual.nombre || cliente.name,
      email: actual.email || cliente.email,
      telefono: actual.telefono || cliente.telefono,
    }));
  }, [cliente]);

  const normalizarTelefono = (telefono: string) => telefono.replace(/\D/g, '');

  const formatearTelefono = (telefono: string) => {
    const soloDigitos = normalizarTelefono(telefono);

    if (soloDigitos.length === 10) {
      return `+57 ${soloDigitos.slice(0, 3)} ${soloDigitos.slice(3, 6)} ${soloDigitos.slice(6)}`;
    }

    if (soloDigitos.length === 12 && soloDigitos.startsWith('57')) {
      const numeroNacional = soloDigitos.slice(2);
      return `+57 ${numeroNacional.slice(0, 3)} ${numeroNacional.slice(3, 6)} ${numeroNacional.slice(6)}`;
    }

    return telefono;
  };

  const construirMensaje = () => {
    const lineasProductos = carrito.map((item) => {
      const subtotal = item.producto.precio * item.cantidad;
      return `- ${item.cantidad} x ${item.producto.nombre} = ${formatCOP(subtotal)}`;
    });

    return [
      'Hola, quiero confirmar este pedido:',
      '',
      '*Datos del cliente*',
      `Nombre: ${formulario.nombre}`,
      `Email: ${formulario.email}`,
      `Teléfono: ${formatearTelefono(formulario.telefono)}`,
      `Ciudad: ${ciudadCobertura}`,
      `Dirección: ${formulario.direccion}`,
      '',
      '*Productos seleccionados*',
      ...lineasProductos,
      '',
      `*Total a pagar:* ${formatCOP(
        carrito.reduce((acumulado, item) => acumulado + item.producto.precio * item.cantidad, 0)
      )}`,
      '',
      'Quedo atento para confirmar disponibilidad y envío.',
    ].join('\n');
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target;
    setFormulario((actual) => ({ ...actual, [name]: value }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setConfirmacion(null);

    if (carrito.length === 0) {
      setError('Agrega productos antes de finalizar la compra.');
      return;
    }

    const telefonoNormalizado = normalizarTelefono(formulario.telefono);

    if (!(telefonoNormalizado.length === 10 || (telefonoNormalizado.length === 12 && telefonoNormalizado.startsWith('57')))) {
      setError('Ingresa un teléfono colombiano válido.');
      return;
    }

    const mensaje = construirMensaje();
    const urlWhatsapp = `https://wa.me/${numeroWhatsapp}?text=${encodeURIComponent(mensaje)}`;

    window.open(urlWhatsapp, '_blank', 'noopener,noreferrer');
    setConfirmacion('Te llevamos a WhatsApp con el resumen del pedido.');
  };

  return (
    <section className="checkout">
      <div className="section-header">
        <h2>Checkout</h2>
        <p>Por el momento solo hacemos entregas dentro de Bogotá.</p>
      </div>

      <div className="checkout-coverage" role="note">
        <strong>Cobertura actual: {ciudadCobertura}</strong>
        <span>{cliente ? 'Completamos tus datos de cuenta. Confirma la dirección de entrega.' : 'Confirma que la dirección de entrega esté dentro de la ciudad.'}</span>
      </div>

      <form className="checkout-form" onSubmit={handleSubmit}>
        <label>
          Nombre
          <input name="nombre" value={formulario.nombre} onChange={handleChange} required />
        </label>

        <label>
          Email
          <input type="email" name="email" value={formulario.email} onChange={handleChange} required />
        </label>

        <label>
          Teléfono
          <input
            type="tel"
            name="telefono"
            value={formulario.telefono}
            onChange={handleChange}
            inputMode="numeric"
            minLength={10}
            maxLength={12}
            required
          />
        </label>

        <label>
          Dirección en Bogotá
          <input
            name="direccion"
            value={formulario.direccion}
            onChange={handleChange}
            placeholder="Ej: Calle 80 # 15-20, barrio Los Andes"
            required
          />
        </label>

        <button type="submit" className="checkout-button" disabled={carrito.length === 0}>
          <span>Confirmar pedido por WhatsApp</span>
        </button>
      </form>

      {error ? <p className="checkout-error">{error}</p> : null}
      {confirmacion ? <p className="checkout-message">{confirmacion}</p> : null}
    </section>
  );
}

export default Checkout;
