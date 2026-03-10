'use strict';

const PRICING = {
  'AC':     { 'Deluxe': 3500, 'Non-Deluxe': 2200 },
  'Non-AC': { 'Deluxe': 2400, 'Non-Deluxe': 1500 },
};

let bookings = [];
let bookingCounter = 0;

const fields = {
  customer: document.getElementById('customer'),
  phone:    document.getElementById('phone'),
  area:     document.getElementById('area'),
  hotel:    document.getElementById('hotel'),
  ac:       document.getElementById('ac'),
  room:     document.getElementById('room'),
  days:     document.getElementById('days'),
};

const bookingList    = document.getElementById('bookingList');
const countDisplay   = document.getElementById('countDisplay');
const pricePreview   = document.getElementById('pricePreview');
const previewAmount  = document.getElementById('previewAmount');
const priceBreakdown = document.getElementById('priceBreakdown');
const emptyState     = document.getElementById('emptyState');
const statsBar       = document.getElementById('statsBar');
const toast          = document.getElementById('toast');
const toastTitle     = document.getElementById('toastTitle');
const toastMsg       = document.getElementById('toastMsg');

let toastTimer = null;

function calcPrice(ac, room, days) {
  if (!ac || !room || !days || days < 1) return 0;
  const ratePerNight = (PRICING[ac] && PRICING[ac][room]) ? PRICING[ac][room] : 0;
  return ratePerNight * parseInt(days, 10);
}

function formatINR(amount) {
  return '₹' + amount.toLocaleString('en-IN');
}

function updatePreview() {
  const ac   = fields.ac.value;
  const room = fields.room.value;
  const days = parseInt(fields.days.value, 10);
  const total = calcPrice(ac, room, days);

  if (total > 0) {
    const rate = PRICING[ac][room];
    previewAmount.textContent  = formatINR(total);
    priceBreakdown.textContent = `${formatINR(rate)} / night × ${days} night${days > 1 ? 's' : ''}`;
    pricePreview.classList.remove('hidden');
  } else {
    pricePreview.classList.add('hidden');
  }
}

['ac', 'room', 'days'].forEach(key => {
  fields[key].addEventListener('change', updatePreview);
  fields[key].addEventListener('input',  updatePreview);
});

function validate() {
  let valid = true;

  Object.values(fields).forEach(el => el.classList.remove('error'));

  const checks = [
    { el: fields.customer, test: v => v.trim().length >= 2 },
    { el: fields.phone,    test: v => /^\+?[\d\s\-]{7,15}$/.test(v.trim()) },
    { el: fields.area,     test: v => v !== '' },
    { el: fields.hotel,    test: v => v !== '' },
    { el: fields.ac,       test: v => v !== '' },
    { el: fields.room,     test: v => v !== '' },
    { el: fields.days,     test: v => parseInt(v, 10) >= 1 },
  ];

  checks.forEach(({ el, test }) => {
    if (!test(el.value)) {
      el.classList.add('error');
      valid = false;
    }
  });

  return valid;
}

function showToast(title, message, isError = false) {
  if (toastTimer) clearTimeout(toastTimer);
  toastTitle.textContent = title;
  toastMsg.textContent   = message;
  toast.classList.toggle('error', isError);
  toast.classList.add('show');
  toastTimer = setTimeout(() => toast.classList.remove('show'), 3500);
}

function renderTable() {
  bookingList.innerHTML = '';

  if (bookings.length === 0) {
    emptyState.classList.remove('hidden');
    statsBar.style.display = 'none';
    countDisplay.textContent = '0';
    return;
  }

  emptyState.classList.add('hidden');
  statsBar.style.display = 'flex';
  countDisplay.textContent = bookings.length;

  bookings.forEach((b, index) => {
    const tr = document.createElement('tr');
    tr.classList.add('new-row');

    const acBadge   = b.ac === 'AC' ? 'badge-ac' : 'badge-nonac';
    const acLabel   = b.ac === 'AC' ? 'AC' : 'Non-AC';
    const roomBadge = b.room === 'Deluxe' ? 'badge-deluxe' : 'badge-standard';
    const roomLabel = b.room === 'Deluxe' ? 'Deluxe' : 'Standard';

    tr.innerHTML = `
      <td class="td-index">${String(index + 1).padStart(2, '0')}</td>
      <td class="td-name">${escapeHTML(b.customer)}</td>
      <td class="td-phone">${escapeHTML(b.phone)}</td>
      <td>${escapeHTML(b.area)}</td>
      <td>${escapeHTML(b.hotel)}</td>
      <td><span class="badge ${acBadge}">${acLabel}</span></td>
      <td><span class="badge ${roomBadge}">${roomLabel}</span></td>
      <td>${b.days}</td>
      <td class="td-price">${formatINR(b.total)}</td>
      <td><button class="btn-delete" onclick="deleteBooking(${b.id})">Remove</button></td>
    `;

    bookingList.appendChild(tr);
  });

  updateStats();
}

