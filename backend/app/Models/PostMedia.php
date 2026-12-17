<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PostMedia extends Model
{
    use HasFactory;

    protected $table = 'post_media';

    protected $fillable = [
        'post_id',
        'media_type',
        'file_path',
        'file_name',
        'mime_type',
        'file_size',
        'linkedin_asset_urn',
        'upload_status',
    ];

    public function post(): BelongsTo
    {
        return $this->belongsTo(Post::class);
    }
}
