import { useEffect, useMemo, useState } from 'react';
import Home from './pages/Home';
import Navbar from './components/Navbar';
import Carrito from './components/Carrito';
import Sidebar from './components/Sidebar';
import Admin from './pages/Admin';
import CuentaModal from './components/CuentaModal';
import { obtenerClienteActual, obtenerProductos, type CustomerUser } from './services/api';
import type { Producto } from './types/Producto';
import logo from './assets/logo.svg';

type Orden = 'relevancia' | 'precio-asc' | 'precio-desc';

const ORDEN_CATEGORIAS = ['Hogar', 'Tecnología', 'Ropa', 'Accesorios', 'Teléfonos'];
const CATEGORIAS_BASE = ['Hogar', 'Tecnología', 'Ropa', 'Accesorios', 'Teléfonos'];
const CUSTOMER_TOKEN_KEY = 'tiendax_customer_token';

function mezclarProductosPorCategoria(productos: Producto[]) {
  const grupos = new Map<string, Producto[]>();

  productos.forEach((producto) => {
    if (!producto) return;
    const categoria = producto.categoria || 'Sin categoría';
    grupos.set(categoria, [...(grupos.get(categoria) ?? []), producto]);
  });

  const categorias = Array.from(grupos.keys()).sort((a, b) => {
    const indiceA = ORDEN_CATEGORIAS.indexOf(a);
    const indiceB = ORDEN_CATEGORIAS.indexOf(b);

    if (indiceA === -1 && indiceB === -1) return a.localeCompare(b, 'es');
    if (indiceA === -1) return 1;
    if (indiceB === -1) return -1;
    return indiceA - indiceB;
  });

  const mezclados: Producto[] = [];
  let indice = 0;

  while (mezclados.length < productos.length) {
    categorias.forEach((categoria) => {
      const producto = grupos.get(categoria)?.[indice];
      if (producto) mezclados.push(producto);
    });
    indice += 1;
  }

  return mezclados;
}

