import { useEffect, useMemo, useState, type FormEvent } from 'react';
import type { Producto } from '../types/Producto';
import {
  ApiError,
  actualizarProductoAdmin,
  crearProductoAdmin,
  eliminarProductoAdmin,
  loginAdmin,
  logoutAdmin,
  obtenerAdminActual,
  obtenerProductosAdmin,
  type AdminUser,
  type ProductoPayload,
} from '../services/api';
import { formatCOP } from '../utils/formatCurrency';

const TOKEN_KEY = 'tiendax_admin_token';

const productoInicial: ProductoPayload = {
  nombre: '',
  descripcion: '',
  categoria: 'Hogar',
  subcategoria: '',
  precio: 0,
  stock: 0,
  imagenes: [],
};

const soloDigitos = (valor: string) => valor.replace(/\D/g, '');

const formatInputCOP = (valor: number | string) => {
  const digitos = soloDigitos(String(valor));
  if (!digitos) return '$ ';

  return `$ ${Number(digitos).toLocaleString('es-CO')}`;
};

const PRODUCTOS_ADMIN_POR_PAGINA = 8;

const imagenProducto = (producto: Producto) => producto.imagenes?.[0] ?? producto.imagen;

type Props = {
  onProductosChange: (productoCreado?: Producto) => void;
};

