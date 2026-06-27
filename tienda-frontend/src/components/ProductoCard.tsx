import type { Producto } from '../types/Producto';
import { useCarrito } from '../context/CarritoContext';
import { formatCOP } from '../utils/formatCurrency';
import RatingStars from './RatingStars';

type Props = {
  producto: Producto;
  onOpen: (producto: Producto) => void;
};

function ProductoCard({ producto, onOpen }: Props) {
  const { agregarAlCarrito } = useCarrito();
  const imagen = producto.imagenes?.[0] ?? producto.imagen ?? 'https://images.unsplash.com/photo-1512436991641-6745cdb1723f?auto=format&fit=crop&w=900&q=80';

  return (
    <article
      className="producto-card producto-card--clickable"
      role="button"
      tabIndex={0}
      onClick={() => onOpen(producto)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onOpen(producto);
        }
      }}
      aria-label={`Ver detalle de ${producto.nombre}`}
    >
      <div className="producto-media">
        <img src={imagen} alt={producto.nombre} />
      </div>

      <h3>{producto.nombre}</h3>
      <RatingStars rating={producto.rating_average} count={producto.rating_count} />
      <p className="producto-precio">{formatCOP(producto.precio)}</p>
      <p className="producto-stock">Stock: {producto.stock}</p>
      <button
        type="button"
        className="producto-button"
        onClick={(event) => {
          event.stopPropagation();
          agregarAlCarrito(producto);
        }}
      >
        Agregar al carrito
      </button>
    </article>
  );
}

export default ProductoCard;
