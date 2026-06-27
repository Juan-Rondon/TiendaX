<?php

namespace App\Http\Controllers;

use App\Models\Producto;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class AdminProductoController extends Controller
{
    public function index()
    {
        return Producto::query()->latest()->get();
    }

    public function store(Request $request)
    {
        $data = $this->validateProducto($request);
        $imagenes = $this->guardarImagenes($request);

        $producto = Producto::query()->create([
            ...$data,
            'imagen' => $imagenes[0] ?? null,
            'imagenes' => $imagenes,
        ]);

        return response()->json($producto, 201);
    }

    public function update(Request $request, Producto $producto)
    {
        $data = $this->validateProducto($request);
        $imagenesExistentes = $this->imagenesExistentesValidas($request, $producto);

        if ($request->hasFile('imagenes')) {
            $this->eliminarImagenesLocales($producto, $imagenesExistentes);
            $imagenes = array_slice([...$imagenesExistentes, ...$this->guardarImagenes($request)], 0, 3);
            $data['imagen'] = $imagenes[0] ?? null;
            $data['imagenes'] = $imagenes;
        } elseif ($request->has('imagenes_existentes')) {
            $this->eliminarImagenesLocales($producto, $imagenesExistentes);
            $data['imagen'] = $imagenesExistentes[0] ?? null;
            $data['imagenes'] = $imagenesExistentes;
        }

        $producto->update($data);

        return response()->json($producto->fresh());
    }

    public function destroy(Producto $producto)
    {
        $this->eliminarImagenesLocales($producto);
        $producto->delete();

        return response()->json(['message' => 'Producto eliminado']);
    }

    private function validateProducto(Request $request): array
    {
        return $request->validate([
            'nombre' => ['required', 'string', 'max:255'],
            'descripcion' => ['required', 'string'],
            'categoria' => ['required', 'string', 'max:255'],
            'subcategoria' => ['nullable', 'string', 'max:255'],
            'precio' => ['required', 'numeric', 'min:0'],
            'stock' => ['required', 'integer', 'min:0'],
            'imagenes' => ['nullable', 'array', 'max:3'],
            'imagenes.*' => ['image', 'mimes:jpg,jpeg,png,webp', 'max:4096'],
            'imagenes_existentes' => ['nullable', 'array', 'max:3'],
            'imagenes_existentes.*' => ['string', 'max:2048'],
        ]);
    }

    private function guardarImagenes(Request $request): array
    {
        if (!$request->hasFile('imagenes')) {
            return [];
        }

        $baseUrl = rtrim($request->getSchemeAndHttpHost(), '/');

        return collect($request->file('imagenes'))
            ->take(3)
            ->map(function ($imagen) use ($baseUrl) {
                $path = $this->convertirImagenAWebp($imagen->getRealPath());
                return $baseUrl . '/storage/' . $path;
            })
            ->values()
            ->all();
    }

    private function convertirImagenAWebp(string $pathOriginal): string
    {
        $contenido = file_get_contents($pathOriginal);
        $imagen = $contenido ? imagecreatefromstring($contenido) : false;

        if (!$imagen) {
            abort(422, 'No se pudo procesar una de las imágenes.');
        }

        if (!imageistruecolor($imagen)) {
            imagepalettetotruecolor($imagen);
        }

        imagealphablending($imagen, true);
        imagesavealpha($imagen, true);

        ob_start();
        imagewebp($imagen, null, 82);
        $webp = ob_get_clean();
        imagedestroy($imagen);

        if (!$webp) {
            abort(422, 'No se pudo convertir una de las imágenes a WebP.');
        }

        $path = 'productos/' . Str::uuid() . '.webp';
        Storage::disk('public')->put($path, $webp);

        return $path;
    }

    private function imagenesExistentesValidas(Request $request, Producto $producto): array
    {
        $imagenesActuales = collect($producto->imagenes ?? []);

        return collect($request->input('imagenes_existentes', []))
            ->filter(fn ($url) => is_string($url) && $imagenesActuales->contains($url))
            ->take(3)
            ->values()
            ->all();
    }

    private function eliminarImagenesLocales(Producto $producto, array $mantener = []): void
    {
        collect($producto->imagenes ?? [])
            ->reject(fn ($url) => in_array($url, $mantener, true))
            ->filter(fn ($url) => is_string($url) && str_contains($url, '/storage/productos/'))
            ->each(function ($url) {
                $path = ltrim(parse_url($url, PHP_URL_PATH) ?? '', '/');
                $path = str_replace('storage/', '', $path);

                if ($path) {
                    Storage::disk('public')->delete($path);
                }
            });
    }
}
