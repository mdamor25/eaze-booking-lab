import { cancel, capacity, dateOf, days, hours, maxGuests, nearestTime, preview, reserve, seatsLeft, weeks } from './schedule.mjs';

const byId = id => document.getElementById(id);
const initial = { week: 0, day: 1, time: 2, guests: 1, weekly: true };
let current = { ...initial };
let bookings = [];

function hourLabel(index) {
  const hour = hours[index];
  return (hour % 12 || 12) + ':00 ' + (hour < 12 ? 'AM' : 'PM');
}

function dateLabel(slot) {
  return days[slot.day] + ', Mar ' + dateOf(slot);
}

function plural(count, unit) {
  return count + ' ' + unit + (count === 1 ? '' : 's');
}

function node(tag, text, className) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function sessionButton(slot) {
  const seats = seatsLeft(bookings, slot);
  const selected = slot.day === current.day && slot.time === current.time;
  const label = seats === 0 ? 'Full' : seats + ' left';
  const button = node('button', label, 'session');
  button.setAttribute('aria-label', [dateLabel(slot), hourLabel(slot.time), label].join(' · '));
  button.setAttribute('aria-pressed', selected);
  button.disabled = seats === 0;
  if (seats <= 2) button.classList.add('low');
  const meter = node('span', undefined, 'meter');
  for (let i = 0; i < capacity; i++) meter.append(node('i', undefined, i < seats ? 'free' : ''));
  button.append(meter);
  button.onclick = () => {
    current.day = slot.day;
    current.time = slot.time;
    render();
    byId('grid').querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
  };
  return button;
}

function renderGrid() {
  const { week } = current;
  byId('week').textContent = 'Week ' + (week + 1) + ' of ' + weeks;
  byId('prev').disabled = week === 0;
  byId('next').disabled = week === weeks - 1;
  const grid = byId('grid');
  grid.replaceChildren(node('span'));
  days.forEach((name, day) => {
    const label = node('div', name, 'day');
    label.append(node('strong', dateOf({ day, week })));
    grid.append(label);
  });
  hours.forEach((hour, time) => {
    const [clock, period] = hourLabel(time).split(' ');
    const label = node('div', clock, 'time');
    label.append(node('span', period));
    grid.append(label);
    days.forEach((_, day) => grid.append(sessionButton({ day, week, time })));
  });
}

function renderSelection() {
  const { day, time, guests, weekly, week } = current;
  const { slots, fits } = preview(bookings, current);
  const series = weekly && slots.length > 1;
  const weekdays = ['Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays'];
  const heading = series ? weekdays[day] : dateLabel(current);
  byId('selection').textContent = heading + ' · ' + hourLabel(time);
  byId('guests').value = guests;
  byId('minus').disabled = guests === 1;
  byId('plus').disabled = guests === maxGuests;
  byId('once').setAttribute('aria-pressed', !series);
  byId('weekly').setAttribute('aria-pressed', series);
  byId('weekly').disabled = week === weeks - 1;
  const summary = byId('summary');
  summary.replaceChildren();
  const subtitle = series ? 'Weekly through Mar ' + dateOf(slots.at(-1)) : 'One session';
  summary.append(node('p', subtitle, 'subheading'));
  for (const slot of slots) {
    const line = node('div', undefined, 'slot' + (slot.fits ? '' : ' conflict'));
    const availability = slot.available ? slot.available + ' left' : 'Full';
    line.append(node('span', dateLabel(slot)), node('span', availability));
    summary.append(line);
  }
  const action = byId('confirm');
  action.disabled = !fits;
  action.textContent = fits ? 'Book ' + plural(slots.length, 'session') : 'Choose another time';
  if (!fits) {
    const alternative = nearestTime(bookings, current);
    const conflicts = slots.filter(slot => !slot.fits);
    const reason = conflicts.length === 1
      ? 'Too few spots on Mar ' + dateOf(conflicts[0]) + '.'
      : 'Too few spots on ' + conflicts.length + ' dates.';
    summary.append(node('p', reason, 'warning'));
    if (alternative !== undefined) {
      const suggestion = node('button', 'Switch to ' + hourLabel(alternative) + ' instead', 'suggestion');
      suggestion.onclick = () => {
        current.time = alternative;
        render();
        action.focus({ preventScroll: true });
      };
      summary.append(suggestion);
    }
  }
}

function render() {
  renderGrid();
  renderSelection();
  byId('count').textContent = bookings.length;
  byId('tip').hidden = bookings.length > 0 || current.time !== initial.time ||
    current.day !== initial.day || current.week !== 0 || current.guests !== 1 || !current.weekly;
}

const dialog = document.querySelector('dialog');

function showBookings(message) {
  byId('notice').textContent = message;
  const list = byId('reservations');
  list.replaceChildren();
  if (bookings.length === 0) list.append(node('p', 'Your schedule is clear.'));
  bookings.forEach(({ guests, slots }, index) => {
    const item = node('article');
    const heading = hourLabel(slots[0].time) + ' · ' + plural(guests, 'guest') + ' · ' + plural(slots.length, 'session');
    const remove = node('button', 'Cancel booking', 'cancel');
    remove.setAttribute('aria-label', 'Cancel booking ' + (index + 1) + ', ' + dateLabel(slots[0]));
    remove.onclick = () => {
      bookings = cancel(bookings, index);
      render();
      showBookings('Booking canceled. All spots have been returned.');
      byId('done').focus();
    };
    item.append(node('strong', heading), node('p', slots.map(dateLabel).join(' · ')), remove);
    list.append(item);
  });
  if (!dialog.open) dialog.showModal();
}

function switchWeek(delta) {
  current.week += delta;
  if (current.week === weeks - 1) current.weekly = false;
  render();
}

byId('prev').onclick = () => switchWeek(-1);
byId('next').onclick = () => switchWeek(1);
byId('plus').onclick = () => { current.guests++; render(); };
byId('minus').onclick = () => { current.guests--; render(); };
byId('once').onclick = () => { current.weekly = false; render(); };
byId('weekly').onclick = () => { current.weekly = true; render(); };
byId('bookings').onclick = () => showBookings('These bookings last until you reset or reload the demo.');
byId('close').onclick = byId('done').onclick = () => dialog.close();
byId('confirm').onclick = () => {
  const updated = reserve(bookings, current);
  if (updated === bookings) return render();
  bookings = updated;
  render();
  showBookings('Booked in this demo. Your spots are reserved on every selected date.');
};
byId('reset').onclick = () => {
  bookings = [];
  current = { ...initial };
  render();
};

render();
