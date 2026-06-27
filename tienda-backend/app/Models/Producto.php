<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Producto extends Model
{
    protected $table = 'productos';

    protected $fillable = [
        'nombre',
        'descripcion',
        'categoria',
        'subcategoria',
        'precio',
        'stock',
        'imagen',
        'imagenes',
        'rating_count',
        'rating_sum',
    ];

    protected $appends = [
        'rating_average',
    ];

    protected $casts = [
        'precio' => 'float',
        'stock' => 'integer',
        'imagenes' => 'array',
        'rating_count' => 'integer',
        'rating_sum' => 'integer',
    ];

    public function getRatingAverageAttribute(): float
    {
        if (($this->rating_count ?? 0) === 0) {
            return 0;
        }

        return round($this->rating_sum / $this->rating_count, 1);
    }
}
