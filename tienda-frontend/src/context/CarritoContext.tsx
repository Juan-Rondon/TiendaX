import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Producto } from '../types/Producto';

type ItemCarrito = {
  producto: Producto;
  cantidad: number;
};

const CARRITO_STORAGE_KEY = 'tienda-carrito';

type CarritoContextType = {
  carrito: ItemCarrito[];
  totalItems: number;
  total: number;
  agregarAlCarrito: (producto: Producto) => void;
  eliminarDelCarrito: (id: number) => void;
  aumentarCantidad: (id: number) => void;
  disminuirCantidad: (id: number) => void;
  vaciarCarrito: () => void;
};

const CarritoContext = createContext<CarritoContextType | undefined>(undefined);

export function CarritoProvider({ children }: { children: ReactNode }) {
  const [carrito, setCarrito] = useState<ItemCarrito[]>(() => {
    if (typeof window === 'undefined') {
      return [];
    }

    const carritoGuardado = window.localStorage.getItem(CARRITO_STORAGE_KEY);

    if (!carritoGuardado) {
      return [];
    }

    try {
      return JSON.parse(carritoGuardado) as ItemCarrito[];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    window.localStorage.setItem(CARRITO_STORAGE_KEY, JSON.stringify(carrito));
  }, [carrito]);

  const agregarAlCarrito = (producto: Producto) => {
    setCarrito((carritoActual) => {
      const itemExistente = carritoActual.find((item) => item.producto.id === producto.id);

      if (itemExistente) {
        return carritoActual.map((item) =>
          item.producto.id === producto.id
            ? { ...item, cantidad: item.cantidad + 1 }
            : item
        );
      }

      return [...carritoActual, { producto, cantidad: 1 }];
    });
  };

  const eliminarDelCarrito = (id: number) => {
    setCarrito((carritoActual) => carritoActual.filter((item) => item.producto.id !== id));
  };

  const aumentarCantidad = (id: number) => {
    setCarrito((carritoActual) =>
      carritoActual.map((item) =>
        item.producto.id === id ? { ...item, cantidad: item.cantidad + 1 } : item
      )
    );
  };

  const disminuirCantidad = (id: number) => {
    setCarrito((carritoActual) =>
      carritoActual
        .map((item) =>
          item.producto.id === id ? { ...item, cantidad: item.cantidad - 1 } : item
        )
        .filter((item) => item.cantidad > 0)
    );
  };

  const vaciarCarrito = () => {
    setCarrito([]);
  };

  const { totalItems, total } = useMemo(() => {
    return carrito.reduce(
      (acumulador, item) => {
        acumulador.totalItems += item.cantidad;
        acumulador.total += item.producto.precio * item.cantidad;
        return acumulador;
      },
      { totalItems: 0, total: 0 }
    );
  }, [carrito]);

  return (
    <CarritoContext.Provider
      value={{
        carrito,
        totalItems,
        total,
        agregarAlCarrito,
        eliminarDelCarrito,
        aumentarCantidad,
        disminuirCantidad,
        vaciarCarrito,
      }}
    >
      {children}
    </CarritoContext.Provider>
  );
}

export function useCarrito() {
  const context = useContext(CarritoContext);
  if (!context) throw new Error('useCarrito debe usarse dentro de CarritoProvider');
  return context;
}
