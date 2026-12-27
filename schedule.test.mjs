import test from 'node:test';
import assert from 'node:assert/strict';
import { cancel, dateOf, days, hours, maxGuests, nearestTime, preview, reserve, seatsLeft, weeks } from './schedule.mjs';

const tuesday = { week: 0, day: 1, time: 2, guests: 1, weekly: true };

test('one full week rejects the entire series and suggests a nearby time', () => {
  const group = { ...tuesday, guests: 2 };
  const bookings = [];
  const { slots } = preview(bookings, group);
  assert.deepEqual(slots.map(dateOf), [2, 9, 16, 23]);
  assert.deepEqual(slots.map(s => s.fits), [true, true, false, true]);
  assert.equal(reserve(bookings, group), bookings);
  assert.equal(nearestTime(bookings, group), 3);
  assert.equal(reserve(bookings, { ...group, time: 3 })[0].slots.length, 4);
});

test('a series never backfills earlier weeks or extends past the schedule', () => {
  assert.deepEqual(preview([], { ...tuesday, week: 2 }).slots.map(dateOf), [16, 23]);
  assert.equal(preview([], { ...tuesday, week: 3 }).slots.length, 1);
  assert.equal(preview([], { ...tuesday, weekly: false }).slots.length, 1);
});

test('a stale preview cannot take the same last seat twice', () => {
  const lastSeat = { ...tuesday, week: 2, weekly: false };
  assert.ok(preview([], tuesday).fits);
  const updated = reserve([], lastSeat);
  assert.equal(reserve(updated, tuesday), updated);
  assert.equal(seatsLeft(updated, lastSeat), 0);
  assert.equal(seatsLeft(updated, tuesday), 3);
});

test('canceling a series keeps the overlapping one-off reservation', () => {
  const single = reserve([], { ...tuesday, weekly: false });
  const both = reserve(single, tuesday);
  assert.equal(seatsLeft(both, tuesday), 1);
  assert.deepEqual(cancel(both, 1), single);
  assert.equal(seatsLeft(single, tuesday), 2);
});

test('invalid dates, times, frequencies and group sizes cannot reserve seats', () => {
  for (const invalid of [{ week: -1 }, { day: 5 }, { time: 1.5 }, { weekly: 'yes' },
    { guests: 0 }, { guests: 4.1 }, { guests: 5 }]) {
    assert.throws(() => reserve([], { ...tuesday, ...invalid }), RangeError);
  }
});

test('every combination preserves capacity and any suggested time fits the whole group', () => {
  for (let week = 0; week < weeks; week++) {
    for (const day of days.keys()) {
      for (const time of hours.keys()) {
        for (let guests = 1; guests <= maxGuests; guests++) {
          for (const weekly of [false, true]) {
            const request = { week, day, time, guests, weekly };
            const { fits, slots } = preview([], request);
            const result = reserve([], request);
            assert.equal(result.length, Number(fits));
            for (const slot of slots) {
              const expected = slot.available - (fits ? guests : 0);
              assert.equal(seatsLeft(result, slot), expected);
              assert.ok(expected >= 0);
            }
            const alternative = nearestTime([], request);
            if (alternative !== undefined) {
              assert.ok(preview([], { ...request, time: alternative }).fits);
            }
          }
        }
      }
    }
  }
});
