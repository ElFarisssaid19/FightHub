<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('registrations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tournament_id')->constrained()->cascadeOnDelete();
            $table->foreignId('fighter_id')->constrained()->restrictOnDelete();
            $table->foreignId('club_id')->constrained()->restrictOnDelete();
            $table->foreignId('category_id')->nullable()->constrained()->nullOnDelete();
            $table->decimal('declared_weight_kg', 5, 2);
            $table->decimal('weighed_weight_kg', 5, 2)->nullable();
            $table->dateTime('weighed_at')->nullable();
            $table->string('status', 20)->default('registered');
            $table->foreignId('registered_by')->constrained('users')->restrictOnDelete();
            $table->timestamps();

            $table->unique(['tournament_id', 'fighter_id']);
            $table->index(['tournament_id', 'category_id', 'status']);
            $table->index(['tournament_id', 'club_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('registrations');
    }
};
