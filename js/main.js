/* ============================================
   GRAND LUXE HOTEL — Main JavaScript
   Cinematic interactions & animations
   ============================================ */

(function () {
  'use strict';

  // --- Page Loader ---
  const loader = document.getElementById('pageLoader');
  if (loader) {
    window.addEventListener('load', () => {
      setTimeout(() => loader.classList.add('loaded'), 600);
    });
  }

  // --- Navigation ---
  const nav = document.getElementById('mainNav');
  const navToggle = document.getElementById('navToggle');
  const navLinks = document.getElementById('navLinks');

  // Scroll effect
  let lastScroll = 0;
  window.addEventListener('scroll', () => {
    const currentScroll = window.scrollY;
    if (nav) {
      if (currentScroll > 80) {
        nav.classList.add('nav--scrolled');
      } else {
        nav.classList.remove('nav--scrolled');
      }
    }
    lastScroll = currentScroll;
  }, { passive: true });

  // Mobile toggle
  if (navToggle && navLinks) {
    navToggle.addEventListener('click', () => {
      navToggle.classList.toggle('active');
      navLinks.classList.toggle('open');
    });

    // Close on link click
    navLinks.querySelectorAll('.nav__link').forEach(link => {
      link.addEventListener('click', () => {
        navToggle.classList.remove('active');
        navLinks.classList.remove('open');
      });
    });
  }

  // --- Scroll Reveal (IntersectionObserver) ---
  const revealElements = document.querySelectorAll('.reveal');
  if (revealElements.length > 0) {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('revealed');
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -50px 0px' }
    );

    revealElements.forEach(el => revealObserver.observe(el));
  }

  // --- Parallax Effect ---
  const parallaxSections = document.querySelectorAll('[data-parallax]');
  if (parallaxSections.length > 0) {
    window.addEventListener('scroll', () => {
      const scrollY = window.scrollY;
      parallaxSections.forEach(section => {
        const bg = section.querySelector('.parallax-section__bg img, .parallax-section__bg');
        if (bg) {
          const rect = section.getBoundingClientRect();
          const speed = 0.3;
          const yPos = (rect.top * speed);
          bg.style.transform = `translateY(${yPos}px)`;
        }
      });
    }, { passive: true });
  }

  // --- Counter Animation ---
  const counters = document.querySelectorAll('[data-count]');
  if (counters.length > 0) {
    const counterObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            animateCounter(entry.target);
            counterObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.5 }
    );

    counters.forEach(counter => counterObserver.observe(counter));
  }

  function animateCounter(element) {
    const target = parseInt(element.getAttribute('data-count'), 10);
    const duration = 2000;
    const start = performance.now();

    function update(timestamp) {
      const elapsed = timestamp - start;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(eased * target);
      element.textContent = current;

      if (progress < 1) {
        requestAnimationFrame(update);
      } else {
        element.textContent = target;
      }
    }

    requestAnimationFrame(update);
  }

  // --- Testimonial Slider ---
  const testimonials = document.querySelectorAll('.testimonial');
  const dots = document.querySelectorAll('.testimonials__dot');
  let currentTestimonial = 0;
  let testimonialInterval;

  function showTestimonial(index) {
    testimonials.forEach(t => t.classList.remove('active'));
    dots.forEach(d => d.classList.remove('active'));
    if (testimonials[index]) {
      testimonials[index].classList.add('active');
    }
    if (dots[index]) {
      dots[index].classList.add('active');
    }
    currentTestimonial = index;
  }

  if (testimonials.length > 0 && dots.length > 0) {
    dots.forEach(dot => {
      dot.addEventListener('click', () => {
        const index = parseInt(dot.getAttribute('data-index'), 10);
        showTestimonial(index);
        resetTestimonialAutoplay();
      });
    });

    // Autoplay
    function startTestimonialAutoplay() {
      testimonialInterval = setInterval(() => {
        const next = (currentTestimonial + 1) % testimonials.length;
        showTestimonial(next);
      }, 5000);
    }

    function resetTestimonialAutoplay() {
      clearInterval(testimonialInterval);
      startTestimonialAutoplay();
    }

    startTestimonialAutoplay();
  }

  // --- Room Filters (rooms.html) ---
  const filterBtns = document.querySelectorAll('.rooms-filter__btn[data-filter]');
  const roomsListEl = document.getElementById('roomsList');

  // Dynamically load rooms from API
  if (roomsListEl && filterBtns.length > 0) {
    async function loadRoomsPage() {
      try {
        const res = await fetch('/api/rooms');
        const data = await res.json();
        const rooms = (data.rooms || []).filter(r => r.available !== false);

        if (rooms.length === 0) {
          roomsListEl.innerHTML = '<p style="text-align:center;color:#999;padding:60px 0;">No rooms available at the moment.</p>';
          return;
        }

        roomsListEl.innerHTML = rooms.map(r => {
          const cat = (r.category || 'deluxe').toLowerCase();
          const catLabel = cat.charAt(0).toUpperCase() + cat.slice(1);
          const amenities = (r.amenities || []).slice(0, 4);
          const topAmenities = [r.size, r.bed, r.view, ...amenities].filter(Boolean).slice(0, 4);
          return `
            <div class="room-detail reveal" data-category="${cat}">
              <div class="room-detail__image">
                <img src="${r.image}" alt="${r.name}" loading="lazy">
              </div>
              <div class="room-detail__body">
                <span class="room-detail__category">${catLabel}</span>
                <h3 class="room-detail__name">${r.name}</h3>
                <p class="room-detail__text">${r.description || ''}</p>
                <div class="room-detail__amenities">
                  ${topAmenities.map(a => `<span class="room-detail__amenity">${a}</span>`).join('')}
                </div>
                <div class="room-detail__footer">
                  <div class="room-detail__price">$${Number(r.price).toLocaleString()} <span>/ night</span></div>
                  <a href="booking.html?room=${r.type}" class="btn btn--primary" style="padding:12px 24px;font-size:0.7rem;">Book Now</a>
                </div>
              </div>
            </div>`;
        }).join('');

        // Trigger reveal animations
        roomsListEl.querySelectorAll('.room-detail').forEach(card => {
          setTimeout(() => card.classList.add('revealed'), 100);
        });

        // Bind filter buttons
        bindRoomFilters();
      } catch (err) {
        console.error('Failed to load rooms:', err);
        roomsListEl.innerHTML = '<p style="text-align:center;color:#999;padding:60px 0;">Unable to load rooms. Please try again later.</p>';
      }
    }

    function bindRoomFilters() {
      const roomCards = document.querySelectorAll('.room-detail[data-category]');
      filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          filterBtns.forEach(b => b.classList.remove('active'));
          btn.classList.add('active');

          const filter = btn.getAttribute('data-filter');
          roomCards.forEach(card => {
            if (filter === 'all' || card.getAttribute('data-category') === filter) {
              card.style.display = '';
              setTimeout(() => card.classList.add('revealed'), 50);
            } else {
              card.style.display = 'none';
            }
          });
        });
      });
    }

    loadRoomsPage();
  }

  // --- Gallery Filter ---
  const galleryFilterBtns = document.querySelectorAll('[data-gallery-filter]');
  const galleryItems = document.querySelectorAll('.gallery-item[data-gallery-cat]');

  if (galleryFilterBtns.length > 0 && galleryItems.length > 0) {
    galleryFilterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        galleryFilterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        const filter = btn.getAttribute('data-gallery-filter');
        galleryItems.forEach(item => {
          if (filter === 'all' || item.getAttribute('data-gallery-cat') === filter) {
            item.style.display = '';
            setTimeout(() => item.classList.add('revealed'), 50);
          } else {
            item.style.display = 'none';
          }
        });
      });
    });
  }

  // --- Lightbox ---
  const lightbox = document.getElementById('lightbox');
  const lightboxImage = document.getElementById('lightboxImage');
  const lightboxClose = document.getElementById('lightboxClose');
  const lightboxPrev = document.getElementById('lightboxPrev');
  const lightboxNext = document.getElementById('lightboxNext');
  let lightboxImages = [];
  let lightboxIndex = 0;

  if (lightbox) {
    // Collect gallery images
    const galleryItemsAll = document.querySelectorAll('.gallery-item');
    galleryItemsAll.forEach((item, index) => {
      const img = item.querySelector('.gallery-item__image');
      if (img) {
        // Get high-res version
        const src = img.src.replace(/w=\d+/, 'w=1400').replace(/h=\d+/, 'h=900');
        lightboxImages.push(src);

        item.addEventListener('click', () => {
          lightboxIndex = index;
          openLightbox(src);
        });
      }
    });

    function openLightbox(src) {
      lightboxImage.src = src;
      lightbox.classList.add('active');
      document.body.style.overflow = 'hidden';
    }

    function closeLightbox() {
      lightbox.classList.remove('active');
      document.body.style.overflow = '';
    }

    if (lightboxClose) {
      lightboxClose.addEventListener('click', closeLightbox);
    }

    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) closeLightbox();
    });

    if (lightboxPrev) {
      lightboxPrev.addEventListener('click', (e) => {
        e.stopPropagation();
        lightboxIndex = (lightboxIndex - 1 + lightboxImages.length) % lightboxImages.length;
        lightboxImage.src = lightboxImages[lightboxIndex];
      });
    }

    if (lightboxNext) {
      lightboxNext.addEventListener('click', (e) => {
        e.stopPropagation();
        lightboxIndex = (lightboxIndex + 1) % lightboxImages.length;
        lightboxImage.src = lightboxImages[lightboxIndex];
      });
    }

    // Keyboard navigation
    document.addEventListener('keydown', (e) => {
      if (!lightbox.classList.contains('active')) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft' && lightboxPrev) lightboxPrev.click();
      if (e.key === 'ArrowRight' && lightboxNext) lightboxNext.click();
    });
  }

  // --- Booking Widget Date Defaults ---
  const checkIn = document.getElementById('checkIn');
  const checkOut = document.getElementById('checkOut');

  if (checkIn && checkOut) {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const dayAfter = new Date(today);
    dayAfter.setDate(dayAfter.getDate() + 3);

    checkIn.value = formatDate(tomorrow);
    checkOut.value = formatDate(dayAfter);
    checkIn.min = formatDate(today);

    checkIn.addEventListener('change', () => {
      const minCheckout = new Date(checkIn.value);
      minCheckout.setDate(minCheckout.getDate() + 1);
      checkOut.min = formatDate(minCheckout);
      if (new Date(checkOut.value) <= new Date(checkIn.value)) {
        checkOut.value = formatDate(minCheckout);
      }
    });
  }

  const checkAvailBtn = document.querySelector('.booking-widget__btn');
  if (checkAvailBtn && checkIn && checkOut) {
    checkAvailBtn.addEventListener('click', () => {
      const params = new URLSearchParams({
        checkIn: checkIn.value,
        checkOut: checkOut.value
      });
      window.location.href = 'booking.html?' + params.toString();
    });
  }

  function formatDate(date) {
    return date.toISOString().split('T')[0];
  }

  // --- Contact Form ---
  const contactForm = document.getElementById('contactForm');
  if (contactForm) {
    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const btn = contactForm.querySelector('.btn');
      const originalText = btn.textContent;

      btn.textContent = 'Sending...';
      btn.style.opacity = '0.7';
      btn.disabled = true;

      const body = {
        first_name: document.getElementById('firstName').value,
        last_name: document.getElementById('lastName').value,
        email: document.getElementById('email').value,
        phone: document.getElementById('phone').value,
        subject: document.getElementById('subject').value,
        message: document.getElementById('message').value
      };

      try {
        const res = await fetch('/api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body)
        });
        const data = await res.json();

        if (data.message) {
          btn.textContent = 'Message Sent ✓';
          btn.style.opacity = '1';
          btn.style.background = '#2d6a4f';
          setTimeout(() => {
            btn.textContent = originalText;
            btn.style.background = '';
            btn.disabled = false;
            contactForm.reset();
          }, 3000);
        } else {
          btn.textContent = 'Error — Try Again';
          btn.style.opacity = '1';
          btn.disabled = false;
          setTimeout(() => { btn.textContent = originalText; }, 2000);
        }
      } catch (err) {
        btn.textContent = 'Error — Try Again';
        btn.style.opacity = '1';
        btn.disabled = false;
        setTimeout(() => { btn.textContent = originalText; }, 2000);
      }
    });
  }

  // --- Newsletter Signup ---
  const newsletterForm = document.getElementById('newsletterForm');
  if (newsletterForm) {
    newsletterForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const emailInput = newsletterForm.querySelector('input[type="email"]');
      const msg = document.getElementById('newsletterMsg');
      const btn = newsletterForm.querySelector('button');

      btn.disabled = true;
      btn.textContent = '...';

      try {
        const res = await fetch('/api/newsletter', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: emailInput.value })
        });
        const data = await res.json();
        msg.textContent = data.message || 'Subscribed!';
        msg.style.display = 'block';
        emailInput.value = '';
      } catch (err) {
        msg.textContent = 'Something went wrong.';
        msg.style.display = 'block';
      }
      btn.disabled = false;
      btn.textContent = 'Subscribe';
    });
  }

  // --- Smooth cursor glow effect (hero only) ---
  const hero = document.querySelector('.hero');
  if (hero) {
    hero.addEventListener('mousemove', (e) => {
      const rect = hero.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      hero.style.setProperty('--mouse-x', x + '%');
      hero.style.setProperty('--mouse-y', y + '%');
    });
  }

  // --- Cinematic scroll progress bar ---
  const progressBar = document.createElement('div');
  progressBar.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    height: 2px;
    background: linear-gradient(90deg, #c9a96e, #d4bc8b);
    z-index: 10001;
    transition: width 0.1s linear;
    pointer-events: none;
  `;
  document.body.appendChild(progressBar);

  window.addEventListener('scroll', () => {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
    progressBar.style.width = progress + '%';
  }, { passive: true });

})();
