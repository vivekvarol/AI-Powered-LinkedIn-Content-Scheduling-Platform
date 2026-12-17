<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class LinkedinToken extends Model
{
    use HasFactory;

    protected $fillable = [
        'linkedin_account_id',
        'access_token',
        'refresh_token',
        'expires_at',
        'refresh_expires_at',
        'scopes',
    ];

    protected $hidden = [
        'access_token',
        'refresh_token',
    ];

    protected $casts = [
        'access_token' => 'encrypted',
        'refresh_token' => 'encrypted',
        'expires_at' => 'datetime',
        'refresh_expires_at' => 'datetime',
        'scopes' => 'array',
    ];

    public function account(): BelongsTo
    {
        return $this->belongsTo(LinkedinAccount::class, 'linkedin_account_id');
    }

    public function isExpired(): bool
    {
        return $this->expires_at ? $this->expires_at->isPast() : true;
    }
}