function App() {
  const [vista, setVista] = useState<'productos' | 'carrito' | 'admin'>(() =>
    window.location.pathname === '/admin' ? 'admin' : 'productos'
  );
  const [productos, setProductos] = useState<Producto[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [categoriaActiva, setCategoriaActiva] = useState('Todas');
  const [precioMinimo, setPrecioMinimo] = useState('');
  const [precioMaximo, setPrecioMaximo] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [orden, setOrden] = useState<Orden>('relevancia');
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [cuentaAbierta, setCuentaAbierta] = useState(false);
  const [clienteToken, setClienteToken] = useState(() => localStorage.getItem(CUSTOMER_TOKEN_KEY) ?? '');
  const [cliente, setCliente] = useState<CustomerUser | null>(null);

  const cargarProductos = (productoCreado?: Producto) => {
    setCargando(true);
    setError(null);

    obtenerProductos()
      .then((data) =>
        setProductos(
          productoCreado ? [productoCreado, ...data.filter((producto) => producto.id !== productoCreado.id)] : data
        )
      )
      .catch(() => {
        if (!productoCreado) setError('No se pudieron cargar los productos');
      })
      .finally(() => setCargando(false));
  };

  useEffect(() => {
    cargarProductos();
  }, []);

  useEffect(() => {
    if (!clienteToken) return;

    obtenerClienteActual(clienteToken)
      .then(setCliente)
      .catch(() => {
        localStorage.removeItem(CUSTOMER_TOKEN_KEY);
        setClienteToken('');
        setCliente(null);
      });
  }, [clienteToken]);

  const categorias = useMemo(() => {
    const conteo = new Map<string, number>();

    productos.forEach((producto) => {
      if (!producto) return;
      if (!producto.categoria) return;
      conteo.set(producto.categoria, (conteo.get(producto.categoria) ?? 0) + 1);
    });

    const categoriasCalculadas = CATEGORIAS_BASE.map((nombre) => ({
      nombre,
      total: conteo.get(nombre) ?? 0,
    }));

    const categoriasExtra = Array.from(conteo.entries())
      .filter(([nombre]) => !CATEGORIAS_BASE.includes(nombre))
      .map(([nombre, total]) => ({ nombre, total }))
      .sort((a, b) => {
        const indiceA = ORDEN_CATEGORIAS.indexOf(a.nombre);
        const indiceB = ORDEN_CATEGORIAS.indexOf(b.nombre);

        if (indiceA === -1 && indiceB === -1) return a.nombre.localeCompare(b.nombre, 'es');
        if (indiceA === -1) return 1;
        if (indiceB === -1) return -1;
        return indiceA - indiceB;
      });

    return [...categoriasCalculadas, ...categoriasExtra];
  }, [productos]);

  const productosFiltrados = useMemo(() => {
    const busquedaNormalizada = busqueda.trim().toLowerCase();
    const minimo = precioMinimo.trim() ? Number(precioMinimo) : null;
    const maximo = precioMaximo.trim() ? Number(precioMaximo) : null;
    const aplicarRangoPrecio = minimo !== null && maximo !== null;
    const precioDesde = aplicarRangoPrecio ? Math.min(minimo, maximo) : null;
    const precioHasta = aplicarRangoPrecio ? Math.max(minimo, maximo) : null;

    const filtrados = productos
      .filter(Boolean)
      .filter((producto) => (categoriaActiva === 'Todas' ? true : producto.categoria === categoriaActiva))
      .filter((producto) =>
        aplicarRangoPrecio
          ? Math.round(producto.precio) >= precioDesde! && Math.round(producto.precio) <= precioHasta!
          : true
      )
      .filter((producto) => {
        if (!busquedaNormalizada) return true;

        return [producto.nombre, producto.descripcion, producto.categoria, producto.subcategoria]
          .filter(Boolean)
          .some((valor) => valor!.toLowerCase().includes(busquedaNormalizada));
      })
      .sort((a, b) => {
        if (orden === 'precio-asc') return a.precio - b.precio;
        if (orden === 'precio-desc') return b.precio - a.precio;
        return 0;
      });

    return categoriaActiva === 'Todas' && orden === 'relevancia'
      ? mezclarProductosPorCategoria(filtrados)
      : filtrados;
  }, [busqueda, categoriaActiva, orden, precioMaximo, precioMinimo, productos]);

  const filtrosActivos = useMemo(() => {
    const filtros: string[] = [];
    if (categoriaActiva !== 'Todas') filtros.push(`Categoría: ${categoriaActiva}`);
    if (precioMinimo.trim() && precioMaximo.trim()) filtros.push(`Rango: ${precioMinimo} - ${precioMaximo}`);
    if (busqueda.trim()) filtros.push(`Buscar: ${busqueda.trim()}`);
    if (orden !== 'relevancia') {
      filtros.push(orden === 'precio-asc' ? 'Orden: menor precio' : 'Orden: mayor precio');
    }
    return filtros;
  }, [busqueda, categoriaActiva, orden, precioMaximo, precioMinimo]);

  const limpiarFiltros = () => {
    setCategoriaActiva('Todas');
    setPrecioMinimo('');
    setPrecioMaximo('');
    setBusqueda('');
    setOrden('relevancia');
    setVista('productos');
    window.history.pushState(null, '', '/');
    setMenuAbierto(false);
  };

  const seleccionarCategoria = (categoria: string) => {
    setCategoriaActiva(categoria);
    setVista('productos');
    window.history.pushState(null, '', '/');
    setMenuAbierto(false);
  };

  const mostrarInicio = () => {
    setCategoriaActiva('Todas');
    setVista('productos');
    window.history.pushState(null, '', '/');
    setMenuAbierto(false);
  };

  const mostrarCarrito = () => {
    setVista('carrito');
    window.history.pushState(null, '', '/');
    setMenuAbierto(false);
  };

  const actualizarProducto = (productoActualizado: Producto) => {
    setProductos((actuales) =>
      actuales.map((producto) => (producto.id === productoActualizado.id ? productoActualizado : producto))
    );
  };

  const sincronizarProductosAdmin = (productoCreado?: Producto) => {
    setCategoriaActiva('Todas');
    setPrecioMinimo('');
    setPrecioMaximo('');
    setBusqueda('');
    setOrden('relevancia');

    if (productoCreado) {
      setProductos((actuales) => [productoCreado, ...actuales.filter((producto) => producto.id !== productoCreado.id)]);
    }

    cargarProductos(productoCreado);
  };

  return (
    <div className="app-shell">
      <Navbar
        onCartClick={mostrarCarrito}
        onHomeClick={mostrarInicio}
        onMenuClick={() => setMenuAbierto((abierto) => !abierto)}
        onAccountClick={() => setCuentaAbierta(true)}
        accountName={cliente?.name}
      />

      {cuentaAbierta ? (
        <CuentaModal
          token={clienteToken}
          user={cliente}
          onClose={() => setCuentaAbierta(false)}
          onLogin={(token, user) => {
            localStorage.setItem(CUSTOMER_TOKEN_KEY, token);
            setClienteToken(token);
            setCliente(user);
          }}
          onLogout={() => {
            localStorage.removeItem(CUSTOMER_TOKEN_KEY);
            setClienteToken('');
            setCliente(null);
          }}
        />
      ) : null}

      <div className="shipping-banner" aria-label="Envío gratis a todo Bogotá">
        <div className="shipping-banner-track">
          {[0, 1].map((grupo) => (
            <div className="shipping-banner-group" key={grupo} aria-hidden={grupo === 1}>
              {[1, 2, 3, 4].map((item) => (
                <span className="shipping-banner-item" key={`${grupo}-${item}`}>
                  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M3 6.5h11v9H3v-9Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                    <path d="M14 9h3.4L21 12.8v2.7h-7V9Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                    <path d="M6.8 18.5a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6Z" fill="currentColor" />
                    <path d="M17.4 18.5a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6Z" fill="currentColor" />
                  </svg>
                  Envío gratis a todo Bogotá
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="app-layout">
        {menuAbierto ? <button className="sidebar-overlay" type="button" aria-label="Cerrar menú" onClick={() => setMenuAbierto(false)} /> : null}

        <div className={`sidebar-drawer ${menuAbierto ? 'is-open' : ''}`}>
          <Sidebar
            categorias={categorias}
            categoriaActiva={categoriaActiva}
            precioMinimo={precioMinimo}
            precioMaximo={precioMaximo}
            onInicio={mostrarInicio}
            onCategoriaChange={seleccionarCategoria}
            onPrecioMinimoChange={setPrecioMinimo}
            onPrecioMaximoChange={setPrecioMaximo}
          />
        </div>

        <main className="app-content">
          {vista === 'productos' ? (
            <Home
              productos={productosFiltrados}
              cargando={cargando}
              error={error}
              categoriaActiva={categoriaActiva}
              busqueda={busqueda}
              orden={orden}
              filtrosActivos={filtrosActivos}
              totalResultados={productosFiltrados.length}
              clienteLogueado={Boolean(cliente)}
              onBusquedaChange={setBusqueda}
              onOrdenChange={setOrden}
              onLimpiarFiltros={limpiarFiltros}
              onProductoUpdate={actualizarProducto}
              onRequireLogin={() => setCuentaAbierta(true)}
            />
          ) : vista === 'carrito' ? (
            <Carrito onVolver={() => setVista('productos')} cliente={cliente} />
          ) : (
            <Admin onProductosChange={sincronizarProductosAdmin} />
          )}
        </main>
      </div>

      <footer className="site-footer">
        <div className="site-footer-brand">
          <img src={logo} alt="Logo de TiendaX" />
          <div>
            <strong>TiendaX</strong>
            <span>Marketplace con entregas en Bogotá.</span>
          </div>
        </div>
        <nav className="site-footer-links" aria-label="Información legal">
          <a href="#politicas">Políticas</a>
          <a href="#terminos">Términos y condiciones</a>
          <a href="#nosotros">Sobre nosotros</a>
          <a href="mailto:contacto@tiendax.com">Contacto</a>
        </nav>
        <p>© {new Date().getFullYear()} TiendaX. Todos los derechos reservados.</p>
      </footer>
    </div>
  );
}

export default App;
