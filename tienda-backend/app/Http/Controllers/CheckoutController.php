<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CheckoutController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'nombre' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:120'],
            'direccion' => ['required', 'string', 'max:255'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.id' => ['required', 'integer'],
            'items.*.nombre' => ['required', 'string', 'max:255'],
            'items.*.precio' => ['required', 'numeric', 'min:0'],
            'items.*.cantidad' => ['required', 'integer', 'min:1'],
        ]);

        $total = collect($data['items'])->sum(function (array $item) {
            return $item['precio'] * $item['cantidad'];
        });

        return response()->json([
            'message' => 'Compra procesada correctamente.',
            'pedidoId' => 'PED-' . now()->format('YmdHis'),
            'total' => $total,
            'cliente' => [
                'nombre' => $data['nombre'],
                'email' => $data['email'],
                'direccion' => $data['direccion'],
            ],
        ]);
    }
}
