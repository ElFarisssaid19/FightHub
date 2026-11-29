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
        Schema::create('tournaments', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('slug')->unique();
            $table->string('discipline', 20);
            $table->string('city', 100);
            $table->string('venue')->nullable();
            $table->date('starts_on');
            $table->date('ends_on')->nullable();
            $table->dateTime('registration_deadline')->nullable();
            $table->decimal('weigh_in_tolerance_kg', 4, 2)->default(0);
            $table->string('status', 30)->default('draft');
            $table->text('description')->nullable();
            $table->foreignId('created_by')->constrained('users')->restrictOnDelete();
            $table->timestamps();

            $table->index(['status', 'starts_on']);
            $table->index('starts_on');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('tournaments');
    }
};
