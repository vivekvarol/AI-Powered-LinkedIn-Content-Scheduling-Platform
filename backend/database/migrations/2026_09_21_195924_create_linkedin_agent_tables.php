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
        // 1. linkedin_accounts
        Schema::create('linkedin_accounts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('linkedin_id')->unique(); // URN or member ID: e.g. urn:li:person:xyz
            $table->string('name');
            $table->string('vanity_name')->nullable();
            $table->string('email')->nullable();
            $table->string('profile_picture_url', 1024)->nullable();
            $table->enum('account_type', ['person', 'organization'])->default('person');
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        // 2. linkedin_tokens
        Schema::create('linkedin_tokens', function (Blueprint $table) {
            $table->id();
            $table->foreignId('linkedin_account_id')->constrained('linkedin_accounts')->cascadeOnDelete();
            $table->text('access_token'); // Encrypted via Crypt in model
            $table->text('refresh_token')->nullable(); // Encrypted via Crypt in model
            $table->timestamp('expires_at')->nullable();
            $table->timestamp('refresh_expires_at')->nullable();
            $table->json('scopes')->nullable();
            $table->timestamps();
        });

        // 3. posts
        Schema::create('posts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('linkedin_account_id')->nullable()->constrained('linkedin_accounts')->nullOnDelete();
            $table->string('title')->nullable();
            $table->longText('content');
            $table->enum('status', ['draft', 'review', 'approved', 'scheduled', 'published', 'failed'])->default('draft');
            $table->string('visibility')->default('PUBLIC'); // PUBLIC, CONNECTIONS
            $table->string('target_urn')->nullable(); // Returned by LinkedIn e.g. urn:li:share:12345
            $table->json('metadata')->nullable();
            $table->timestamps();
        });

        // 4. post_media
        Schema::create('post_media', function (Blueprint $table) {
            $table->id();
            $table->foreignId('post_id')->constrained('posts')->cascadeOnDelete();
            $table->enum('media_type', ['image', 'video', 'document'])->default('image');
            $table->string('file_path');
            $table->string('file_name');
            $table->string('mime_type');
            $table->unsignedBigInteger('file_size');
            $table->string('linkedin_asset_urn')->nullable();
            $table->enum('upload_status', ['pending', 'uploaded', 'failed'])->default('pending');
            $table->timestamps();
        });

        // 5. post_schedules
        Schema::create('post_schedules', function (Blueprint $table) {
            $table->id();
            $table->foreignId('post_id')->constrained('posts')->cascadeOnDelete();
            $table->timestamp('scheduled_at');
            $table->string('timezone')->default('UTC');
            $table->enum('status', ['pending', 'processing', 'completed', 'cancelled', 'failed'])->default('pending');
            $table->timestamp('executed_at')->nullable();
            $table->text('error_message')->nullable();
            $table->timestamps();
        });

        // 6. ai_requests
        Schema::create('ai_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('post_id')->nullable()->constrained('posts')->nullOnDelete();
            $table->text('prompt');
            $table->json('parameters')->nullable(); // topic, tone, audience, length
            $table->longText('response_content')->nullable();
            $table->integer('tokens_used')->nullable();
            $table->string('provider')->default('gemini');
            $table->string('model')->nullable();
            $table->enum('status', ['pending', 'completed', 'failed'])->default('pending');
            $table->timestamps();
        });

        // 7. publish_logs
        Schema::create('publish_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('post_id')->constrained('posts')->cascadeOnDelete();
            $table->foreignId('linkedin_account_id')->nullable()->constrained('linkedin_accounts')->nullOnDelete();
            $table->integer('attempt_number')->default(1);
            $table->integer('http_status')->nullable();
            $table->json('request_payload')->nullable();
            $table->json('response_payload')->nullable();
            $table->string('linkedin_post_urn')->nullable();
            $table->text('error_message')->nullable();
            $table->enum('status', ['success', 'failed', 'retrying'])->default('failed');
            $table->timestamps();
        });

        // 8. audit_logs
        Schema::create('audit_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('action'); // e.g. post.created, post.approved, mcp.tool_call
            $table->string('entity_type')->nullable();
            $table->unsignedBigInteger('entity_id')->nullable();
            $table->json('details')->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->text('user_agent')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('audit_logs');
        Schema::dropIfExists('publish_logs');
        Schema::dropIfExists('ai_requests');
        Schema::dropIfExists('post_schedules');
        Schema::dropIfExists('post_media');
        Schema::dropIfExists('posts');
        Schema::dropIfExists('linkedin_tokens');
        Schema::dropIfExists('linkedin_accounts');
    }
};
