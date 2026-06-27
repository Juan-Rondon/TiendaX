import { useEffect, useMemo, useRef, useState } from 'react';
import ProductoCard from '../components/ProductoCard';
import ProductoDetalleModal from '../components/ProductoDetalleModal';
import type { Producto } from '../types/Producto';

type Props = {
  productos: Producto[];
  cargando: boolean;
  error: string | null;
  categoriaActiva: string;
  busqueda: string;
  orden: 'relevancia' | 'precio-asc' | 'precio-desc';
  filtrosActivos: string[];
  totalResultados: number;
  clienteLogueado: boolean;
  onBusquedaChange: (valor: string) => void;
  onOrdenChange: (valor: 'relevancia' | 'precio-asc' | 'precio-desc') => void;
  onLimpiarFiltros: () => void;
  onProductoUpdate: (producto: Producto) => void;
  onRequireLogin: () => void;
};

function Home({
  productos,
  cargando,
  error,
  categoriaActiva,
  busqueda,
  orden,
  filtrosActivos,
  totalResultados,
  clienteLogueado,
  onBusquedaChange,
  onOrdenChange,
  onLimpiarFiltros,
  onProductoUpdate,
  onRequireLogin,
}: Props) {
  const gridRef = useRef<HTMLDivElement | null>(null);
  const [productoSeleccionado, setProductoSeleccionado] = useState<Producto | null>(null);
  const [paginaActual, setPaginaActual] = useState(1);
  const [productosPorPagina, setProductosPorPagina] = useState(12);
  const totalPaginas = Math.max(1, Math.ceil(productos.length / productosPorPagina));
  const productosPagina = useMemo(() => {
    const inicio = (paginaActual - 1) * productosPorPagina;
    return productos.slice(inicio, inicio + productosPorPagina);
  }, [paginaActual, productos, productosPorPagina]);

  useEffect(() => {
    if (!gridRef.current) return;

    const actualizarCantidad = () => {
      if (!gridRef.current) return;

      const columnas = window
        .getComputedStyle(gridRef.current)
        .gridTemplateColumns
        .split(' ')
        .filter(Boolean).length;

      setProductosPorPagina(Math.max(columnas, 1) * 3);
    };

    const observer = new ResizeObserver(actualizarCantidad);
    observer.observe(gridRef.current);
    actualizarCantidad();

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    setPaginaActual(1);
  }, [busqueda, categoriaActiva, orden, productosPorPagina, totalResultados]);

  useEffect(() => {
    if (paginaActual > totalPaginas) setPaginaActual(totalPaginas);
  }, [paginaActual, totalPaginas]);

  return (
    <section className="home">
      <div className="section-header">
        <h2>{categoriaActiva === 'Todas' ? 'Productos' : `Productos en ${categoriaActiva}`}</h2>
        <p>Selecciona lo que quieras agregar al carrito.</p>
        <div className="trust-badges" aria-label="Beneficios de compra">
          <span>🚚 Envío gratis en Bogotá</span>
          <span>🛡 Garantía de satisfacción</span>
          <span>📦 Pedido por WhatsApp</span>
        </div>
        <div className="catalog-toolbar">
          <label className="catalog-search">
            <span className="catalog-search-label">Buscar</span>
            <input
              className="catalog-search-input"
              type="search"
              value={busqueda}
              onChange={(event) => onBusquedaChange(event.target.value)}
              placeholder="Busca productos, categorías o subcategorías"
            />
          </label>

          <label className="catalog-order">
            <span className="catalog-search-label">Ordenar</span>
            <select
              className="catalog-order-select"
              value={orden}
              onChange={(event) => onOrdenChange(event.target.value as Props['orden'])}
            >
              <option value="relevancia">Relevancia</option>
              <option value="precio-asc">Menor precio</option>
              <option value="precio-desc">Mayor precio</option>
            </select>
          </label>
        </div>

        <div className="catalog-meta">
          <span>
            {totalResultados} resultados · Página {paginaActual} de {totalPaginas}
          </span>
          {filtrosActivos.length > 0 ? (
            <button type="button" className="catalog-reset-button" onClick={onLimpiarFiltros}>
              Limpiar filtros
            </button>
          ) : null}
        </div>
      </div>

      {filtrosActivos.length > 0 ? (
        <div className="catalog-filters">
          {filtrosActivos.map((filtro) => (
            <span key={filtro} className="catalog-filter-pill">
              {filtro}
            </span>
          ))}
        </div>
      ) : null}

      {cargando ? (
        <p>Cargando productos...</p>
      ) : error ? (
        <p>{error}</p>
      ) : productos.length === 0 ? (
        <p>No hay productos disponibles.</p>
      ) : (
        <>
          <div className="productos-grid" ref={gridRef}>
            {productosPagina.map((producto) => (
              <ProductoCard key={producto.id} producto={producto} onOpen={setProductoSeleccionado} />
            ))}
          </div>

          {totalPaginas > 1 ? (
            <nav className="catalog-pagination" aria-label="Paginación de productos">
              <button type="button" onClick={() => setPaginaActual((actual) => Math.max(1, actual - 1))} disabled={paginaActual === 1}>
                Anterior
              </button>
              {Array.from({ length: totalPaginas }, (_, index) => index + 1).map((pagina) => (
                <button
                  type="button"
                  key={pagina}
                  className={pagina === paginaActual ? 'is-active' : ''}
                  onClick={() => setPaginaActual(pagina)}
                  aria-current={pagina === paginaActual ? 'page' : undefined}
                >
                  {pagina}
                </button>
              ))}
              <button type="button" onClick={() => setPaginaActual((actual) => Math.min(totalPaginas, actual + 1))} disabled={paginaActual === totalPaginas}>
                Siguiente
              </button>
            </nav>
          ) : null}
        </>
      )}

      {productoSeleccionado ? (
        <ProductoDetalleModal
          producto={productoSeleccionado}
          clienteLogueado={clienteLogueado}
          onClose={() => setProductoSeleccionado(null)}
          onProductoUpdate={(producto) => {
            setProductoSeleccionado(producto);
            onProductoUpdate(producto);
          }}
          onRequireLogin={onRequireLogin}
        />
      ) : null}
    </section>
  );
}

export default Home;
