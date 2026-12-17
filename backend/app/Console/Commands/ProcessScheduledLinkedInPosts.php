<?php

namespace App\Console\Commands;

use App\Jobs\PublishScheduledPostJob;
use App\Models\PostSchedule;
use Carbon\Carbon;
use Illuminate\Console\Command;

class ProcessScheduledLinkedInPosts extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'linkedin:process-schedules';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Find and dispatch all due scheduled LinkedIn posts to the queue';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $now = Carbon::now();
        $this->info("Checking for scheduled LinkedIn posts due on or before {$now->toDateTimeString()}...");

        $dueSchedules = PostSchedule::where('status', 'pending')
            ->where('scheduled_at', '<=', $now)
            ->with('post')
            ->get();

        if ($dueSchedules->isEmpty()) {
            $this->info('No due scheduled posts found.');
            return Command::SUCCESS;
        }

        $this->info("Found {$dueSchedules->count()} post(s) ready to publish.");

        foreach ($dueSchedules as $schedule) {
            $schedule->update(['status' => 'processing']);
            PublishScheduledPostJob::dispatch($schedule->post_id);
            $this->line("Dispatched PublishScheduledPostJob for Post #{$schedule->post_id}");
        }

        return Command::SUCCESS;
    }
}
