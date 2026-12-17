<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Schedule the LinkedIn post runner to check for due posts every minute
Schedule::command('linkedin:process-schedules')->everyMinute()->withoutOverlapping();