function Admin({ onProductosChange }: Props) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) ?? '');
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [formulario, setFormulario] = useState<ProductoPayload>(productoInicial);
  const [precioInput, setPrecioInput] = useState(formatInputCOP(productoInicial.precio));
  const [stockInput, setStockInput] = useState(String(productoInicial.stock));
  const [imagenesSeleccionadas, setImagenesSeleccionadas] = useState<File[]>([]);
  const [imagenesActuales, setImagenesActuales] = useState<string[]>([]);
  const [productoEditando, setProductoEditando] = useState<number | null>(null);
  const [credenciales, setCredenciales] = useState({ email: 'admin@tiendax.com', password: '' });
  const [busquedaProductos, setBusquedaProductos] = useState('');
  const [paginaProductos, setPaginaProductos] = useState(1);
  const [cargando, setCargando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [bloqueadoHasta, setBloqueadoHasta] = useState(0);
  const [ahora, setAhora] = useState(Date.now());

  const imagenesPreview = useMemo(
    () => imagenesSeleccionadas.map((imagen) => ({ archivo: imagen, url: URL.createObjectURL(imagen) })),
    [imagenesSeleccionadas]
  );

  const productosFiltrados = useMemo(() => {
    const busqueda = busquedaProductos.trim().toLowerCase();

    const productosValidos = productos.filter(Boolean);

    if (!busqueda) return productosValidos;

    return productosValidos.filter((producto) =>
      [producto.nombre, producto.categoria, producto.subcategoria, producto.descripcion]
        .filter(Boolean)
        .some((valor) => valor!.toLowerCase().includes(busqueda))
    );
  }, [busquedaProductos, productos]);

  const totalPaginasProductos = Math.max(1, Math.ceil(productosFiltrados.length / PRODUCTOS_ADMIN_POR_PAGINA));
  const productosPaginados = useMemo(() => {
    const inicio = (paginaProductos - 1) * PRODUCTOS_ADMIN_POR_PAGINA;
    return productosFiltrados.slice(inicio, inicio + PRODUCTOS_ADMIN_POR_PAGINA);
  }, [paginaProductos, productosFiltrados]);
  const segundosBloqueo = Math.max(0, Math.ceil((bloqueadoHasta - ahora) / 1000));

  const cargarProductosAdmin = async (tokenActual = token) => {
    const data = await obtenerProductosAdmin(tokenActual);
    setProductos(data);
    return data;
  };

  useEffect(() => {
    if (!token) return;

    Promise.all([obtenerAdminActual(token), obtenerProductosAdmin(token)])
      .then(([usuario, data]) => {
        setAdmin(usuario);
        setProductos(data);
      })
      .catch(() => {
        localStorage.removeItem(TOKEN_KEY);
        setToken('');
        setAdmin(null);
      });
  }, [token]);

  useEffect(() => {
    return () => {
      imagenesPreview.forEach((preview) => URL.revokeObjectURL(preview.url));
    };
  }, [imagenesPreview]);

  useEffect(() => {
    setPaginaProductos(1);
  }, [busquedaProductos]);

  useEffect(() => {
    if (paginaProductos > totalPaginasProductos) setPaginaProductos(totalPaginasProductos);
  }, [paginaProductos, totalPaginasProductos]);

  useEffect(() => {
    if (!segundosBloqueo) return;

    const interval = window.setInterval(() => setAhora(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, [segundosBloqueo]);

  const iniciarSesion = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (segundosBloqueo > 0) return;

    setCargando(true);
    setError(null);

    try {
      const data = await loginAdmin(credenciales.email, credenciales.password);
      localStorage.setItem(TOKEN_KEY, data.token);
      setToken(data.token);
      setAdmin(data.user);
      await cargarProductosAdmin(data.token);
    } catch (error) {
      if (error instanceof ApiError && error.status === 429) {
        const retryAfter = Number(error.payload?.retry_after ?? 900);
        setBloqueadoHasta(Date.now() + retryAfter * 1000);
      }

      setError(error instanceof Error ? error.message : 'No se pudo iniciar sesión');
    } finally {
      setCargando(false);
    }
  };

  const cerrarSesion = async () => {
    if (token) await logoutAdmin(token).catch(() => null);
    localStorage.removeItem(TOKEN_KEY);
    setToken('');
    setAdmin(null);
    setProductos([]);
  };

  const guardarProducto = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setCargando(true);
    setError(null);
    setMensaje(null);

    const payload = {
      ...formulario,
      precio: Number(formulario.precio),
      stock: Number(stockInput || 0),
      subcategoria: formulario.subcategoria || null,
      imagenes: imagenesSeleccionadas,
      imagenesExistentes: imagenesActuales,
    };

    try {
      if (productoEditando) {
        await actualizarProductoAdmin(token, productoEditando, payload);
        await cargarProductosAdmin();
        onProductosChange();
        setMensaje('Producto actualizado correctamente.');
      } else {
        const creado = await crearProductoAdmin(token, payload);
        setProductos((actuales) => [creado, ...actuales.filter((producto) => producto.id !== creado.id)]);

        const productosActualizados = await cargarProductosAdmin().catch(() => null);

        if (!productosActualizados?.some((producto) => producto.id === creado.id)) {
          setProductos((actuales) => [creado, ...actuales.filter((producto) => producto.id !== creado.id)]);
        }

        setBusquedaProductos('');
        setPaginaProductos(1);
        onProductosChange(creado);
        setMensaje(`Producto creado correctamente. ID: ${creado.id}`);
      }

      setFormulario(productoInicial);
      setPrecioInput(formatInputCOP(productoInicial.precio));
      setStockInput(String(productoInicial.stock));
      setImagenesSeleccionadas([]);
      setImagenesActuales([]);
      setProductoEditando(null);
    } catch (error) {
      if (error instanceof ApiError && [401, 403].includes(error.status)) {
        localStorage.removeItem(TOKEN_KEY);
        setToken('');
        setAdmin(null);
        setError('Tu sesión admin expiró. Inicia sesión nuevamente.');
        return;
      }

      setError(error instanceof Error ? error.message : 'No se pudo guardar el producto');
    } finally {
      setCargando(false);
    }
  };

  const editarProducto = (producto: Producto) => {
    setProductoEditando(producto.id);
    setFormulario({
      nombre: producto.nombre,
      descripcion: producto.descripcion,
      categoria: producto.categoria ?? 'Hogar',
      subcategoria: producto.subcategoria ?? '',
      precio: producto.precio,
      stock: producto.stock,
      imagenes: [],
    });
    setPrecioInput(formatInputCOP(producto.precio));
    setStockInput(String(producto.stock));
    setImagenesSeleccionadas([]);
    setImagenesActuales(producto.imagenes ?? (producto.imagen ? [producto.imagen] : []));
    setMensaje(null);
    setError(null);
  };

  const seleccionarImagenes = (event: React.ChangeEvent<HTMLInputElement>) => {
    const archivos = Array.from(event.target.files ?? []);

    setImagenesSeleccionadas((prev) => {
      const cuposDisponibles = Math.max(3 - imagenesActuales.length - prev.length, 0);
      return [...prev, ...archivos.slice(0, cuposDisponibles)].slice(0, 3);
    });

    event.target.value = '';
  };

  const quitarImagenSeleccionada = (indice: number) => {
    setImagenesSeleccionadas((actuales) => actuales.filter((_, actualIndice) => actualIndice !== indice));
  };

  const quitarImagenActual = (imagen: string) => {
    setImagenesActuales((actuales) => actuales.filter((actual) => actual !== imagen));
  };

  const actualizarPrecio = (valor: string) => {
    const digitos = soloDigitos(valor);
    const precio = digitos ? Number(digitos) : 0;

    setFormulario((actual) => ({ ...actual, precio }));
    setPrecioInput(formatInputCOP(digitos));
  };

  const eliminarProducto = async (producto: Producto) => {
    if (!window.confirm(`¿Eliminar ${producto.nombre}?`)) return;

    setError(null);
    setMensaje(null);

    try {
      await eliminarProductoAdmin(token, producto.id);
      setProductos((actuales) => actuales.filter((actual) => actual.id !== producto.id));
      setMensaje('Producto eliminado correctamente.');
      onProductosChange();
    } catch (error) {
      setError(error instanceof Error ? error.message : 'No se pudo eliminar el producto');
    }
  };

  if (!token || !admin) {
    return (
      <section className="admin-page admin-login">
        <div className="section-header">
          <h2>Administración</h2>
          <p>Ingresa con un usuario administrador para gestionar productos.</p>
        </div>

        <form className="admin-card admin-form" onSubmit={iniciarSesion}>
          <label>
            Email
            <input
              type="email"
              value={credenciales.email}
              onChange={(event) => setCredenciales((actual) => ({ ...actual, email: event.target.value }))}
              required
            />
          </label>
          <label>
            Contraseña
            <input
              type="password"
              value={credenciales.password}
              onChange={(event) => setCredenciales((actual) => ({ ...actual, password: event.target.value }))}
              required
            />
          </label>
          <button type="submit" className="admin-primary-button" disabled={cargando || segundosBloqueo > 0}>
            {cargando
              ? 'Ingresando...'
              : segundosBloqueo > 0
                ? `Bloqueado ${Math.ceil(segundosBloqueo / 60)} min`
                : 'Ingresar al panel'}
          </button>
          {error ? <p className="checkout-error">{error}</p> : null}
        </form>
      </section>
    );
  }

  return (
    <section className="admin-page">
      <div className="admin-header">
        <div>
          <h2>Panel administrativo</h2>
          <p>Sesión activa: {admin.name}</p>
        </div>
        <button type="button" className="admin-secondary-button" onClick={cerrarSesion}>
          Cerrar sesión
        </button>
      </div>

      <form className="admin-card admin-product-form" onSubmit={guardarProducto}>
        <h3>{productoEditando ? 'Editar producto' : 'Nuevo producto'}</h3>

        <label>
          Nombre
          <input value={formulario.nombre} onChange={(event) => setFormulario((actual) => ({ ...actual, nombre: event.target.value }))} required />
        </label>
        <label>
          Descripción
          <textarea value={formulario.descripcion} onChange={(event) => setFormulario((actual) => ({ ...actual, descripcion: event.target.value }))} required />
        </label>
        <label>
          Categoría
          <select value={formulario.categoria ?? ''} onChange={(event) => setFormulario((actual) => ({ ...actual, categoria: event.target.value }))} required>
            <option value="Hogar">Hogar</option>
            <option value="Tecnología">Tecnología</option>
            <option value="Ropa">Ropa</option>
            <option value="Accesorios">Accesorios</option>
            <option value="Teléfonos">Teléfonos</option>
          </select>
        </label>
        <label>
          Subcategoría
          <input value={formulario.subcategoria ?? ''} onChange={(event) => setFormulario((actual) => ({ ...actual, subcategoria: event.target.value }))} />
        </label>
        <label>
          Precio COP
          <input
            type="text"
            inputMode="numeric"
            value={precioInput}
            onChange={(event) => actualizarPrecio(event.target.value)}
            onFocus={() => {
              if (!precioInput.trim()) setPrecioInput('$ ');
            }}
            required
          />
        </label>
        <label>
          Stock
          <input
            type="text"
            inputMode="numeric"
            value={stockInput}
            onChange={(event) => {
              const stock = soloDigitos(event.target.value);
              setStockInput(stock);
              setFormulario((actual) => ({ ...actual, stock: Number(stock || 0) }));
            }}
            required
          />
        </label>
        <label className="admin-form-wide">
          Imágenes del producto
          <input type="file" accept="image/png,image/jpeg,image/jpg,image/webp" multiple onChange={seleccionarImagenes} />
          <span className="admin-field-hint">Selecciona hasta 3 imágenes desde tu PC o celular. La primera será la imagen principal.</span>
        </label>

        {imagenesPreview.length > 0 || imagenesActuales.length > 0 ? (
          <div className="admin-image-preview admin-form-wide">
            {imagenesActuales.map((imagen) => (
              <div className="admin-image-preview-item" key={imagen}>
                <img src={imagen} alt="Imagen actual del producto" />
                <button type="button" onClick={() => quitarImagenActual(imagen)} aria-label="Quitar imagen actual">
                  ×
                </button>
              </div>
            ))}
            {imagenesPreview.map((preview, indice) => (
              <div className="admin-image-preview-item" key={`${preview.archivo.name}-${preview.archivo.lastModified}`}>
                <img src={preview.url} alt={preview.archivo.name} />
                <button type="button" onClick={() => quitarImagenSeleccionada(indice)} aria-label="Quitar imagen seleccionada">
                  ×
                </button>
              </div>
            ))}
          </div>
        ) : null}

        <div className="admin-form-actions">
          <button type="submit" className="admin-primary-button" disabled={cargando}>
            {productoEditando ? 'Guardar cambios' : 'Crear producto'}
          </button>
          {productoEditando ? (
            <button type="button" className="admin-secondary-button" onClick={() => { setProductoEditando(null); setFormulario(productoInicial); setPrecioInput(formatInputCOP(productoInicial.precio)); setStockInput(String(productoInicial.stock)); setImagenesSeleccionadas([]); setImagenesActuales([]); }}>
              Cancelar edición
            </button>
          ) : null}
        </div>
        {mensaje ? <p className="checkout-message">{mensaje}</p> : null}
        {error ? <p className="checkout-error">{error}</p> : null}
      </form>

      <div className="admin-card admin-table-wrap">
        <div className="admin-table-head">
          <div>
            <h3>Productos registrados</h3>
            <p>{productosFiltrados.length} de {productos.length} productos</p>
          </div>
          <label className="admin-table-search">
            <span>Buscar producto</span>
            <input
              type="search"
              value={busquedaProductos}
              onChange={(event) => setBusquedaProductos(event.target.value)}
              placeholder="Nombre, categoría o descripción"
            />
          </label>
        </div>
        <div className="admin-table-scroll">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Producto</th>
                <th>Categoría</th>
                <th>Precio</th>
                <th>Stock</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {productosPaginados.map((producto) => (
                <tr key={producto.id}>
                  <td>
                    <div className="admin-product-cell">
                      {imagenProducto(producto) ? (
                        <img src={imagenProducto(producto)!} alt={producto.nombre} />
                      ) : (
                        <span className="admin-product-placeholder">Sin imagen</span>
                      )}
                      <span>{producto.nombre}</span>
                    </div>
                  </td>
                  <td>{producto.categoria}</td>
                  <td>{formatCOP(producto.precio)}</td>
                  <td>{producto.stock}</td>
                  <td>
                    <div className="admin-row-actions">
                      <button type="button" className="admin-secondary-button" onClick={() => editarProducto(producto)}>
                        Editar
                      </button>
                      <button type="button" className="admin-danger-button" onClick={() => eliminarProducto(producto)}>
                        Eliminar
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {productosPaginados.length === 0 ? (
                <tr>
                  <td colSpan={5}>No hay productos que coincidan con la búsqueda.</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
        {totalPaginasProductos > 1 ? (
          <nav className="admin-pagination" aria-label="Paginación de productos registrados">
            <button type="button" onClick={() => setPaginaProductos((actual) => Math.max(1, actual - 1))} disabled={paginaProductos === 1}>
              Anterior
            </button>
            {Array.from({ length: totalPaginasProductos }, (_, index) => index + 1).map((pagina) => (
              <button
                type="button"
                key={pagina}
                className={pagina === paginaProductos ? 'is-active' : ''}
                onClick={() => setPaginaProductos(pagina)}
                aria-current={pagina === paginaProductos ? 'page' : undefined}
              >
                {pagina}
              </button>
            ))}
            <button type="button" onClick={() => setPaginaProductos((actual) => Math.min(totalPaginasProductos, actual + 1))} disabled={paginaProductos === totalPaginasProductos}>
              Siguiente
            </button>
          </nav>
        ) : null}
      </div>
    </section>
  );
}

export default Admin;
