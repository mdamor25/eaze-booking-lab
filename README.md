# EAZE · Owner schedule

Evan and I are building EAZE for service businesses. This repo is where I'm trying out the scheduling side with a made-up training studio.

My first version had the customer book four Tuesdays at once. I got that part wrong. The trainer sets up a weekly class once, but someone should be able to book March 9 without committing to the rest of March.

[Open the owner calendar](https://mdamor25.github.io/eaze-booking-lab/)

## Moving a class

The trainer wants to move Tuesday strength from 5 to 6. Somebody already paid for the first class. Two spots are on hold for another date. On March 23 the trainer has a private lesson at 6.

The editor shows which dates can move before the owner saves anything. March 30 is the one I kept coming back to. It's already on the trainer's calendar, even though customers can't book that far ahead right now. If it stays at 5 by accident, the wrong time shows up when the next week opens.

## What I'm checking

- [Schedule and checkout](./schedule.mjs) keep each date's price, location and capacity together. I can change one class without changing the weekly defaults.
- A quote doesn't save a seat. A hold does. If the owner edits an empty class while someone is looking at a quote, checkout checks the version again.
- [Tests](./schedule.test.mjs) cover a competing booking, expired holds, a single-date cancellation, and the difference between back-to-back sessions and a real overlap.

## Still open

I'd like to work through what the trainer sees when a booked class needs to move and the customer can't make the new time. For now the editor leaves that class alone.

This is a browser prototype with sample orders. The time buttons advance a simulated clock. Nothing is charged or messaged. A real checkout needs a shared database transaction for the inventory check and the hold. Two browser tabs here have separate schedules.

Run `node --test` with Node 20 or later. To open it locally, run `python -m http.server 8000 --bind 127.0.0.1` and visit [localhost:8000](http://localhost:8000).
