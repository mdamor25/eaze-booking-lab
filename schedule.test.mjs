import test from 'node:test'
import assert from 'node:assert/strict'
import {
  initial,
  inventory,
  quote,
  hold,
  resolve,
  preview,
  change,
  nextWeek,
  advance,
  publish,
  find,
} from './schedule.mjs'
const s = initial(),
  date = 'Mar 9',
  draft = { ...s.template, start: 1080, price: 40 }
const review = preview(s, 'Mar 2', draft, 'future')
const edited = change(s, 'Mar 2', draft, 'future', review)
test('a series edit protects orders and holds, skips collisions and reaches posted dates beyond the window', () => {
  assert.deepEqual(
    review.map((r) => r.move),
    [false, true, false, false, true],
  )
  assert.deepEqual(
    edited.sessions.map((i) => i.price),
    [32, 40, 32, 32, 40],
  )
  assert.equal(find(s, date).price, 32)
  assert.throws(() => quote(edited, 'Mar 30', 1), /window/)
  assert.equal(quote(nextWeek(edited), 'Mar 30', 1).price, 40)
})
test('single class override survives publishing, future dates use weekly defaults', () => {
  const once = change(
    edited,
    date,
    s.template,
    'one',
    preview(edited, date, s.template, 'one'),
  )
  assert.deepEqual(publish(once), once)
  assert.equal(find(once, date).price, 32)
  assert.equal(find(nextWeek(nextWeek(once)), 'Apr 6').price, 40)
})
test('new holds invalidate an owner preview and expire on the exact minute', () => {
  const busy = hold(s, quote(s, date, 3))
  assert.throws(() => change(busy, 'Mar 2', draft, 'future', review), /changed/)
  assert.equal(inventory(advance(busy, 4), find(busy, date)).held, 3)
  const free = advance(busy, 5)
  assert.equal(inventory(free, find(free, date)).open, 6)
  assert.throws(() => resolve(free, 1, 'paid'), /no longer/)
})
test('an old quote never accepts an edited price or a different venue', () => {
  for (const terms of [
    { ...s.template, price: 34 },
    { ...s.template, place: 'West Field' },
  ]) {
    const fresh = change(s, date, terms, 'one', preview(s, date, terms, 'one'))
    assert.throws(() => hold(fresh, quote(s, date, 2)), /terms changed/)
  }
})
test('same quote, two shoppers, only one can hold the last three places', () => {
  const q = quote(s, 'Mar 2', 3),
    first = hold(s, q)
  assert.throws(() => hold(first, q), /enough spots/)
  const paid = resolve(first, 1, 'paid')
  assert.equal(resolve(paid, 1, 'paid'), paid)
  const cancelled = resolve(paid, 1, 'cancelled')
  assert.equal(resolve(cancelled, 1, 'cancelled'), cancelled)
  assert.deepEqual(inventory(cancelled, find(cancelled, 'Mar 2')), {
    sold: 3,
    held: 0,
    open: 3,
  })
  assert.equal(inventory(cancelled, find(cancelled, 'Mar 16')).held, 2)
})
test('only overlapping minutes block the trainer', () => {
  for (let start = 990; start <= 1170; start++) {
    const result = preview(s, 'Mar 23', { ...draft, start }, 'one')[0]
    assert.equal(result.move, start + 50 <= 1080 || start >= 1140)
  }
})
test('invalid inputs and past sessions cannot be sold', () => {
  for (const qty of [0, -1, 1.2, 5, NaN])
    assert.throws(() => quote(s, date, qty))
  for (const capacity of [0, 17, NaN])
    assert.throws(() => preview(s, date, { ...draft, capacity }, 'one'))
  assert.throws(() => quote(nextWeek(s), 'Mar 2', 1))
})
test('available + held + booked always equals capacity through every pair of group sizes', () => {
  for (let capacity = 1; capacity <= 16; capacity++)
    for (let a = 1; a <= 4; a++)
      for (let b = 1; b <= 4; b++) {
        const terms = { ...draft, capacity }
        let state = change(
          s,
          date,
          terms,
          'one',
          preview(s, date, terms, 'one'),
        )
        for (const qty of [a, b]) {
          const left = inventory(state, find(state, date)).open
          if (left < qty) assert.throws(() => quote(state, date, qty))
          else state = hold(state, quote(state, date, qty))
        }
        const { open, sold, held } = inventory(state, find(state, date))
        assert.ok(open >= 0)
        assert.equal(open + sold + held, capacity)
      }
})
