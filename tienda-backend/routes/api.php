<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\ProductoController;
use App\Http\Controllers\CheckoutController;
use App\Http\Controllers\AdminAuthController;
use App\Http\Controllers\AdminProductoController;
use App\Http\Controllers\CustomerAuthController;

Route::get('/productos', [ProductoController::class, 'index']);
Route::post('/productos/{producto}/calificacion', [ProductoController::class, 'calificar']);
Route::post('/checkout', [CheckoutController::class, 'store']);

Route::post('/auth/register', [CustomerAuthController::class, 'register']);
Route::post('/auth/login', [CustomerAuthController::class, 'login']);
Route::post('/auth/verify-pin', [CustomerAuthController::class, 'verifyPin']);
Route::post('/auth/resend-pin', [CustomerAuthController::class, 'resendPin']);
Route::middleware('customer.token')->group(function () {
    Route::get('/auth/me', [CustomerAuthController::class, 'me']);
    Route::post('/auth/logout', [CustomerAuthController::class, 'logout']);
});

Route::post('/admin/login', [AdminAuthController::class, 'login']);

Route::middleware('admin.token')->prefix('admin')->group(function () {
    Route::get('/me', [AdminAuthController::class, 'me']);
    Route::post('/logout', [AdminAuthController::class, 'logout']);
    Route::post('/productos/{producto}', [AdminProductoController::class, 'update']);
    Route::apiResource('productos', AdminProductoController::class)->except(['show']);
});
