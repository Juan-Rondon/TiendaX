import type { Producto } from '../types/Producto';

export type ProductoPayload = {
  nombre: string;
  descripcion: string;
  categoria: string;
  subcategoria: string | null;
  precio: number;
  stock: number;
  imagenes?: File[];
  imagenesExistentes?: string[];
};

export type AdminUser = {
  id: number;
  name: string;
  email: string;
};

export type CustomerUser = {
  id: number;
  name: string;
  email: string;
  telefono: string;
};

export class ApiError extends Error {
  status: number;
  payload: any;

  constructor(message: string, status: number, payload: any) {
    super(message);
    this.status = status;
    this.payload = payload;
  }
}

type ItemCheckout = {
  id: number;
  nombre: string;
  precio: number;
  cantidad: number;
};

type DatosCheckout = {
  nombre: string;
  email: string;
  direccion: string;
  items: ItemCheckout[];
};

type ProductoResponse = Producto | { data?: Producto; producto?: Producto };
type ProductosResponse = Producto[] | { data?: Producto[]; productos?: Producto[] };

export async function obtenerProductos(): Promise<Producto[]> {
  const response = await fetch('/api/productos');

  if (!response.ok) {
    throw new Error('No se pudieron cargar los productos');
  }

  const productos = await response.json();
  return normalizarProductos(productos);
}

export async function calificarProducto(id: number, rating: number): Promise<Producto> {
  const response = await fetch(`/api/productos/${id}/calificacion`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ rating }),
  });

  const payload = await response.json();

  if (!response.ok) {
    throw new Error(payload.message ?? 'No se pudo registrar la calificación');
  }

  const producto = normalizarProducto(payload);

  if (!producto) {
    throw new Error('La API no devolvió el producto calificado');
  }

  return producto;
}

function esProducto(producto: Producto | null): producto is Producto {
  return producto !== null;
}

function normalizarProducto(payload: ProductoResponse | null): Producto | null {
  const producto = extraerProducto(payload);

  if (!producto) return null;

  return {
    ...producto,
    categoria: producto.categoria ?? null,
    subcategoria: producto.subcategoria ?? null,
    imagen: producto.imagen ?? null,
    imagenes: Array.isArray(producto.imagenes) ? producto.imagenes : producto.imagen ? [producto.imagen] : [],
    rating_average: Number(producto.rating_average ?? 0),
    rating_count: Number(producto.rating_count ?? 0),
    rating_sum: Number(producto.rating_sum ?? 0),
  };
}

function normalizarProductos(payload: ProductosResponse | null): Producto[] {
  const productos = Array.isArray(payload) ? payload : payload?.data ?? payload?.productos;

  if (!Array.isArray(productos)) return [];

  return productos.map(normalizarProducto).filter(esProducto);
}

function extraerProducto(payload: ProductoResponse | null): Producto | null {
  if (!payload) return null;

  if ('id' in payload && ['number', 'string'].includes(typeof payload.id)) {
    return { ...payload, id: Number(payload.id) } as Producto;
  }

  if ('data' in payload && payload.data && 'id' in payload.data && ['number', 'string'].includes(typeof payload.data.id)) {
    return { ...payload.data, id: Number(payload.data.id) };
  }

  if (
    'producto' in payload &&
    payload.producto &&
    'id' in payload.producto &&
    ['number', 'string'].includes(typeof payload.producto.id)
  ) {
    return { ...payload.producto, id: Number(payload.producto.id) };
  }

  return null;
}

