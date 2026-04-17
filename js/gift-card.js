/* ============================================
   Gift Card Purchase — JavaScript
   ============================================ */

(function () {
  'use strict';

  const tierCards = document.querySelectorAll('.gc-tier');
  const customAmountInput = document.getElementById('gcCustomAmount');
  const customBtn = document.getElementById('gcCustomBtn');
  const formSection = document.getElementById('gcFormSection');
  const confirmationSection = document.getElementById('gcConfirmation');
  const form = document.getElementById('gcForm');
  const backBtn = document.getElementById('gcBackBtn');

  if (!form) return;

  let selectedTier = '';
  let selectedAmount = 0;

  // --- Summary elements ---
  const summaryTier = document.getElementById('gcSummaryTier');
  const summaryAmount = document.getElementById('gcSummaryAmount');
  const subtotal = document.getElementById('gcSubtotal');
  const total = document.getElementById('gcTotal');

  // Set minimum delivery date to today
  const deliveryInput = document.getElementById('gcDeliveryDate');
  if (deliveryInput) {
    const today = new Date().toISOString().split('T')[0];
    deliveryInput.value = today;
    deliveryInput.min = today;
  }

  function formatCurrency(n) {
    return '$' + Number(n).toLocaleString('en-US');
  }

  function updateSummary() {
    summaryTier.textContent = selectedTier;
    summaryAmount.textContent = formatCurrency(selectedAmount);
    subtotal.textContent = formatCurrency(selectedAmount);
    total.textContent = formatCurrency(selectedAmount);
  }

  function showForm() {
    updateSummary();
    formSection.style.display = '';
    formSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // --- Tier Selection ---
  tierCards.forEach(card => {
    card.addEventListener('click', function () {
      tierCards.forEach(c => c.classList.remove('selected'));
      card.classList.add('selected');
      selectedTier = card.getAttribute('data-tier').charAt(0).toUpperCase() + card.getAttribute('data-tier').slice(1);
      selectedAmount = parseInt(card.getAttribute('data-amount'), 10);
      if (customAmountInput) customAmountInput.value = '';
      showForm();
    });
  });

  // --- Custom Amount ---
  if (customBtn && customAmountInput) {
    customBtn.addEventListener('click', function () {
      const val = parseInt(customAmountInput.value, 10);
      if (!val || val < 50 || val > 5000) {
        customAmountInput.focus();
        customAmountInput.setCustomValidity('Please enter an amount between $50 and $5,000.');
        customAmountInput.reportValidity();
        customAmountInput.setCustomValidity('');
        return;
      }
      tierCards.forEach(c => c.classList.remove('selected'));
      selectedTier = 'Custom';
      selectedAmount = val;
      showForm();
    });
  }

  // --- Back Button ---
  if (backBtn) {
    backBtn.addEventListener('click', function () {
      formSection.style.display = 'none';
      tierCards.forEach(c => c.classList.remove('selected'));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // --- Form Submit ---
  form.addEventListener('submit', async function (e) {
    e.preventDefault();

    const recipientName = document.getElementById('gcRecipientName').value.trim();
    const recipientEmail = document.getElementById('gcRecipientEmail').value.trim();
    const senderName = document.getElementById('gcSenderName').value.trim();
    const senderEmail = document.getElementById('gcSenderEmail').value.trim();
    const senderPhone = document.getElementById('gcSenderPhone').value.trim();
    const message = document.getElementById('gcMessage').value.trim();
    const deliveryDate = document.getElementById('gcDeliveryDate').value;

    if (!recipientName || !recipientEmail || !senderName || !senderEmail) return;

    const submitBtn = document.getElementById('gcSubmitBtn');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Processing...';

    try {
      const response = await fetch('/api/gift-cards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tier: selectedTier,
          amount: selectedAmount,
          recipient_name: recipientName,
          recipient_email: recipientEmail,
          message: message,
          delivery_date: deliveryDate || null,
          sender_name: senderName,
          sender_email: senderEmail,
          sender_phone: senderPhone
        })
      });

      const data = await response.json();
      const code = data.giftCard ? data.giftCard.code : 'GC-' + Date.now().toString(36).toUpperCase().slice(-6);

      // Format delivery date
      let deliveryStr = 'Immediately';
      if (deliveryDate) {
        const d = new Date(deliveryDate + 'T00:00:00');
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        if (d > today) {
          deliveryStr = d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
        }
      }

      // Fill confirmation
      document.getElementById('gcConfCode').textContent = code;
      document.getElementById('gcConfTier').textContent = selectedTier;
      document.getElementById('gcConfAmount').textContent = formatCurrency(selectedAmount);
      document.getElementById('gcConfRecipient').textContent = recipientName;
      document.getElementById('gcConfDelivery').textContent = deliveryStr;

      // Hide form, show confirmation
      formSection.style.display = 'none';
      document.querySelector('.gc-tiers').closest('.section').style.display = 'none';
      document.querySelector('.section--dark').style.display = 'none';
      confirmationSection.style.display = '';
      confirmationSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (err) {
      console.error('Gift card purchase error:', err);
      alert('Something went wrong. Please try again.');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Purchase Gift Card';
    }
  });
})();
