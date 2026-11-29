<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('digital_deliverables', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')->constrained()->restrictOnDelete();
            $table->string('path')->unique();
            $table->string('original_name');
            $table->string('mime_type');
            $table->unsignedBigInteger('size');
            $table->timestamps();
        });

        Schema::table('order_items', function (Blueprint $table) {
            $table->string('product_type', 20)->nullable();
            $table->foreignId('digital_deliverable_id')->nullable()->constrained()->restrictOnDelete();
        });
        Schema::table('orders', function (Blueprint $table) {
            $table->string('checkout_key', 64)->nullable()->unique();
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->dropUnique(['checkout_key']);
            $table->dropColumn('checkout_key');
        });
        Schema::table('order_items', function (Blueprint $table) {
            $table->dropConstrainedForeignId('digital_deliverable_id');
            $table->dropColumn('product_type');
        });
        Schema::dropIfExists('digital_deliverables');
    }
};
