import type { ReactNode } from 'react';

type FiltroItem = {
  nombre: string;
  total: number;
};

type Props = {
  categorias: FiltroItem[];
  categoriaActiva: string;
  precioMinimo: string;
  precioMaximo: string;
  onInicio: () => void;
  onCategoriaChange: (categoria: string) => void;
  onPrecioMinimoChange: (valor: string) => void;
  onPrecioMaximoChange: (valor: string) => void;
};

function Icon({ children }: { children: ReactNode }) {
  return <span className="sidebar-icon">{children}</span>;
}

function Sidebar({
  categorias,
  categoriaActiva,
  precioMinimo,
  precioMaximo,
  onInicio,
  onCategoriaChange,
  onPrecioMinimoChange,
  onPrecioMaximoChange,
}: Props) {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <h3>Explora</h3>
      </div>

      <nav className="sidebar-nav" aria-label="Navegación principal">
        <button
          type="button"
          className={`sidebar-nav-item ${categoriaActiva === 'Todas' ? 'is-active' : ''}`}
          onClick={onInicio}
        >
          <Icon>
            <svg viewBox="0 0 24 24" fill="none">
              <path d="M4 11.5 12 5l8 6.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M6.5 10.5V20h11V10.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Icon>
          <span>Inicio</span>
        </button>
      </nav>

      <div className="sidebar-divider" />

      <section className="sidebar-section">
        <div className="sidebar-section-head">
          <h4>Categorías</h4>
        </div>

        <label className="sidebar-field">
          <span>Selecciona una categoría</span>
          <select
            className="sidebar-select sidebar-category-select"
            value={categoriaActiva}
            onChange={(event) => onCategoriaChange(event.target.value)}
          >
            <option value="Todas">Todas</option>
            {categorias.map((categoria) => (
              <option key={categoria.nombre} value={categoria.nombre}>
                {categoria.nombre} ({categoria.total})
              </option>
            ))}
          </select>
        </label>
      </section>

      <section className="sidebar-section">
        <div className="sidebar-section-head">
          <h4>Precio</h4>
        </div>

        <label className="sidebar-field">
          <span>Precio mínimo</span>
          <input
            className="sidebar-input"
            type="number"
            min="0"
            value={precioMinimo}
            onChange={(event) => onPrecioMinimoChange(event.target.value)}
          />
        </label>

        <label className="sidebar-field">
          <span>Precio máximo</span>
          <input
            className="sidebar-input"
            type="number"
            min="0"
            value={precioMaximo}
            onChange={(event) => onPrecioMaximoChange(event.target.value)}
          />
        </label>
      </section>
    </aside>
  );
}

export default Sidebar;
