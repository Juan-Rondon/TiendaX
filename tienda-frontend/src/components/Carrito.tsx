import { useCarrito } from '../context/CarritoContext';
import Checkout from './Checkout';
import { formatCOP } from '../utils/formatCurrency';
import type { CustomerUser } from '../services/api';

type Props = {
  onVolver: () => void;
  cliente: CustomerUser | null;
};

function Carrito({ onVolver, cliente }: Props) {
  const {
    carrito,
    total,
    totalItems,
    aumentarCantidad,
    disminuirCantidad,
    eliminarDelCarrito,
    vaciarCarrito,
  } = useCarrito();

  return (
    <section className="carrito carrito-view">
      <div className="section-header">
        <button type="button" className="volver-button" onClick={onVolver}>
          <span aria-hidden="true">←</span>
          <span>Volver a productos</span>
        </button>
        <h2>Carrito</h2>
        <p>{totalItems} productos</p>
      </div>

      {carrito.length === 0 ? (
        <p>El carrito está vacío.</p>
      ) : (
        <>
          <div className="carrito-items">
            {carrito.map((item) => (
              <article key={item.producto.id} className="carrito-item">
                <img
                  className="carrito-thumb"
                  src={item.producto.imagenes?.[0] ?? item.producto.imagen ?? 'https://images.unsplash.com/photo-1512436991641-6745cdb1723f?auto=format&fit=crop&w=900&q=80'}
                  alt={item.producto.nombre}
                />

                <div className="carrito-item-body">
                  <div className="carrito-item-head">
                    <div>
                      <h3>{item.producto.nombre}</h3>
                      <p>{formatCOP(item.producto.precio)}</p>
                    </div>
                  </div>

                  <p className="carrito-subtotal">Subtotal: {formatCOP(item.producto.precio * item.cantidad)}</p>
                </div>

                <div className="carrito-acciones">
                  <div className="carrito-stepper" aria-label={`Cantidad de ${item.producto.nombre}`}>
                    <button
                      type="button"
                      className="carrito-stepper-button"
                      onClick={() => disminuirCantidad(item.producto.id)}
                      aria-label={`Disminuir cantidad de ${item.producto.nombre}`}
                    >
                      −
                    </button>
                    <span className="carrito-stepper-value">{item.cantidad}</span>
                    <button
                      type="button"
                      className="carrito-stepper-button carrito-stepper-button--plus"
                      onClick={() => aumentarCantidad(item.producto.id)}
                      aria-label={`Aumentar cantidad de ${item.producto.nombre}`}
                    >
                      +
                    </button>
                  </div>
                  <button
                    type="button"
                    className="carrito-action-button carrito-action-button--danger"
                    onClick={() => eliminarDelCarrito(item.producto.id)}
                    aria-label={`Eliminar ${item.producto.nombre} del carrito`}
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="currentColor"
                        d="M9.25 3.5A2.25 2.25 0 0 0 7 5.75V6H4.75a1.25 1.25 0 1 0 0 2.5h14.5a1.25 1.25 0 1 0 0-2.5H17v-.25a2.25 2.25 0 0 0-2.25-2.25h-5.5Zm.25 2.25c0-.14.11-.25.25-.25h4.5c.14 0 .25.11.25.25V6h-5v-.25ZM6.1 10.05a1 1 0 0 1 1-1.05h9.8a1 1 0 0 1 1 1.05l-.48 8.15A3.5 3.5 0 0 1 13.93 21h-3.86a3.5 3.5 0 0 1-3.49-2.8l-.48-8.15Zm4.15 1.7a1 1 0 0 0-1 1v4.5a1 1 0 1 0 2 0v-4.5a1 1 0 0 0-1-1Zm3.5 0a1 1 0 0 0-1 1v4.5a1 1 0 1 0 2 0v-4.5a1 1 0 0 0-1-1Z"
                      />
                    </svg>
                  </button>
                </div>
              </article>
            ))}
          </div>

          <div className="carrito-footer">
            <strong>Total: {formatCOP(total)}</strong>
            <button type="button" className="carrito-clear-button" onClick={vaciarCarrito}>
              Vaciar carrito
            </button>
          </div>

          <Checkout cliente={cliente} />
        </>
      )}
    </section>
  );
}

export default Carrito;
