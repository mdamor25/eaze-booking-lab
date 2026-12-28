import {
  initial,
  preview,
  change,
  advance,
  nextWeek,
  quote,
  hold,
  resolve,
  inventory,
  find,
  dates,
} from './schedule.mjs'
const $ = (id) => document.getElementById(id)
const clock = (m) =>
  ((Math.floor(m / 60) + 11) % 12) +
  1 +
  ':' +
  String(m % 60).padStart(2, '0') +
  (m >= 720 ? ' PM' : ' AM')
for (let m = 360; m <= 1260; m += 30) $('time').add(new Option(clock(m), m))
let state, selected, offer, plan, timeout
function notify(message) {
  clearTimeout(timeout)
  $('status').textContent = message
  timeout = setTimeout(() => ($('status').textContent = ''), 4900)
}
function choose(date, suggest = false) {
  selected = date
  const s = find(state, date)
  $('edit').textContent = 'Edit ' + date
  $('time').value = suggest ? 1080 : s.start
  for (const k of ['place', 'price', 'capacity']) $(k).value = s[k]
  $('scope').value = 'future'
  offer = null
  render()
}
function reset() {
  state = initial()
  $('qty').value = 1
  choose('Mar 2', true)
  notify('')
}
function draft() {
  return {
    price: Number($('price').value),
    capacity: Number($('capacity').value),
    start: Number($('time').value),
    place: $('place').value,
  }
}
function review() {
  const terms = draft(),
    scope = $('scope').value
  $('apply').disabled = true
  try {
    plan = preview(state, selected, terms, scope)
    const changes = plan.filter((p) => p.move)
    const defaults =
      scope === 'future' &&
      Object.keys(terms).some((k) => terms[k] !== state.template[k])
    $('review').innerHTML = plan
      .map(
        (p) =>
          '<div class="line ' +
          (p.move ? 'go' : '') +
          '"><b>' +
          p.date +
          '</b><span>' +
          (p.reason ||
            clock(terms.start) +
              ' · $' +
              terms.price +
              ' · ' +
              terms.capacity +
              ' spots · ' +
              terms.place) +
          '</span></div>',
      )
      .join('')
    $('apply').disabled = !changes.length && !defaults
    $('apply').textContent = changes.length
      ? 'Update ' + changes.length + (changes.length === 1 ? ' date' : ' dates')
      : defaults
        ? 'Save weekly defaults'
        : 'No changes'
    if (scope === 'future')
      $('review').insertAdjacentHTML(
        'beforeend',
        '<p class="hint">New weeks will use ' +
          clock(terms.start) +
          ' at ' +
          terms.place +
          ', $' +
          terms.price +
          ' per person, ' +
          terms.capacity +
          ' spots.</p>',
      )
  } catch (err) {
    $('review').textContent = err.message
  }
}
function render() {
  const window = dates.slice(state.week, state.week + 4)
  const rows = state.sessions.slice(state.week)
  $('window').textContent = window[0] + ' – ' + window.at(-1)
  const totals = { sold: 0, held: 0, left: 0 }
  $('rows').innerHTML = rows
    .map((s) => {
      const { sold, held, open } = inventory(state, s)
      const live = window.includes(s.date) && !s.closed
      if (live) {
        totals.sold += sold
        totals.held += held
        totals.left += open
      }
      const meter =
        '<i class="booked"></i>'.repeat(sold) +
        '<i class="pending"></i>'.repeat(held) +
        '<i></i>'.repeat(open)
      const status = !live
        ? s.closed
          ? 'Blocked'
          : 'Outside window'
        : held
          ? held + ' held'
          : sold
            ? sold + ' booked'
            : 'Open'
      return (
        '<button class="session ' +
        (!live ? 'muted' : '') +
        '" data-date="' +
        s.date +
        '" aria-pressed="' +
        (s.date === selected) +
        '"><b>' +
        s.date +
        '</b><span>' +
        clock(s.start) +
        '<small>' +
        s.place +
        '</small></span><span class="spots"><span class="meter">' +
        meter +
        '</span><small>' +
        status +
        ' · ' +
        open +
        ' left</small></span><b>$' +
        s.price +
        '</b></button>'
      )
    })
    .join('')
  for (const k in totals) $(k).textContent = totals[k]
  $('week').disabled = state.week === dates.length - 4
  const s = find(state, selected)
  $('terms').textContent =
    selected +
    ' · ' +
    clock(s.start) +
    ' · ' +
    s.place +
    ' · $' +
    s.price +
    ' per person'
  $('quote').disabled = !window.includes(selected) || s.closed
  $('hold').disabled = !offer
  $('offer').textContent = offer
    ? 'Quoted $' +
      offer.qty * offer.price +
      ' for ' +
      offer.qty +
      ' at ' +
      clock(offer.start) +
      ', ' +
      offer.place +
      '. ' +
      (offer.version !== s.version
        ? 'The owner changed this class. Get a fresh quote.'
        : 'A hold lasts five simulated minutes.')
    : $('quote').disabled
      ? 'This class is not taking bookings.'
      : 'Get a quote, then try changing the price before you hold the spots.'
  $('orders').innerHTML = state.orders
    .filter((o) => ['paid', 'held'].includes(o.status))
    .map(
      (o) =>
        '<div class="order row"><span>' +
        o.date +
        ' · ' +
        o.qty +
        ' × $' +
        o.price +
        '<small>' +
        (o.status === 'paid'
          ? 'Confirmed'
          : o.expires - state.now + ' min left') +
        '</small></span><div>' +
        (o.status === 'held'
          ? '<button data-pay="' + o.id + '">Confirm</button>'
          : '') +
        ' <button data-cancel="' +
        o.id +
        '">Cancel</button></div></div>',
    )
    .join('')
  $('log').innerHTML =
    state.changes
      .slice(0, 6)
      .map((m) => '<p>' + m + '</p>')
      .join('') ||
    '<p>Avery has a private lesson on Mar 23 from 6 to 7 PM. The editor starts with a proposed move from 5 to 6 PM.</p>'
  review()
}
function run(action) {
  try {
    action()
    notify(state.changes[0] || '')
    render()
  } catch (e) {
    notify(e.message)
    render()
  }
}
$('rows').onclick = (e) => {
  const b = e.target.closest('button')
  if (b) {
    choose(b.dataset.date)
    $('rows')
      .querySelector('[aria-pressed=true]')
      .focus({ preventScroll: true })
  }
}
$('settings').oninput = review
$('settings').onsubmit = (e) => {
  e.preventDefault()
  run(() => {
    state = change(state, selected, draft(), $('scope').value, plan)
  })
}
$('tick').onclick = () =>
  run(() => {
    state = advance(state, 5)
    state.changes.unshift('Clock advanced five minutes.')
  })
$('week').onclick = () =>
  run(() => {
    state = nextWeek(state)
    choose(dates[state.week])
  })
$('reset').onclick = reset
$('revert').onclick = () => choose(selected)
$('qty').onchange = () => {
  offer = null
  render()
}
$('quote').onclick = () => {
  offer = null
  try {
    offer = quote(state, selected, Number($('qty').value))
    notify('')
  } catch (e) {
    notify(e.message)
  }
  render()
}
$('hold').onclick = () =>
  run(() => {
    state = hold(state, offer)
    offer = null
  })
$('orders').onclick = (e) => {
  const { pay, cancel } = e.target.dataset
  if (pay !== undefined || cancel !== undefined)
    run(() => {
      state = resolve(
        state,
        Number(pay ?? cancel),
        pay !== undefined ? 'paid' : 'cancelled',
      )
    })
}
reset()
