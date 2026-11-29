<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class DigitalDeliverable extends Model
{
    protected $fillable = ['path', 'original_name', 'mime_type', 'size'];

    protected $hidden = ['path'];
}
