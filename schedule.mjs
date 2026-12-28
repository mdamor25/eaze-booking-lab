// All times are minutes on the trainer's local clock. Each date has its own
// inventory, even when it was published from the same weekly template.
export const dates = [
  'Mar 2',
  'Mar 9',
  'Mar 16',
  'Mar 23',
  'Mar 30',
  'Apr 6',
  'Apr 13',
  'Apr 20',
]
export const duration = 50
export function initial() {
  const template = { start: 1020, price: 32, capacity: 6, place: 'Studio A' }
  const sessions = dates.slice(0, 5).map((date, i) => ({
    ...template,
    date,
    version: 1,
    booked: [3, 0, 0, 0, 0][i],
    closed: false,
  }))
  return {
    template,
    sessions,
    week: 0,
    now: 0,
    next: 1,
    busy: [{ date: 'Mar 23', start: 1080, end: 1140, label: 'Private lesson' }],
    orders: [
      { id: 0, date: 'Mar 16', qty: 2, expires: 5, price: 32, status: 'held' },
    ],
    changes: [],
  }
}
export function find(state, date) {
  const s = state.sessions.find((s) => s.date === date)
  if (!s) throw Error('No posted class on that date.')
  return s
}
export function inventory(state, s) {
  const orders = state.orders.filter((o) => o.date === s.date)
  const count = (status) =>
    orders.filter((o) => o.status === status).reduce((n, o) => n + o.qty, 0)
  const sold = s.booked + count('paid'),
    held = count('held')
  return { sold, held, open: s.capacity - held - sold }
}
function conflict(state, date, t) {
  return state.busy.find(
    (b) => b.date === date && t.start < b.end && t.start + duration > b.start,
  )
}
function validate(t) {
  const valid = (x, min, max) => Number.isInteger(x) && x >= min && x <= max
  if (
    !valid(t.start, 360, 1260) ||
    !valid(t.price, 1, 999) ||
    !valid(t.capacity, 1, 16) ||
    !['Studio A', 'West Field'].includes(t.place)
  )
    throw Error('Check start time, price, location and capacity.')
}
const keys = ['start', 'price', 'capacity', 'place']
export function preview(state, date, draft, scope) {
  validate(draft)
  find(state, date)
  if (!['one', 'future'].includes(scope)) throw Error('Invalid scope.')
  const start = dates.indexOf(date)
  return state.sessions
    .filter(
      (s) =>
        s.date === date ||
        (scope === 'future' && dates.indexOf(s.date) > start),
    )
    .map((s) => {
      const { sold, held } = inventory(state, s),
        busy = conflict(state, s.date, draft)
      let reason = ''
      if (dates.indexOf(s.date) < state.week) reason = 'Past class'
      else if (sold) reason = 'Booked · keep original'
      else if (held) reason = 'Checkout in progress'
      else if (busy) reason = busy.label + ' overlaps'
      else if (!s.closed && keys.every((k) => draft[k] === s[k]))
        reason = 'Already matches'
      return { date: s.date, reason, move: !reason, version: s.version }
    })
}
function log(state, message) {
  state.changes.unshift(message)
  return state
}
export function change(state, date, draft, scope, prior) {
  const result = preview(state, date, draft, scope)
  if (JSON.stringify(result) !== JSON.stringify(prior))
    throw Error('Availability changed. Review the dates again.')
  const next = structuredClone(state)
  const terms = Object.fromEntries(keys.map((k) => [k, draft[k]]))
  if (scope === 'future') next.template = terms
  let count = 0
  for (const item of result)
    if (item.move) {
      const session = find(next, item.date)
      Object.assign(session, terms, {
        closed: false,
        version: session.version + 1,
      })
      count++
    }
  return log(
    next,
    count +
      ' dates updated from ' +
      date +
      (scope === 'future' ? '. Weekly defaults saved.' : '.'),
  )
}
// Publishing an already-posted week must not overwrite a one-off change.
export function publish(state) {
  const next = structuredClone(state)
  for (const date of dates.slice(next.week, next.week + 4)) {
    if (!next.sessions.some((s) => s.date === date)) {
      const closed = Boolean(conflict(next, date, next.template))
      next.sessions.push({
        ...next.template,
        date,
        version: 1,
        booked: 0,
        closed,
      })
      if (closed) log(next, date + ' blocked by a private lesson.')
    }
  }
  return next
}
export function advance(state, minutes) {
  if (!Number.isInteger(minutes) || minutes < 1)
    throw Error('Invalid time step.')
  const next = structuredClone(state)
  next.now += minutes
  for (const o of next.orders)
    if (o.status === 'held' && o.expires <= next.now) {
      o.status = 'expired'
      log(next, o.date + ' · hold expired, ' + o.qty + ' spots released.')
    }
  return next
}
export function nextWeek(state) {
  if (state.week >= dates.length - 4) throw Error('End of sample season.')
  const next = advance(state, 7 * 24 * 60)
  next.week++
  return log(publish(next), 'Booking window moved forward one week.')
}
export function quote(state, date, qty) {
  const s = find(state, date)
  if (
    s.closed ||
    dates.indexOf(date) < state.week ||
    dates.indexOf(date) >= state.week + 4
  )
    throw Error('Outside the booking window.')
  if (
    !Number.isInteger(qty) ||
    qty < 1 ||
    qty > 4 ||
    inventory(state, s).open < qty
  )
    throw Error('Not enough spots for that group.')
  return {
    date,
    qty,
    version: s.version,
    price: s.price,
    start: s.start,
    place: s.place,
  }
}
export function hold(state, q) {
  const current = quote(state, q.date, q.qty)
  if (['version', 'price', 'start', 'place'].some((k) => current[k] !== q[k]))
    throw Error('Class terms changed. Review the new quote first.')
  const next = structuredClone(state)
  next.orders.push({
    ...current,
    id: next.next++,
    status: 'held',
    expires: state.now + 5,
  })
  return log(next, q.date + ' · holding ' + q.qty + ' for five minutes.')
}
export function resolve(state, id, action) {
  const next = structuredClone(state)
  const o = next.orders.find((item) => item.id === id)
  if (!o || !['paid', 'cancelled'].includes(action))
    throw Error('Unknown order or action.')
  if (o.status === action) return state
  if (o.status !== 'held' && !(o.status === 'paid' && action === 'cancelled'))
    throw Error('This order is no longer open.')
  o.status = action
  return log(
    next,
    o.date +
      ' · ' +
      (action === 'paid'
        ? 'confirmed for $' + o.qty * o.price
        : 'released ' + o.qty + ' spots') +
      '.',
  )
}
