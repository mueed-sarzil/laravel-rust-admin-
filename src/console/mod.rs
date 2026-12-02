mod inspire;
mod password_reminders;
mod payments;

use laravel::schedule::{self, Schedule};

#[schedule::tasks]
fn schedule(schedule: &mut Schedule) {
    schedule.command("inspire").hourly();

    // The scheduler runs in UTC: 03:00 UTC is 09:00 in Bangladesh (UTC+6), the start of the working day.
    schedule
        .command("passwords:remind")
        .daily_at("03:00")
        .without_overlapping()
        .on_one_runner();

    // A safety net for payments whose customer return and IPN were both lost.
    schedule
        .command("payments:reconcile")
        .every_fifteen_minutes()
        .without_overlapping()
        .on_one_runner();
}
