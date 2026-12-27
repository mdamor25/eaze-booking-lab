// One fixed class series. Indexes refer to local studio dates and wall-clock
// times, so the same seat always has the same key in every visitor's time zone.
export const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
export const hours = [7, 10, 17, 19];
export const capacity = 6;
export const maxGuests = 4;

// Each row is a time slot. Each column is a weekday. Values are seats left
// before the visitor makes any reservations.
const openings = [
  [
    [4, 2, 0, 5, 3],
    [6, 3, 4, 2, 5],
    [2, 3, 6, 0, 1],
    [0, 5, 2, 4, 6],
  ],
  [
    [2, 0, 3, 4, 5],
    [6, 5, 0, 4, 2],
    [3, 2, 5, 3, 0],
    [1, 4, 5, 3, 5],
  ],
  [
    [6, 3, 2, 4, 0],
    [5, 2, 3, 1, 4],
    [0, 1, 4, 6, 3],
    [3, 6, 2, 0, 5],
  ],
  [
    [0, 2, 4, 6, 2],
    [4, 3, 1, 5, 4],
    [3, 4, 0, 3, 5],
    [4, 5, 2, 6, 0],
  ],
];

export const weeks = openings.length;

export function dateOf({ week, day }) {
  return 1 + week * 7 + day; // March 1, 2027 is a Monday.
}

function inRange(index, limit) {
  return Number.isInteger(index) && index >= 0 && index < limit;
}

function key(slot) {
  return dateOf(slot) + '-' + hours[slot.time];
}

export function seatsLeft(bookings, slot) {
  const { week, day, time } = slot;
  if (!inRange(week, weeks) || !inRange(day, days.length) || !inRange(time, hours.length)) {
    throw new RangeError('Choose a session on the calendar.');
  }
  const id = key(slot);
  let remaining = openings[week][time][day];
  for (const booking of bookings) {
    if (booking.slots.some(item => key(item) === id)) remaining -= booking.guests;
  }
  return remaining;
}

export function preview(bookings, request) {
  const { week, day, time, guests, weekly } = request;
  if (!Number.isInteger(guests) || guests < 1 || guests > maxGuests) {
    throw new RangeError('Choose between one and four guests.');
  }
  if (typeof weekly !== 'boolean' || !inRange(week, weeks)) {
    throw new RangeError('Choose a start week and frequency.');
  }
  const count = weekly ? weeks - week : 1;
  const slots = Array.from({ length: count }, (_, offset) => {
    const slot = { week: week + offset, time, day };
    const available = seatsLeft(bookings, slot);
    return { ...slot, available, fits: guests <= available };
  });
  return { slots, fits: slots.every(slot => slot.fits) };
}

// Keep the weekday, start week, and group intact. Prefer an earlier class
// when the closest two times are equally far away.
export function nearestTime(bookings, request) {
  const distance = time => Math.abs(hours[time] - hours[request.time]);
  return hours.map((_, i) => i)
    .filter(i => i !== request.time)
    .sort((a, b) => distance(a) - distance(b) || a - b)
    .find(time => preview(bookings, { ...request, time }).fits);
}

// Recheck every date against the current state at confirmation. Store a
// reservation only as a whole, never a partially successful series.
export function reserve(bookings, request) {
  const result = preview(bookings, request);
  if (!result.fits) return bookings;
  const slots = result.slots.map(({ week, day, time }) => ({ week, day, time }));
  return [...bookings, { guests: request.guests, slots }];
}

export function cancel(bookings, index) {
  return bookings.filter((_, i) => i !== index);
}
