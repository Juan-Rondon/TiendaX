<?php

namespace App\Http\Controllers;

use App\Models\Producto;
use Illuminate\Http\Request;

class ProductoController extends Controller
{
    public function index()
    {
        return Producto::query()
            ->latest()
            ->get();
    }

    public function calificar(Request $request, Producto $producto)
    {
        // ✅ Validación de existencia del producto
        if (!$producto->exists()) {
            return response()->json([
                'error' => 'Producto no encontrado'
            ], 404);
        }

        // ✅ Validación de datos
        $data = $request->validate([
            'rating' => ['required', 'integer', 'min:1', 'max:5'],
        ]);

        // ✅ Manejo de errores (ej: errores de base de datos)
        try {
            $producto->increment('rating_count');
            $producto->increment('rating_sum', $data['rating']);

            // ✅ Cálculo de rating_average (para mantener consistencia con el frontend)
            if ($producto->rating_count > 0) {
                $producto->rating_average = $producto->rating_sum / $producto->rating_count;
            }

            // ✅ Devolver datos actualizados
            return response()->json($producto->fresh(), 200);
        } catch (\Exception $e) {
            // ✅ Manejo de errores inesperados
            return response()->json([
                'error' => 'Ocurrió un error al procesar la calificación',
                'message' => $e->getMessage()
            ], 500);
        }
    }
}
