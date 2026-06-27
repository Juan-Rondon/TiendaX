import { useEffect, useState } from 'react';
import type { Producto } from '../types/Producto';
import { useCarrito } from '../context/CarritoContext';
import { formatCOP } from '../utils/formatCurrency';
import { calificarProducto } from '../services/api';
import RatingStars from './RatingStars';

const imagenFallback = 'https://images.unsplash.com/photo-1512436991641-6745cdb1723f?auto=format&fit=crop&w=900&q=80';

type Props = {
  producto: Producto;
  clienteLogueado: boolean;
  onClose: () => void;
  onProductoUpdate: (producto: Producto) => void;
  onRequireLogin: () => void;
};

function ProductoDetalleModal({ producto, clienteLogueado, onClose, onProductoUpdate, onRequireLogin }: Props) {
  const { agregarAlCarrito } = useCarrito();
  const imagenes = producto.imagenes?.length ? producto.imagenes : producto.imagen ? [producto.imagen] : [imagenFallback];
  const [imagenActiva, setImagenActiva] = useState(0);
  const ratingStorageKey = `tiendax_rating_${producto.id}`;
  const [ratingSeleccionado, setRatingSeleccionado] = useState(() => Number(localStorage.getItem(ratingStorageKey) ?? 0));
  const [ratingError, setRatingError] = useState<string | null>(null);
  const [ratingEnviando, setRatingEnviando] = useState(false);

  useEffect(() => {
    setImagenActiva(0);
    setRatingSeleccionado(Number(localStorage.getItem(`tiendax_rating_${producto.id}`) ?? 0));
    setRatingError(null);
  }, [producto.id]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (event.key === 'ArrowLeft') mostrarAnterior();
      if (event.key === 'ArrowRight') mostrarSiguiente();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  const mostrarAnterior = () => {
    setImagenActiva((actual) => (actual === 0 ? imagenes.length - 1 : actual - 1));
  };

  const mostrarSiguiente = () => {
    setImagenActiva((actual) => (actual === imagenes.length - 1 ? 0 : actual + 1));
  };

  const enviarCalificacion = async (rating: number) => {
    if (ratingSeleccionado || ratingEnviando) return;

    if (!clienteLogueado) {
      setRatingError('Inicia sesión para calificar este producto.');
      onRequireLogin();
      return;
    }

    setRatingEnviando(true);
    setRatingError(null);

    try {
      const productoActualizado = await calificarProducto(producto.id, rating);
      localStorage.setItem(ratingStorageKey, String(rating));
      setRatingSeleccionado(rating);
      onProductoUpdate(productoActualizado);
    } catch (error) {
      setRatingError(error instanceof Error ? error.message : 'No se pudo registrar la calificación');
    } finally {
      setRatingEnviando(false);
    }
  };

  return (
    <div className="producto-modal-backdrop" role="presentation" onMouseDown={onClose}>
      <article className="producto-modal" role="dialog" aria-modal="true" aria-labelledby="producto-modal-title" onMouseDown={(event) => event.stopPropagation()}>
        <button type="button" className="producto-modal-close" onClick={onClose} aria-label="Cerrar detalle del producto">
          ×
        </button>

        <div className="producto-modal-gallery">
          <div className="producto-modal-image">
            <img src={imagenes[imagenActiva]} alt={`${producto.nombre} imagen ${imagenActiva + 1}`} />
            {imagenes.length > 1 ? (
              <>
                <button type="button" className="producto-modal-arrow producto-modal-arrow--prev" onClick={mostrarAnterior} aria-label="Imagen anterior">
                  ‹
                </button>
                <button type="button" className="producto-modal-arrow producto-modal-arrow--next" onClick={mostrarSiguiente} aria-label="Imagen siguiente">
                  ›
                </button>
              </>
            ) : null}
          </div>

          {imagenes.length > 1 ? (
            <div className="producto-modal-thumbs">
              {imagenes.map((imagen, index) => (
                <button
                  type="button"
                  key={imagen}
                  className={index === imagenActiva ? 'is-active' : ''}
                  onClick={() => setImagenActiva(index)}
                  aria-label={`Ver imagen ${index + 1}`}
                >
                  <img src={imagen} alt="" />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <div className="producto-modal-info">
          <div className="producto-modal-tags">
            {producto.categoria ? <span>{producto.categoria}</span> : null}
            {producto.subcategoria ? <span>{producto.subcategoria}</span> : null}
          </div>
          <h2 id="producto-modal-title">{producto.nombre}</h2>
          <RatingStars rating={producto.rating_average} count={producto.rating_count} />
          <p className="producto-modal-description">{producto.descripcion}</p>
          <p className="producto-modal-price">{formatCOP(producto.precio)}</p>
          <p className="producto-modal-stock">Stock disponible: {producto.stock}</p>

          <div className="producto-modal-benefits">
            <span>💰 Paga al confirmar</span>
            <span>🚚 Envío gratis en Bogotá</span>
            <span>🔒 Garantía de satisfacción</span>
          </div>

          <div className="producto-modal-rating-box">
            <strong>{ratingSeleccionado ? 'Gracias por calificar este producto' : 'Califica este producto'}</strong>
            <RatingStars
              rating={producto.rating_average}
              selected={ratingSeleccionado}
              interactive={!ratingSeleccionado && !ratingEnviando}
              onSelect={enviarCalificacion}
            />
            {ratingError ? <span>{ratingError}</span> : null}
          </div>

          <button type="button" className="producto-modal-cart" onClick={() => agregarAlCarrito(producto)} disabled={producto.stock <= 0}>
            Agregar al carrito
          </button>
        </div>
      </article>
    </div>
  );
}

export default ProductoDetalleModal;
