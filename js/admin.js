/* ============================================
   GRAND LUXE — Admin Dashboard JavaScript
   ============================================ */

(function () {
  'use strict';

  const API = '/api';
  const token = localStorage.getItem('gl_admin_token');

  // Auth check
  if (!token) {
    window.location.href = 'login.html';
    return;
  }

  const headers = {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer ' + token
  };

  // Set admin name
  const user = JSON.parse(localStorage.getItem('gl_admin_user') || '{}');
  const adminNameEl = document.getElementById('adminName');
  if (adminNameEl) adminNameEl.textContent = user.name || user.email || 'Admin';

  // Set current date
  const dateEl = document.getElementById('currentDate');
  if (dateEl) {
    dateEl.textContent = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  }

  // Set welcome name
  const welcomeTitle = document.querySelector('.admin-welcome__title');
  if (welcomeTitle) {
    const firstName = (user.name || 'Admin').split(' ')[0];
    welcomeTitle.textContent = 'Welcome back, ' + firstName;
  }

  // --- Sidebar Navigation ---
  const sidebarLinks = document.querySelectorAll('.admin-sidebar__link[data-section]');
  const sections = document.querySelectorAll('.admin-section');
  const pageTitle = document.getElementById('pageTitle');
  let activeSection = 'dashboard';

  function showSection(sectionId) {
    activeSection = sectionId;
    sections.forEach(s => s.classList.remove('active'));
    sidebarLinks.forEach(l => l.classList.remove('active'));

    const target = document.getElementById('section-' + sectionId);
    const link = document.querySelector(`.admin-sidebar__link[data-section="${sectionId}"]`);
    if (target) target.classList.add('active');
    if (link) link.classList.add('active');
    if (pageTitle) pageTitle.textContent = sectionId.charAt(0).toUpperCase() + sectionId.slice(1);

    // Load section data
    switch (sectionId) {
      case 'dashboard': loadDashboard(); break;
      case 'bookings': loadBookings(); break;
      case 'rooms': loadRooms(); break;
      case 'dining': loadDining(); break;
      case 'gift-cards': loadGiftCards(); break;
      case 'messages': loadMessages(); break;
      case 'newsletter': loadNewsletter(); break;
    }
  }

  sidebarLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      showSection(link.dataset.section);
    });
  });

  // Goto links
  document.querySelectorAll('[data-goto]').forEach(el => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      showSection(el.dataset.goto);
    });
  });

  // Sidebar toggle (mobile)
  const sidebarToggle = document.getElementById('sidebarToggle');
  const sidebar = document.getElementById('adminSidebar');
  const sidebarOverlay = document.getElementById('sidebarOverlay');
  const sidebarClose = document.getElementById('sidebarClose');

  function openSidebar() {
    sidebar.classList.add('open');
    sidebarOverlay.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeSidebar() {
    sidebar.classList.remove('open');
    sidebarOverlay.classList.remove('active');
    document.body.style.overflow = '';
  }

  if (sidebarToggle && sidebar) {
    sidebarToggle.addEventListener('click', openSidebar);
    if (sidebarClose) sidebarClose.addEventListener('click', closeSidebar);
    if (sidebarOverlay) sidebarOverlay.addEventListener('click', closeSidebar);
    // Close sidebar when a nav link is clicked on mobile
    sidebarLinks.forEach(link => {
      link.addEventListener('click', () => { if (window.innerWidth <= 768) closeSidebar(); });
    });
  }

  // Logout
  document.getElementById('logoutBtn').addEventListener('click', (e) => {
    e.preventDefault();
    localStorage.removeItem('gl_admin_token');
    localStorage.removeItem('gl_admin_user');
    window.location.href = 'login.html';
  });

  // --- API Helpers ---
  async function apiGet(path) {
    const res = await fetch(API + path, { headers });
    if (res.status === 401) { window.location.href = 'login.html'; return null; }
    return res.json();
  }

  async function apiPost(path, body) {
    const res = await fetch(API + path, { method: 'POST', headers, body: JSON.stringify(body) });
    return res.json();
  }

  async function apiPut(path, body) {
    const res = await fetch(API + path, { method: 'PUT', headers, body: JSON.stringify(body) });
    return res.json();
  }

  async function apiDelete(path) {
    const res = await fetch(API + path, { method: 'DELETE', headers });
    return res.json();
  }

  function formatDate(dateStr) {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  // Pagination state
  const paginationState = { bookings: 1, dining: 1, messages: 1, newsletter: 1, giftCards: 1 };

  function renderPagination(containerId, pagination, loadFn, stateKey) {
    let paginationEl = document.getElementById(containerId + 'Pagination');
    if (!paginationEl) {
      paginationEl = document.createElement('div');
      paginationEl.id = containerId + 'Pagination';
      paginationEl.className = 'admin-pagination';
      const card = document.getElementById(containerId).closest('.admin-card');
      if (card) card.appendChild(paginationEl);
    }
    if (!pagination || pagination.pages <= 1) { paginationEl.innerHTML = ''; return; }
    const { page, pages, total } = pagination;
    const start = (page - 1) * pagination.limit + 1;
    const end = Math.min(page * pagination.limit, total);
    paginationEl.innerHTML = `
      <span class="admin-pagination__info">${start}–${end} of ${total}</span>
      <div class="admin-pagination__btns">
        <button class="admin-pagination__btn" ${page <= 1 ? 'disabled' : ''} data-page="${page - 1}">‹</button>
        ${Array.from({ length: Math.min(pages, 7) }, (_, i) => {
          let p;
          if (pages <= 7) p = i + 1;
          else if (page <= 4) p = i + 1;
          else if (page >= pages - 3) p = pages - 6 + i;
          else p = page - 3 + i;
          return `<button class="admin-pagination__btn ${p === page ? 'active' : ''}" data-page="${p}">${p}</button>`;
        }).join('')}
        <button class="admin-pagination__btn" ${page >= pages ? 'disabled' : ''} data-page="${page + 1}">›</button>
      </div>
    `;
    paginationEl.querySelectorAll('[data-page]').forEach(btn => {
      btn.addEventListener('click', () => {
        const p = parseInt(btn.dataset.page);
        if (p >= 1 && p <= pages) { paginationState[stateKey] = p; loadFn(undefined, p); }
      });
    });
  }

  function statusBadge(status) {
    const colors = {
      pending: '#f59e0b',
      confirmed: '#10b981',
      checked_in: '#3b82f6',
      checked_out: '#6b7280',
      cancelled: '#ef4444',
      read: '#6b7280',
      unread: '#3b82f6'
    };
    const color = colors[status] || '#6b7280';
    return `<span style="display:inline-flex;align-items:center;padding:4px 12px;border-radius:6px;font-size:0.68rem;letter-spacing:0.8px;font-weight:600;text-transform:uppercase;background:${color}12;color:${color};">${status.replace('_', ' ')}</span>`;
  }

  // --- Dashboard ---
  async function loadDashboard() {
    try {
      const data = await apiGet('/admin/stats');
      if (!data) return;

      document.getElementById('statBookings').textContent = data.stats.bookings.total;
      document.getElementById('statRevenue').textContent = '$' + (data.stats.revenue || 0).toLocaleString();
      document.getElementById('statPending').textContent = data.stats.bookings.pending;
      document.getElementById('statMessages').textContent = data.stats.messages.unread;
      document.getElementById('statDining').textContent = data.stats.dining;
      document.getElementById('statSubscribers').textContent = data.stats.subscribers;
      document.getElementById('statGiftCards').textContent = data.stats.giftCards ? data.stats.giftCards.total : 0;

      // Unread badge
      const badge = document.getElementById('unreadBadge');
      if (data.stats.messages.unread > 0) {
        badge.textContent = data.stats.messages.unread;
        badge.style.display = 'inline-flex';
      }

      // Recent bookings
      const tbody = document.getElementById('recentBookingsTable');
      if (data.recentBookings.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="admin-table__empty">No bookings yet</td></tr>';
      } else {
        tbody.innerHTML = data.recentBookings.map(b => `
          <tr>
            <td><strong>${b.confirmation_code}</strong></td>
            <td>${b.guest_name}</td>
            <td>${b.room_type}</td>
            <td>${formatDate(b.check_in)}</td>
            <td>${statusBadge(b.status)}</td>
            <td><strong>$${(b.total_price || 0).toLocaleString()}</strong></td>
          </tr>
        `).join('');
      }

      // Recent messages
      const mtbody = document.getElementById('recentMessagesTable');
      if (data.recentMessages.length === 0) {
        mtbody.innerHTML = '<tr><td colspan="4" class="admin-table__empty">No messages yet</td></tr>';
      } else {
        mtbody.innerHTML = data.recentMessages.map(m => `
          <tr>
            <td>${m.first_name} ${m.last_name}</td>
            <td>${m.subject}</td>
            <td>${formatDate(m.created_at)}</td>
            <td>${statusBadge(m.read ? 'read' : 'unread')}</td>
          </tr>
        `).join('');
      }
    } catch (err) {
      console.error('Dashboard load error:', err);
    }
  }

  // --- Bookings ---
  async function loadBookings(status, page) {
    try {
      const filter = status || document.getElementById('bookingStatusFilter').value;
      const p = page || paginationState.bookings;
      const data = await apiGet('/bookings?status=' + filter + '&page=' + p + '&limit=25');
      if (!data) return;

      const tbody = document.getElementById('allBookingsTable');
      if (data.bookings.length === 0) {
        tbody.innerHTML = '<tr><td colspan="10" class="admin-table__empty">No bookings found</td></tr>';
        renderPagination('allBookingsTable', null, loadBookings, 'bookings');
        return;
      }

      tbody.innerHTML = data.bookings.map(b => `
        <tr>
          <td><strong>${b.confirmation_code}</strong></td>
          <td>${b.guest_name}</td>
          <td class="col-hide-mobile">${b.guest_email}</td>
          <td>${b.room_type}</td>
          <td>${formatDate(b.check_in)}</td>
          <td class="col-hide-mobile">${formatDate(b.check_out)}</td>
          <td class="col-hide-mobile">${b.nights}</td>
          <td><strong>$${(b.total_price || 0).toLocaleString()}</strong></td>
          <td>${statusBadge(b.status)}</td>
          <td class="admin-table__actions">
            <select class="admin-select admin-select--sm" onchange="updateBookingStatus('${b._id}', this.value)">
              <option value="">Change...</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirm</option>
              <option value="checked_in">Check In</option>
              <option value="checked_out">Check Out</option>
              <option value="cancelled">Cancel</option>
            </select>
            <button class="admin-btn-icon admin-btn-icon--danger" onclick="deleteBooking('${b._id}')" title="Delete">×</button>
          </td>
        </tr>
      `).join('');
      renderPagination('allBookingsTable', data.pagination, loadBookings, 'bookings');
    } catch (err) {
      console.error('Load bookings error:', err);
    }
  }

  window.updateBookingStatus = async function (id, status) {
    if (!status) return;
    await apiPut('/bookings', { id, status });
    loadBookings();
    loadDashboard();
  };

  window.deleteBooking = async function (id) {
    if (!confirm('Delete this booking permanently?')) return;
    await apiDelete('/bookings?id=' + id);
    loadBookings();
    loadDashboard();
  };

  document.getElementById('bookingStatusFilter').addEventListener('change', () => loadBookings());

  // --- Rooms ---
  async function loadRooms() {
    try {
      const data = await apiGet('/rooms');
      if (!data) return;

      const tbody = document.getElementById('roomsTable');
      if (data.rooms.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="admin-table__empty">No rooms. Click "Add Room" to create one, or seed the database.</td></tr>';
        return;
      }

      tbody.innerHTML = data.rooms.map(r => `
        <tr>
          <td><img src="${r.image}" alt="${r.name}" style="width:80px;height:50px;object-fit:cover;border-radius:4px;"></td>
          <td><strong>${r.name}</strong></td>
          <td>${r.category}</td>
          <td>$${r.price}/night</td>
          <td>${r.size}</td>
          <td>${r.view}</td>
          <td>${r.available ? '✅' : '❌'}</td>
          <td class="admin-table__actions">
            <button class="admin-btn-icon" onclick="editRoom('${r._id}')" title="Edit">✏️</button>
            <button class="admin-btn-icon admin-btn-icon--danger" onclick="deleteRoom('${r._id}')" title="Delete">×</button>
          </td>
        </tr>
      `).join('');
    } catch (err) {
      console.error('Load rooms error:', err);
    }
  }

  window.deleteRoom = async function (id) {
    if (!confirm('Delete this room?')) return;
    await apiDelete('/rooms?id=' + id);
    loadRooms();
  };

  window.editRoom = async function (id) {
    const data = await apiGet('/rooms');
    const room = data.rooms.find(r => String(r._id) === String(id));
    if (!room) return;
    showRoomModal(room);
  };

  document.getElementById('addRoomBtn').addEventListener('click', () => showRoomModal());

  function showRoomModal(room) {
    const isEdit = !!room;
    const modal = document.getElementById('adminModal');
    const content = document.getElementById('modalContent');

    content.innerHTML = `
      <div class="admin-modal__header">
        <h3>${isEdit ? 'Edit Room' : 'Add New Room'}</h3>
        <button class="admin-modal__close" onclick="closeModal()">×</button>
      </div>
      <form id="roomModalForm" class="admin-modal__form">
        <div class="admin-modal__row">
          <div class="contact-form__group">
            <label class="contact-form__label">Room Name</label>
            <input class="contact-form__input" id="rmName" value="${room?.name || ''}" required>
          </div>
          <div class="contact-form__group">
            <label class="contact-form__label">Type (slug)</label>
            <input class="contact-form__input" id="rmType" value="${room?.type || ''}" required placeholder="e.g. grand-deluxe">
          </div>
        </div>
        <div class="admin-modal__row">
          <div class="contact-form__group">
            <label class="contact-form__label">Category</label>
            <select class="contact-form__input" id="rmCategory">
              <option value="deluxe" ${room?.category === 'deluxe' ? 'selected' : ''}>Deluxe</option>
              <option value="suite" ${room?.category === 'suite' ? 'selected' : ''}>Suite</option>
              <option value="penthouse" ${room?.category === 'penthouse' ? 'selected' : ''}>Penthouse</option>
            </select>
          </div>
          <div class="contact-form__group">
            <label class="contact-form__label">Price per Night ($)</label>
            <input class="contact-form__input" type="number" id="rmPrice" value="${room?.price || ''}" required>
          </div>
        </div>
        <div class="contact-form__group">
          <label class="contact-form__label">Description</label>
          <textarea class="contact-form__textarea" id="rmDesc" rows="2">${room?.description || ''}</textarea>
        </div>
        <div class="admin-modal__row">
          <div class="contact-form__group">
            <label class="contact-form__label">Size</label>
            <input class="contact-form__input" id="rmSize" value="${room?.size || ''}" placeholder="45 m²">
          </div>
          <div class="contact-form__group">
            <label class="contact-form__label">Bed</label>
            <input class="contact-form__input" id="rmBed" value="${room?.bed || 'King Bed'}">
          </div>
          <div class="contact-form__group">
            <label class="contact-form__label">View</label>
            <input class="contact-form__input" id="rmView" value="${room?.view || ''}" placeholder="City View">
          </div>
        </div>
        <div class="contact-form__group">
          <label class="contact-form__label">Image URL</label>
          <input class="contact-form__input" id="rmImage" value="${room?.image || ''}" placeholder="https://images.unsplash.com/...">
        </div>
        <div class="contact-form__group">
          <label class="contact-form__label">Amenities (comma separated)</label>
          <input class="contact-form__input" id="rmAmenities" value="${(room?.amenities || []).join(', ')}" placeholder="Mini Bar, Rain Shower, Smart TV">
        </div>
        <div class="contact-form__group" style="display:flex;align-items:center;gap:12px;padding:8px 0;">
          <label class="admin-toggle">
            <input type="checkbox" id="rmAvailable" ${room?.available !== false ? 'checked' : ''}>
            <span class="admin-toggle__slider"></span>
          </label>
          <label class="contact-form__label" for="rmAvailable" style="margin:0;cursor:pointer;">Available for Booking</label>
        </div>
        <div class="admin-modal__actions">
          <button type="button" class="btn btn--outline-dark" onclick="closeModal()">Cancel</button>
          <button type="submit" class="btn btn--primary">${isEdit ? 'Save Changes' : 'Create Room'}</button>
        </div>
      </form>
    `;

    modal.classList.add('active');

    document.getElementById('roomModalForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const body = {
        name: document.getElementById('rmName').value,
        type: document.getElementById('rmType').value,
        category: document.getElementById('rmCategory').value,
        price: document.getElementById('rmPrice').value,
        description: document.getElementById('rmDesc').value,
        size: document.getElementById('rmSize').value,
        bed: document.getElementById('rmBed').value,
        view: document.getElementById('rmView').value,
        image: document.getElementById('rmImage').value,
        amenities: document.getElementById('rmAmenities').value.split(',').map(s => s.trim()).filter(Boolean),
        available: document.getElementById('rmAvailable').checked
      };

      if (isEdit) {
        body.id = room._id;
        await apiPut('/rooms', body);
      } else {
        await apiPost('/rooms', body);
      }

      closeModal();
      loadRooms();
    });
  }

  // --- Dining ---
  async function loadDining(_, page) {
    try {
      const p = page || paginationState.dining;
      const data = await apiGet('/dining?page=' + p + '&limit=25');
      if (!data) return;

      const tbody = document.getElementById('diningTable');
      if (data.reservations.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="admin-table__empty">No dining reservations yet</td></tr>';
        renderPagination('diningTable', null, loadDining, 'dining');
        return;
      }

      tbody.innerHTML = data.reservations.map(d => `
        <tr>
          <td><strong>${d.confirmation_code}</strong></td>
          <td>${d.name}</td>
          <td>${d.restaurant}</td>
          <td>${formatDate(d.date)}</td>
          <td>${d.time}</td>
          <td>${d.party_size}</td>
          <td>${statusBadge(d.status)}</td>
          <td class="admin-table__actions">
            <select class="admin-select admin-select--sm" onchange="updateDining('${d._id}', this.value)">
              <option value="">Change...</option>
              <option value="confirmed">Confirm</option>
              <option value="cancelled">Cancel</option>
            </select>
            <button class="admin-btn-icon admin-btn-icon--danger" onclick="deleteDining('${d._id}')" title="Delete">×</button>
          </td>
        </tr>
      `).join('');
      renderPagination('diningTable', data.pagination, loadDining, 'dining');
    } catch (err) {
      console.error('Load dining error:', err);
    }
  }

  window.updateDining = async function (id, status) {
    if (!status) return;
    await apiPut('/dining', { id, status });
    loadDining();
  };

  window.deleteDining = async function (id) {
    if (!confirm('Delete this reservation?')) return;
    await apiDelete('/dining?id=' + id);
    loadDining();
  };

  // --- Gift Cards ---
  async function loadGiftCards(status, page) {
    try {
      const filter = status || document.getElementById('giftCardStatusFilter').value;
      const p = page || paginationState.giftCards;
      const data = await apiGet('/gift-cards?status=' + filter + '&page=' + p + '&limit=25');
      if (!data) return;

      const tbody = document.getElementById('giftCardsTable');
      if (data.giftCards.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" class="admin-table__empty">No gift card transactions yet</td></tr>';
        renderPagination('giftCardsTable', null, loadGiftCards, 'giftCards');
        return;
      }

      tbody.innerHTML = data.giftCards.map(g => `
        <tr>
          <td><strong>${g.code}</strong></td>
          <td>${g.tier}</td>
          <td><strong>$${(g.amount || 0).toLocaleString()}</strong></td>
          <td>${g.recipient_name}<br><small style="color:#6b7b8d;">${g.recipient_email}</small></td>
          <td class="col-hide-mobile">${g.sender_name}<br><small style="color:#6b7b8d;">${g.sender_email}</small></td>
          <td class="col-hide-mobile">${g.delivery_date ? formatDate(g.delivery_date) : 'Immediate'}</td>
          <td class="col-hide-mobile">${formatDate(g.created_at)}</td>
          <td>${gcStatusBadge(g.status)}</td>
          <td class="admin-table__actions">
            <select class="admin-select admin-select--sm" onchange="updateGiftCard('${g._id}', this.value)">
              <option value="">Change...</option>
              <option value="active">Active</option>
              <option value="redeemed">Redeemed</option>
              <option value="expired">Expired</option>
              <option value="cancelled">Cancel</option>
            </select>
            <button class="admin-btn-icon admin-btn-icon--danger" onclick="deleteGiftCard('${g._id}')" title="Delete">×</button>
          </td>
        </tr>
      `).join('');
      renderPagination('giftCardsTable', data.pagination, loadGiftCards, 'giftCards');
    } catch (err) {
      console.error('Load gift cards error:', err);
    }
  }

  function gcStatusBadge(status) {
    const colors = {
      active: '#10b981',
      redeemed: '#3b82f6',
      expired: '#6b7280',
      cancelled: '#ef4444'
    };
    const color = colors[status] || '#6b7280';
    return `<span style="display:inline-flex;align-items:center;padding:4px 12px;border-radius:6px;font-size:0.68rem;letter-spacing:0.8px;font-weight:600;text-transform:uppercase;background:${color}12;color:${color};">${status}</span>`;
  }

  window.updateGiftCard = async function (id, status) {
    if (!status) return;
    await apiPut('/gift-cards', { id, status });
    loadGiftCards();
    loadDashboard();
  };

  window.deleteGiftCard = async function (id) {
    if (!confirm('Delete this gift card transaction?')) return;
    await apiDelete('/gift-cards?id=' + id);
    loadGiftCards();
    loadDashboard();
  };

  document.getElementById('giftCardStatusFilter').addEventListener('change', () => loadGiftCards());

  // --- Messages ---
  async function loadMessages(_, page) {
    try {
      const p = page || paginationState.messages;
      const data = await apiGet('/contact?page=' + p + '&limit=25');
      if (!data) return;

      const tbody = document.getElementById('messagesTable');
      if (data.messages.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="admin-table__empty">No messages yet</td></tr>';
        renderPagination('messagesTable', null, loadMessages, 'messages');
        return;
      }

      tbody.innerHTML = data.messages.map(m => `
        <tr style="${!m.read ? 'font-weight:600;' : ''}">
          <td>${m.first_name} ${m.last_name}</td>
          <td class="col-hide-mobile">${m.email}</td>
          <td>${m.subject}</td>
          <td class="col-hide-mobile" style="max-width:250px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${m.message}</td>
          <td>${formatDate(m.created_at)}</td>
          <td>${statusBadge(m.read ? 'read' : 'unread')}</td>
          <td class="admin-table__actions">
            ${!m.read ? `<button class="admin-btn-icon" onclick="markRead('${m._id}')" title="Mark read">✓</button>` : ''}
            <button class="admin-btn-icon" onclick="viewMessage('${m._id}')" title="View">👁</button>
            <button class="admin-btn-icon admin-btn-icon--danger" onclick="deleteMessage('${m._id}')" title="Delete">×</button>
          </td>
        </tr>
      `).join('');
      renderPagination('messagesTable', data.pagination, loadMessages, 'messages');
    } catch (err) {
      console.error('Load messages error:', err);
    }
  }

  let cachedMessages = [];
  window.markRead = async function (id) {
    await apiPut('/contact', { id, read: true });
    loadMessages();
    loadDashboard();
  };

  window.viewMessage = async function (id) {
    const data = await apiGet('/contact');
    const msg = data.messages.find(m => String(m._id) === String(id));
    if (!msg) return;

    // Mark as read
    if (!msg.read) await apiPut('/contact', { id, read: true });

    const modal = document.getElementById('adminModal');
    const content = document.getElementById('modalContent');
    content.innerHTML = `
      <div class="admin-modal__header">
        <h3>Message from ${msg.first_name} ${msg.last_name}</h3>
        <button class="admin-modal__close" onclick="closeModal()">×</button>
      </div>
      <div style="padding:20px 0;">
        <p style="margin-bottom:8px;"><strong>Email:</strong> ${msg.email}</p>
        <p style="margin-bottom:8px;"><strong>Phone:</strong> ${msg.phone || '—'}</p>
        <p style="margin-bottom:8px;"><strong>Subject:</strong> ${msg.subject}</p>
        <p style="margin-bottom:8px;"><strong>Date:</strong> ${formatDate(msg.created_at)}</p>
        <hr style="margin:16px 0;border:none;border-top:1px solid #eee;">
        <p style="line-height:1.8;white-space:pre-wrap;">${msg.message}</p>
      </div>
      <div class="admin-modal__actions">
        <button class="btn btn--outline-dark" onclick="closeModal()">Close</button>
        <a href="mailto:${msg.email}" class="btn btn--primary">Reply via Email</a>
      </div>
    `;
    modal.classList.add('active');
    loadMessages();
  };

  window.deleteMessage = async function (id) {
    if (!confirm('Delete this message?')) return;
    await apiDelete('/contact?id=' + id);
    loadMessages();
    loadDashboard();
  };

  // --- Newsletter ---
  async function loadNewsletter(_, page) {
    try {
      const p = page || paginationState.newsletter;
      const data = await apiGet('/newsletter?page=' + p + '&limit=25');
      if (!data) return;

      const countEl = document.getElementById('subscriberCount');
      countEl.textContent = (data.pagination ? data.pagination.total : data.subscribers.length) + ' subscribers';

      const tbody = document.getElementById('newsletterTable');
      if (data.subscribers.length === 0) {
        tbody.innerHTML = '<tr><td colspan="3" class="admin-table__empty">No subscribers yet</td></tr>';
        renderPagination('newsletterTable', null, loadNewsletter, 'newsletter');
        return;
      }

      tbody.innerHTML = data.subscribers.map(s => `
        <tr>
          <td>${s.email}</td>
          <td>${formatDate(s.subscribed_at)}</td>
          <td>
            <button class="admin-btn-icon admin-btn-icon--danger" onclick="deleteSub('${s._id}')" title="Remove">×</button>
          </td>
        </tr>
      `).join('');
      renderPagination('newsletterTable', data.pagination, loadNewsletter, 'newsletter');
    } catch (err) {
      console.error('Load newsletter error:', err);
    }
  }

  window.deleteSub = async function (id) {
    if (!confirm('Remove this subscriber?')) return;
    await apiDelete('/newsletter?id=' + id);
    loadNewsletter();
  };

  // --- Modal ---
  window.closeModal = function () {
    document.getElementById('adminModal').classList.remove('active');
  };

  document.getElementById('modalBackdrop').addEventListener('click', closeModal);

  // --- Admin Search ---
  const searchInput = document.getElementById('adminSearch');
  if (searchInput) {
    let searchTimeout;
    searchInput.addEventListener('input', () => {
      clearTimeout(searchTimeout);
      searchTimeout = setTimeout(() => {
        const query = searchInput.value.trim().toLowerCase();
        const tables = document.querySelectorAll('.admin-section.active .admin-table tbody');
        tables.forEach(tbody => {
          const rows = tbody.querySelectorAll('tr');
          rows.forEach(row => {
            if (row.querySelector('.admin-table__empty')) return;
            const text = row.textContent.toLowerCase();
            row.style.display = (!query || text.includes(query)) ? '' : 'none';
          });
        });
      }, 250);
    });
  }

  // --- Auto-Refresh (Change Detection) ---
  const POLL_INTERVAL = 10000; // 10 seconds
  let lastFingerprint = null;
  let pollTimer = null;
  let isPollPaused = false;

  function computeFingerprint(stats) {
    // Create a lightweight string from all stat counts to detect ANY change
    return [
      stats.bookings.total,
      stats.bookings.pending,
      stats.bookings.confirmed,
      stats.revenue,
      stats.messages.total,
      stats.messages.unread,
      stats.subscribers,
      stats.dining,
      stats.rooms,
      stats.giftCards ? stats.giftCards.total : 0,
      stats.giftCards ? stats.giftCards.revenue : 0,
      stats.giftCards ? stats.giftCards.active : 0,
      stats.lastChange || ''
    ].join('|');
  }

  async function pollForChanges() {
    if (isPollPaused || document.hidden) return;
    try {
      const data = await apiGet('/admin/stats');
      if (!data) return;

      const fp = computeFingerprint(data.stats);
      if (lastFingerprint !== null && fp !== lastFingerprint) {
        // Data changed — refresh active section
        refreshActiveSection();
      }
      lastFingerprint = fp;
    } catch (e) {
      // Silently ignore poll errors
    }
  }

  function refreshActiveSection() {
    switch (activeSection) {
      case 'dashboard': loadDashboard(); break;
      case 'bookings': loadBookings(); break;
      case 'rooms': loadRooms(); break;
      case 'dining': loadDining(); break;
      case 'gift-cards': loadGiftCards(); break;
      case 'messages': loadMessages(); break;
      case 'newsletter': loadNewsletter(); break;
    }
    // Always refresh dashboard stats in background (unread badge, etc.)
    if (activeSection !== 'dashboard') loadDashboard();
  }

  // Pause polling while modal is open to avoid overwriting forms
  const modalObserver = new MutationObserver(() => {
    isPollPaused = document.getElementById('adminModal').classList.contains('active');
  });
  modalObserver.observe(document.getElementById('adminModal'), { attributes: true, attributeFilter: ['class'] });

  // Pause when tab is hidden, resume when visible
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !isPollPaused) pollForChanges();
  });

  function startPolling() {
    if (pollTimer) clearInterval(pollTimer);
    pollTimer = setInterval(pollForChanges, POLL_INTERVAL);
  }

  // --- Init ---
  loadDashboard();
  // Seed initial fingerprint after first load
  (async () => {
    try {
      const data = await apiGet('/admin/stats');
      if (data) lastFingerprint = computeFingerprint(data.stats);
    } catch (e) {}
    startPolling();
  })();

})();