function updateStats() {
  const totalRevenue = bookings.reduce((sum, b) => sum + b.total, 0);
  const totalNights  = bookings.reduce((sum, b) => sum + parseInt(b.days, 10), 0);
  const avgBooking   = bookings.length ? Math.round(totalRevenue / bookings.length) : 0;

  document.getElementById('statTotal').textContent   = bookings.length;
  document.getElementById('statRevenue').textContent = formatINR(totalRevenue);
  document.getElementById('statNights').textContent  = totalNights;
  document.getElementById('statAvg').textContent     = formatINR(avgBooking);
}

function bookRoom() {
  if (!validate()) {
    showToast('Incomplete Form', 'Please fill in all required fields correctly.', true);
    return;
  }

  const days  = parseInt(fields.days.value, 10);
  const ac    = fields.ac.value;
  const room  = fields.room.value;
  const total = calcPrice(ac, room, days);

  bookingCounter++;

  const booking = {
    id:       bookingCounter,
    customer: fields.customer.value.trim(),
    phone:    fields.phone.value.trim(),
    area:     fields.area.value,
    hotel:    fields.hotel.value,
    ac,
    room,
    days,
    total,
  };

  bookings.push(booking);
  renderTable();
  resetForm();

  showToast(
    'Reservation Confirmed',
    `${booking.customer} — ${booking.hotel} for ${days} night${days > 1 ? 's' : ''}. Total: ${formatINR(total)}`
  );
}

function deleteBooking(id) {
  const index = bookings.findIndex(b => b.id === id);
  if (index === -1) return;

  const name = bookings[index].customer;
  bookings.splice(index, 1);
  renderTable();
  showToast('Removed', `Booking for ${name} has been cancelled.`, true);
}

function resetForm() {
  Object.values(fields).forEach(el => {
    el.value = '';
    el.classList.remove('error');
  });
  pricePreview.classList.add('hidden');
}

function escapeHTML(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

renderTable();


// =============================
// AUTO HOTEL LIST BY AREA
// =============================

const areaHotels = {

  "City Center": [
    {name:"Grand Palace Hotel", price:3500},
    {name:"Royal Residency", price:2800},
    {name:"Central Park Hotel", price:2400}
  ],

  "Railway Station":[
    {name:"Sunrise Inn", price:1800},
    {name:"Metro Lodge", price:1500},
    {name:"Station Comfort Stay", price:1300}
  ],

  "Airport Area":[
    {name:"Skyline Hotel", price:4200},
    {name:"Airport Residency", price:3600},
    {name:"Fly Inn Hotel", price:3000}
  ],

  "Beach Road":[
    {name:"Lake View Hotel", price:3200},
    {name:"Sea Breeze Resort", price:4500},
    {name:"Ocean Pearl Hotel", price:3800}
  ]

};

fields.area.addEventListener("change", function(){

  const selectedArea = this.value;
  const hotelSelect = fields.hotel;

  hotelSelect.innerHTML = '<option value="">Select Hotel</option>';

  if(!areaHotels[selectedArea]) return;

  const sortedHotels = areaHotels[selectedArea].sort((a,b)=>a.price-b.price);

  sortedHotels.forEach(hotel=>{
    const option=document.createElement("option");
    option.value=hotel.name;
    option.textContent=hotel.name + " (₹" + hotel.price + ")";
    hotelSelect.appendChild(option);
  });

});