# Eaze Booking Lab

**Can two people book the same class every Tuesday if one week only has a single spot left?**

[**Try the live demo ↗**](https://mdamor25.github.io/eaze-booking-lab/) · [Scheduling logic](./schedule.mjs) · [Tests](./schedule.test.mjs)

I'm [Maxwell D’Amore](https://github.com/mdamor25), co-founder of **Eaze**, where I work on booking and scheduling for service businesses. I built this standalone example to show how a recurring reservation can fail even when the first date looks wide open. The studio and all reservations are fictional. Everything runs in your browser.

[![Eaze Booking Lab showing four Tuesday classes with three, two, one and four spots available](./preview.png)](https://mdamor25.github.io/eaze-booking-lab/)

## Try it in 30 seconds

1. Start with the selected **Tuesday at 5 PM**. The first class has three spots left.
2. Add a second guest. March 16 only has room for one, so the entire series is blocked. The other three dates keep their seats.
3. Switch to **7 PM** and book all four sessions. Move between weeks to see each count change.
4. Open **My bookings** and cancel. Every session gets exactly two spots back.

## How it works

| Decision | Reason |
| --- | --- |
| Check every date before accepting a series | A customer asking for four weeks should know up front if one date won't work. |
| Suggest another time on the same weekday | A different time only helps if the whole group fits on every requested date. |
| Derive availability from the original schedule and current bookings | Canceling one booking restores its seats while preserving overlapping reservations. |
| Use a studio date and time slot as the class identity | A visitor's time zone can't shift a Tuesday class into another day. |

The demo keeps a single in-memory schedule. Reloading resets it. A real multi-user booking service would need to check and reserve capacity in a single database transaction so two clients can't take the last spot.

## Run locally

From the repository root, serve the static files and open [localhost:8000](http://localhost:8000).

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Run the tests with Node.js 20 or newer. There are no packages to install.

```sh
node --test schedule.test.mjs
```

The suite checks a stale preview, overlapping reservations, cancellation, invalid input, and all 640 combinations of start week, weekday, time, group size, and frequency.
