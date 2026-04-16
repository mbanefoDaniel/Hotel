/* ============================================
   GRAND LUXE — Booking Engine (RoomRaccoon-style)
   ============================================ */

(function () {
  'use strict';

  const API = '/api';
  let selectedRoom = null;
  let rooms = [];

  // --- Step Navigation ---
  const steps = document.querySelectorAll('.booking-step');
  const panels = document.querySelectorAll('.booking-panel');
  let currentStep = 1;

  function goToStep(n) {
    currentStep = n;
    steps.forEach(s => {
      const sn = parseInt(s.dataset.step);
      s.classList.toggle('active', sn === n);
      s.classList.toggle('completed', sn < n);
    });
    panels.forEach(p => {
      p.classList.toggle('active', parseInt(p.dataset.step) === n);
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  steps.forEach(s => {
    s.addEventListener('click', () => {
      const target = parseInt(s.dataset.step);
      if (target < currentStep) goToStep(target);
    });
  });

  // --- Date & Guest Inputs ---
  const checkInInput = document.getElementById('bookCheckIn');
  const checkOutInput = document.getElementById('bookCheckOut');
  const guestsInput = document.getElementById('bookGuests');
  const nightsDisplay = document.getElementById('nightsDisplay');

  const today = new Date();
  const todayStr = today.toISOString().split('T')[0];
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().split('T')[0];

  checkInInput.min = todayStr;
  checkInInput.value = todayStr;
  checkOutInput.min = tomorrowStr;
  checkOutInput.value = tomorrowStr;

  function getNights() {
    const cin = new Date(checkInInput.value);
    const cout = new Date(checkOutInput.value);
    return Math.max(1, Math.ceil((cout - cin) / (1000 * 60 * 60 * 24)));
  }

  function updateNightsDisplay() {
    const n = getNights();
    nightsDisplay.textContent = n + ' Night' + (n > 1 ? 's' : '');
  }

  checkInInput.addEventListener('change', () => {
    const cin = new Date(checkInInput.value);
    cin.setDate(cin.getDate() + 1);
    checkOutInput.min = cin.toISOString().split('T')[0];
    if (new Date(checkOutInput.value) <= new Date(checkInInput.value)) {
      checkOutInput.value = cin.toISOString().split('T')[0];
    }
    updateNightsDisplay();
    updateSummary();
    if (rooms.length) renderRooms();
  });

  checkOutInput.addEventListener('change', () => {
    updateNightsDisplay();
    updateSummary();
    if (rooms.length) renderRooms();
  });

  updateNightsDisplay();

  // --- Load Rooms ---
  async function fetchRooms() {
    try {
      const res = await fetch(API + '/rooms');
      const data = await res.json();
      rooms = data.rooms || [];
      renderRooms();
    } catch (err) {
      console.error('Failed to load rooms:', err);
      document.getElementById('roomsList').innerHTML =
        '<p class="booking-empty">Unable to load rooms. Please try again later.</p>';
    }
  }

  function renderRooms() {
    const container = document.getElementById('roomsList');
    const nights = getNights();

    if (rooms.length === 0) {
      container.innerHTML = '<p class="booking-empty">No rooms available at the moment.</p>';
      return;
    }

    const isSelected = (r) => selectedRoom && String(selectedRoom._id) === String(r._id);

    container.innerHTML = rooms.filter(r => r.available !== false).map(r => `
      <div class="booking-room-card ${isSelected(r) ? 'selected' : ''}" data-room-id="${r._id}">
        <div class="booking-room-card__image">
          <img src="${r.image}" alt="${r.name}" loading="lazy">
          <span class="booking-room-card__category">${r.category}</span>
        </div>
        <div class="booking-room-card__content">
          <h3 class="booking-room-card__title">${r.name}</h3>
          <p class="booking-room-card__desc">${r.description || ''}</p>
          <div class="booking-room-card__details">
            <span>📐 ${r.size}</span>
            <span>🛏 ${r.bed}</span>
            <span>🏙 ${r.view}</span>
          </div>
          <div class="booking-room-card__amenities">
            ${(r.amenities || []).slice(0, 5).map(a => `<span class="booking-room-card__amenity">${a}</span>`).join('')}
          </div>
        </div>
        <div class="booking-room-card__sidebar">
          <div class="booking-room-card__pricing">
            <span class="booking-room-card__price">$${r.price}</span>
            <span class="booking-room-card__unit">per night</span>
          </div>
          <div class="booking-room-card__total-wrap">
            <span class="booking-room-card__total-label">${nights} night${nights > 1 ? 's' : ''} total</span>
            <span class="booking-room-card__total-price">$${(r.price * nights).toLocaleString()}</span>
          </div>
          <button class="booking-room-card__select ${isSelected(r) ? 'selected' : ''}" data-room-id="${r._id}">
            ${isSelected(r) ? '✓ Selected' : 'Select Room'}
          </button>
        </div>
      </div>
    `).join('');

    // Bind select buttons
    container.querySelectorAll('.booking-room-card__select').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        selectAndAdvance(btn.dataset.roomId);
      });
    });

    // Click whole card to select
    container.querySelectorAll('.booking-room-card').forEach(card => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('.booking-room-card__select')) return;
        selectAndAdvance(card.dataset.roomId);
      });
    });
  }

  function selectAndAdvance(roomId) {
    selectedRoom = rooms.find(r => String(r._id) === String(roomId));
    renderRooms();
    updateSummary();
    document.getElementById('toStep2').disabled = false;

    // Auto-advance to step 2 after a brief moment
    setTimeout(() => {
      fillSelectedRoomCard();
      goToStep(2);
    }, 600);
  }

  // --- Continue to Step 2 ---
  document.getElementById('toStep2').addEventListener('click', () => {
    if (!selectedRoom) return;
    fillSelectedRoomCard();
    goToStep(2);
  });

  document.getElementById('backToStep1').addEventListener('click', () => goToStep(1));

  function fillSelectedRoomCard() {
    const card = document.getElementById('selectedRoomCard');
    const nights = getNights();
    card.style.display = 'flex';
    document.getElementById('selectedRoomImg').style.backgroundImage = `url(${selectedRoom.image})`;
    document.getElementById('selectedRoomName').textContent = selectedRoom.name;
    document.getElementById('selectedRoomDates').textContent = formatDateShort(checkInInput.value) + ' → ' + formatDateShort(checkOutInput.value);
    document.getElementById('selectedRoomNights').textContent = nights + ' night' + (nights > 1 ? 's' : '');
    document.getElementById('selectedRoomGuests').textContent = guestsInput.value + ' guest' + (parseInt(guestsInput.value) > 1 ? 's' : '');
    document.getElementById('selectedRoomTotal').textContent = '$' + (selectedRoom.price * nights).toLocaleString();
  }

  // --- Summary Bar ---
  function updateSummary() {
    const bar = document.getElementById('summaryBar');
    if (!selectedRoom) {
      bar.style.display = 'none';
      return;
    }
    bar.style.display = 'flex';
    const nights = getNights();
    document.getElementById('summaryRoom').textContent = selectedRoom.name;
    document.getElementById('summaryDates').textContent = formatDateShort(checkInInput.value) + ' → ' + formatDateShort(checkOutInput.value);
    document.getElementById('summaryNights').textContent = nights + ' night' + (nights > 1 ? 's' : '');
    document.getElementById('summaryTotal').textContent = '$' + (selectedRoom.price * nights).toLocaleString();
  }

  function formatDateShort(dateStr) {
    const str = String(dateStr).split('T')[0];
    const [y, m, d] = str.split('-');
    const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    return months[parseInt(m) - 1] + ' ' + parseInt(d);
  }

  // --- Submit Booking ---
  document.getElementById('bookingForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const submitBtn = document.getElementById('submitBooking');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Processing...';

    const nights = getNights();
    const body = {
      room_type: selectedRoom.type,
      room_name: selectedRoom.name,
      check_in: checkInInput.value,
      check_out: checkOutInput.value,
      guests: parseInt(guestsInput.value),
      guest_name: document.getElementById('guestName').value,
      guest_email: document.getElementById('guestEmail').value,
      guest_phone: document.getElementById('guestPhone').value,
      special_requests: document.getElementById('guestRequests').value,
      price_per_night: selectedRoom.price
    };

    try {
      const res = await fetch(API + '/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });

      const data = await res.json();

      if (data.booking) {
        showConfirmation(data.booking);
        goToStep(3);
        document.getElementById('summaryBar').style.display = 'none';
      } else {
        alert(data.error || 'Booking failed. Please try again.');
        submitBtn.disabled = false;
        submitBtn.textContent = 'Complete Reservation';
      }
    } catch (err) {
      console.error('Booking error:', err);
      alert('Something went wrong. Please try again.');
      submitBtn.disabled = false;
      submitBtn.textContent = 'Complete Reservation';
    }
  });

  function showConfirmation(booking) {
    document.getElementById('confCode').textContent = booking.confirmation_code;
    document.getElementById('confRoom').textContent = booking.room_name || selectedRoom.name;
    document.getElementById('confCheckIn').textContent = formatDateShort(checkInInput.value);
    document.getElementById('confCheckOut').textContent = formatDateShort(checkOutInput.value);
    document.getElementById('confNights').textContent = booking.nights + ' night' + (booking.nights > 1 ? 's' : '');
    document.getElementById('confGuests').textContent = booking.guests;
    document.getElementById('confTotal').textContent = '$' + (booking.total_price || 0).toLocaleString();
  }

  // --- Print & New ---
  document.getElementById('printConfirmation').addEventListener('click', () => window.print());
  document.getElementById('newBooking').addEventListener('click', () => {
    selectedRoom = null;
    document.getElementById('bookingForm').reset();
    document.getElementById('toStep2').disabled = true;
    goToStep(1);
    updateSummary();
  });

  // --- URL Preselect ---
  const params = new URLSearchParams(window.location.search);
  const preselectRoom = params.get('room');
  const paramCheckIn = params.get('checkIn');
  const paramCheckOut = params.get('checkOut');

  if (paramCheckIn) checkInInput.value = paramCheckIn;
  if (paramCheckOut) checkOutInput.value = paramCheckOut;
  if (paramCheckIn || paramCheckOut) updateNightsDisplay();

  async function init() {
    await fetchRooms();
    if (preselectRoom) {
      const match = rooms.find(r => r.type === preselectRoom);
      if (match) {
        selectedRoom = match;
        renderRooms();
        updateSummary();
        document.getElementById('toStep2').disabled = false;
      }
    }
  }

  init();
})();
