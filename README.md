# EAZE

Evan and I are building EAZE for service businesses. One thing I’m working on is how a business owner can change their hours once people have already booked.

[Open the calendar](https://mdamor25.github.io/eaze-booking-lab/)

Say I’m a trainer and I want to move my Tuesday class from 5 to 6. Someone paid for 5 next week, and I have a private lesson at 6 two weeks after that. Which Tuesdays can I actually move?

The calendar lets me review each date before I save. It checks for paid bookings, holds and conflicts, including dates customers can’t see yet. I’m still working through what to do if the trainer really does have to move a paid booking.

This is a separate prototype with a fictional studio. Each tab has its own schedule. No payments go through.

[Scheduling logic](./schedule.mjs) · [Tests](./schedule.test.mjs) · Run `node --test` with Node 20+.

Built with Codex assistance.