async function adminRequest<T>(url: string, token: string, options: RequestInit = {}): Promise<T> {
  const isFormData = options.body instanceof FormData;
  const headers = new Headers(options.headers);
  headers.set('Authorization', `Bearer ${token}`);
  if (!isFormData) {
    headers.set('Content-Type', 'application/json');
  }
  const response = await fetch(url, {
    method: options.method,
    body: options.body,
    signal: options.signal,
    headers,
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const validationErrors = payload?.errors
      ? Object.values(payload.errors).flat().join(' ')
      : null;

    throw new ApiError(validationErrors || payload?.message || 'No se pudo completar la acción', response.status, payload);
  }

  return payload as T;
}

export async function loginAdmin(email: string, password: string) {
  return adminRequest<{ token: string; user: AdminUser }>('/api/admin/login', '', {
    method: 'POST',
    headers: {},
    body: JSON.stringify({ email, password }),
  });
}

export async function registrarCliente(name: string, email: string, telefono: string, password: string) {
  return adminRequest<{ message: string; email: string; requires_verification: boolean }>('/api/auth/register', '', {
    method: 'POST',
    headers: {},
    body: JSON.stringify({ name, email, telefono, password }),
  });
}

export async function loginCliente(email: string, password: string) {
  return adminRequest<{ token: string; user: CustomerUser }>('/api/auth/login', '', {
    method: 'POST',
    headers: {},
    body: JSON.stringify({ email, password }),
  });
}

export async function verificarPinCliente(email: string, pin: string) {
  return adminRequest<{ token: string; user: CustomerUser }>('/api/auth/verify-pin', '', {
    method: 'POST',
    headers: {},
    body: JSON.stringify({ email, pin }),
  });
}

export async function reenviarPinCliente(email: string) {
  return adminRequest<{ message: string }>('/api/auth/resend-pin', '', {
    method: 'POST',
    headers: {},
    body: JSON.stringify({ email }),
  });
}

export async function obtenerClienteActual(token: string) {
  return adminRequest<CustomerUser>('/api/auth/me', token);
}

export async function logoutCliente(token: string) {
  return adminRequest<{ message: string }>('/api/auth/logout', token, { method: 'POST' });
}

export async function obtenerAdminActual(token: string) {
  return adminRequest<AdminUser>('/api/admin/me', token);
}

export async function logoutAdmin(token: string) {
  return adminRequest<{ message: string }>('/api/admin/logout', token, { method: 'POST' });
}

export async function obtenerProductosAdmin(token: string) {
  const productos = await adminRequest<ProductosResponse>('/api/admin/productos', token);
  return normalizarProductos(productos);
}

export async function crearProductoAdmin(token: string, producto: ProductoPayload) {
  const creado = await adminRequest<ProductoResponse>('/api/admin/productos', token, {
    method: 'POST',
    body: productoToFormData(producto),
  });

  const productoCreado = normalizarProducto(creado);

  if (!productoCreado) {
    throw new Error('El backend respondió correctamente, pero no devolvió el producto creado');
  }

  return productoCreado;
}

export async function actualizarProductoAdmin(token: string, id: number, producto: ProductoPayload) {
  const actualizado = await adminRequest<ProductoResponse>(`/api/admin/productos/${id}`, token, {
    method: 'POST',
    body: productoToFormData(producto),
  });

  const productoActualizado = normalizarProducto(actualizado);

  if (!productoActualizado) {
    throw new Error('El backend respondió correctamente, pero no devolvió el producto actualizado');
  }

  return productoActualizado;
}

export async function eliminarProductoAdmin(token: string, id: number) {
  return adminRequest<{ message: string }>(`/api/admin/productos/${id}`, token, { method: 'DELETE' });
}

function productoToFormData(producto: ProductoPayload) {
  const formData = new FormData();

  formData.append('nombre', producto.nombre);
  formData.append('descripcion', producto.descripcion);
  formData.append('categoria', producto.categoria);
  formData.append('subcategoria', producto.subcategoria ?? '');
  formData.append('precio', String(producto.precio));
  formData.append('stock', String(producto.stock));

  producto.imagenes?.slice(0, 3).forEach((imagen) => {
    formData.append('imagenes[]', imagen);
  });

  producto.imagenesExistentes?.slice(0, 3).forEach((imagen) => {
    formData.append('imagenes_existentes[]', imagen);
  });

  return formData;
}

export async function finalizarCompra(datos: DatosCheckout) {
  const response = await fetch('/api/checkout', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(datos),
  });

  const payload = await response.json();

  if (!response.ok) {
    throw new Error(payload.message ?? 'No se pudo procesar la compra');
  }

  return payload as {
    message: string;
    pedidoId: string;
    total: number;
  };
}
