<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->index(['user_id', 'created_at'], 'orders_user_created_idx');
            $table->index(['payment_status', 'status'], 'orders_payment_status_idx');
        });

        Schema::table('categories', function (Blueprint $table) {
            $table->index(['parent_id', 'name'], 'categories_parent_name_idx');
        });

        Schema::table('products', function (Blueprint $table) {
            $table->index(['is_active', 'title'], 'products_active_title_idx');
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->dropIndex('orders_user_created_idx');
            $table->dropIndex('orders_payment_status_idx');
        });

        Schema::table('categories', function (Blueprint $table) {
            $table->dropIndex('categories_parent_name_idx');
        });

        Schema::table('products', function (Blueprint $table) {
            $table->dropIndex('products_active_title_idx');
        });
    }
};
