<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PublishLog extends Model
{
    use HasFactory;

    protected $fillable = [
        'post_id',
        'linkedin_account_id',
        'attempt_number',
        'http_status',
        'request_payload',
        'response_payload',
        'linkedin_post_urn',
        'error_message',
        'status',
    ];

    protected $casts = [
        'request_payload' => 'array',
        'response_payload' => 'array',
        'attempt_number' => 'integer',
        'http_status' => 'integer',
    ];

    public function post(): BelongsTo
    {
        return $this->belongsTo(Post::class);
    }

    public function linkedinAccount(): BelongsTo
    {
        return $this->belongsTo(LinkedinAccount::class);
    }
}
