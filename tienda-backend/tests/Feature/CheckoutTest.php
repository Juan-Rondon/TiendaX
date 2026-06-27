<?php

namespace Tests\Feature;

use Tests\TestCase;

class CheckoutTest extends TestCase
{
    public function test_checkout_processes_order(): void
    {
        $response = $this->postJson('/api/checkout', [
            'nombre' => 'Ana Pérez',
            'email' => 'ana@example.com',
            'direccion' => 'Calle 123',
            'items' => [
                [
                    'id' => 1,
                    'nombre' => 'Camiseta básica',
                    'precio' => 39.9,
                    'cantidad' => 2,
                ],
            ],
        ]);

        $response->assertOk()
            ->assertJsonStructure([
                'message',
                'pedidoId',
                'total',
                'cliente' => [
                    'nombre',
                    'email',
                    'direccion',
                ],
            ]);
    }
}
