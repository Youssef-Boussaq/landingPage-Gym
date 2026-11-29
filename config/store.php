<?php

return [
    'digital_file_max_kb' => (int) env('DIGITAL_FILE_MAX_KB', 51200),

    /*
    |--------------------------------------------------------------------------
    | Low stock threshold
    |--------------------------------------------------------------------------
    */

    'low_stock_threshold' => (int) env('LOW_STOCK_THRESHOLD', 10),

    /*
    |--------------------------------------------------------------------------
    | Admin notification email
    |--------------------------------------------------------------------------
    |
    | Optional extra inbox (in addition to all users with role = admin).
    |
    */

    'admin_notification_email' => env('ADMIN_NOTIFICATION_EMAIL'),

];
