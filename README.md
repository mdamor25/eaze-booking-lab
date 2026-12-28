# EAZE · Owner calendar

I co-founded EAZE. We’re building booking and payment tools for service businesses. I wanted to see what a trainer would have to do to move a weekly class from 5 to 6 p.m. after people had already signed up.

[Open the calendar](https://mdamor25.github.io/eaze-booking-lab/)

The trainer thinks of it as a weekly class. If I’m the customer, I might’ve only signed up for March 2. I’d want to know my 5 p.m. booking was still good. Here’s how the calendar handles each Tuesday.

| Tuesday | What happens in the sample |
| --- | --- |
| March 2 | Three spots are already booked. The class stays at 5. |
| March 9 | The class moves to 6. |
| March 16 | Someone’s checking out with two spots on hold. The change has to wait. |
| March 23 | The trainer has a private lesson at 6. |
| March 30 | The class moves to 6 even though customers can’t book that far out yet. |

The part I’m still working through is what happens if the trainer *has* to move March 2 and someone who paid can’t make it at 6.

This prototype is separate from our private EAZE repo. The studio is fictional, each tab has its own schedule and no payments go through.

[Scheduling logic](./schedule.mjs) · [Booking and checkout tests](./schedule.test.mjs)

Run `node --test` with Node 20+. Built with Codex assistance.
