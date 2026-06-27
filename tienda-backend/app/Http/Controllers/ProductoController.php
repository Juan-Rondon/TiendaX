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
        $data = $request->validate([
            'rating' => ['required', 'integer', 'min:1', 'max:5'],
        ]);

        $producto->increment('rating_count');
        $producto->increment('rating_sum', $data['rating']);

        return response()->json($producto->fresh());
    }
}
