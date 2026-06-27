export type Producto = {
  id: number;
  nombre: string;
  descripcion: string;
  categoria: string | null;
  subcategoria: string | null;
  precio: number;
  stock: number;
  imagen: string | null;
  imagenes: string[] | null;
  rating_average: number;
  rating_count: number;
  rating_sum: number;
};
