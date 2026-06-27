<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('productos', function (Blueprint $table) {
            if (!Schema::hasColumn('productos', 'categoria')) {
                $table->string('categoria')->nullable()->after('descripcion');
            }

            if (!Schema::hasColumn('productos', 'subcategoria')) {
                $table->string('subcategoria')->nullable()->after('categoria');
            }

            if (!Schema::hasColumn('productos', 'imagenes')) {
                $table->json('imagenes')->nullable()->after('imagen');
            }

            if (!Schema::hasColumn('productos', 'rating_count')) {
                $table->unsignedInteger('rating_count')->default(0)->after('imagenes');
            }

            if (!Schema::hasColumn('productos', 'rating_sum')) {
                $table->unsignedInteger('rating_sum')->default(0)->after('rating_count');
            }
        });
    }

    public function down(): void
    {
        // Repair migration: do not drop columns that may have been created by earlier migrations.
    }
};
