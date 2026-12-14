/* ==========================================================================
   Jinesh K. Suthar - Main JavaScript & Crafted Motion Engine
   Integrates Animmaster (GSAP + ScrollTrigger + Lenis), Vengeance (Spotlight
   + Magnetic CTAs), and Skiper-inspired tactile transitions.
   ========================================================================== */

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isFinePointer = window.matchMedia('(pointer: fine)').matches;

document.addEventListener('DOMContentLoaded', () => {
    initVFXCanvas();
    initSmoothScrollAndMotion();
    initSpotlightCards();
    initMagneticButtons();
    initProjectFilters();
    initModalSystem();
    initContactHandlers();
});

/* -------------------------------------------------------------------------- */
/* 1. Optimized VFX Particle Mesh Canvas                                      */
/* -------------------------------------------------------------------------- */
function initVFXCanvas() {
    const canvas = document.getElementById('vfx-canvas');
    if (!canvas || prefersReducedMotion) return;
    const ctx = canvas.getContext('2d');

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);
    let animId = null;

    window.addEventListener('resize', () => {
        width = canvas.width = window.innerWidth;
        height = canvas.height = window.innerHeight;
    });

    const particles = [];
    const particleCount = Math.min(Math.floor(window.innerWidth / 22), 55);
    const mouse = { x: null, y: null, radius: 140 };

    if (isFinePointer) {
        window.addEventListener('pointermove', (e) => {
            mouse.x = e.clientX;
            mouse.y = e.clientY;
        }, { passive: true });

        window.addEventListener('pointerout', () => {
            mouse.x = null;
            mouse.y = null;
        }, { passive: true });
    }

    class Particle {
        constructor() {
            this.x = Math.random() * width;
            this.y = Math.random() * height;
            this.vx = (Math.random() - 0.5) * 0.65;
            this.vy = (Math.random() - 0.5) * 0.65;
            this.radius = Math.random() * 1.8 + 1;
            this.color = Math.random() > 0.5 ? '#34d399' : '#22d3ee';
        }

        update() {
            this.x += this.vx;
            this.y += this.vy;

            if (this.x < 0 || this.x > width) this.vx *= -1;
            if (this.y < 0 || this.y > height) this.vy *= -1;

            if (mouse.x !== null && mouse.y !== null) {
                const dx = mouse.x - this.x;
                const dy = mouse.y - this.y;
                const distSq = dx * dx + dy * dy;
                const maxDistSq = mouse.radius * mouse.radius;
                if (distSq < maxDistSq && distSq > 1) {
                    const dist = Math.sqrt(distSq);
                    const force = (mouse.radius - dist) / mouse.radius;
                    this.x -= (dx / dist) * force * 1.3;
                    this.y -= (dy / dist) * force * 1.3;
                }
            }
        }

        draw() {
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
            ctx.fillStyle = this.color;
            ctx.fill();
        }
    }

    for (let i = 0; i < particleCount; i++) {
        particles.push(new Particle());
    }

    function animate() {
        if (document.hidden) {
            animId = null;
            return;
        }
        ctx.clearRect(0, 0, width, height);

        for (let i = 0; i < particles.length; i++) {
            particles[i].update();
            particles[i].draw();

            for (let j = i + 1; j < particles.length; j++) {
                const dx = particles[i].x - particles[j].x;
                const dy = particles[i].y - particles[j].y;
                const distSq = dx * dx + dy * dy;

                if (distSq < 14400) { // 120^2
                    const distance = Math.sqrt(distSq);
                    const opacity = (1 - distance / 120) * 0.22;
                    ctx.beginPath();
                    ctx.moveTo(particles[i].x, particles[i].y);
                    ctx.lineTo(particles[j].x, particles[j].y);
                    ctx.strokeStyle = `rgba(34, 211, 238, ${opacity})`;
                    ctx.lineWidth = 0.75;
                    ctx.stroke();
                }
            }
        }

        animId = requestAnimationFrame(animate);
    }

    document.addEventListener('visibilitychange', () => {
        if (!document.hidden && animId === null) {
            animate();
        }
    });

    animate();
}

/* -------------------------------------------------------------------------- */
/* 2. Lenis Smooth Scroll + GSAP + ScrollTrigger Choreography (Animmaster)    */
/* -------------------------------------------------------------------------- */
function initSmoothScrollAndMotion() {
    const progressBar = document.getElementById('scroll-progress');
    const hasGSAP = typeof window.gsap !== 'undefined';
    const hasScrollTrigger = typeof window.ScrollTrigger !== 'undefined';
    const hasLenis = typeof window.Lenis !== 'undefined';

    if (hasGSAP && hasScrollTrigger) {
        gsap.registerPlugin(ScrollTrigger);
    }

    let lenis = null;
    if (hasLenis && !prefersReducedMotion) {
        lenis = new Lenis({
            duration: 1.05,
            easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
            smoothWheel: true,
            touchMultiplier: 1.5
        });

        if (hasScrollTrigger) {
            lenis.on('scroll', ScrollTrigger.update);
            gsap.ticker.add((time) => {
                lenis.raf(time * 1000);
            });
            gsap.ticker.lagSmoothing(0);
        } else {
            const raf = (time) => {
                lenis.raf(time);
                requestAnimationFrame(raf);
            };
            requestAnimationFrame(raf);
        }
    }

    // Smooth anchor navigation & mobile menu auto-close
    const navCollapseEl = document.getElementById('navbarMain');
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
        anchor.addEventListener('click', (e) => {
            const targetId = anchor.getAttribute('href');
            if (!targetId || targetId === '#') {
                if (targetId === '#' && lenis) {
                    e.preventDefault();
                    lenis.scrollTo(0);
                }
                return;
            }
            const target = document.querySelector(targetId);
            if (!target) return;

            e.preventDefault();
            if (navCollapseEl && navCollapseEl.classList.contains('show') && typeof bootstrap !== 'undefined') {
                bootstrap.Collapse.getOrCreateInstance(navCollapseEl).hide();
            }

            if (lenis) {
                lenis.scrollTo(target, { offset: -76 });
            } else {
                target.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
            }
        });
    });

    // Scroll progress bar
    if (progressBar) {
        const updateProgress = () => {
            const scrollTop = window.scrollY || document.documentElement.scrollTop;
            const docHeight = document.documentElement.scrollHeight - window.innerHeight;
            const ratio = docHeight > 0 ? Math.min(Math.max(scrollTop / docHeight, 0), 1) : 0;
            progressBar.style.transform = `scaleX(${ratio})`;
        };
        window.addEventListener('scroll', updateProgress, { passive: true });
        updateProgress();
    }

    if (prefersReducedMotion || !hasGSAP) return;

    // Metric count-up animation in Hero (non-blocking for LCP)
    document.querySelectorAll('[data-count-to]').forEach((el) => {
        const raw = el.getAttribute('data-count-to') || '';
        const endVal = parseFloat(raw);
        const suffix = el.getAttribute('data-count-suffix') || '';
        const decimals = raw.includes('.') ? raw.split('.')[1].length : 0;
        if (isNaN(endVal)) return;

        const counter = { val: 0 };
        gsap.to(counter, {
            val: endVal,
            duration: 1.4,
            ease: 'power2.out',
            onUpdate: () => {
                el.textContent = (decimals > 0 ? counter.val.toFixed(decimals) : Math.round(counter.val)) + suffix;
            }
        });
    });

    if (!hasScrollTrigger) return;

    // Staggered ScrollTrigger reveals (once: true, never stuck invisible)
    document.querySelectorAll('.reveal-on-scroll').forEach((el) => {
        if (el.closest('.hero-section')) return; // Keep hero LCP immediately visible
        gsap.from(el, {
            y: 26,
            opacity: 0,
            duration: 0.7,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
                trigger: el,
                start: 'top 90%',
                once: true
            }
        });
    });

    // Active nav-link highlight on scroll
    const navLinks = document.querySelectorAll('.navbar-nav .nav-link[href^="#"]');
    navLinks.forEach((link) => {
        const section = document.querySelector(link.getAttribute('href'));
        if (!section) return;
        ScrollTrigger.create({
            trigger: section,
            start: 'top 45%',
            end: 'bottom 45%',
            onToggle: (self) => {
                if (self.isActive) {
                    navLinks.forEach((l) => l.classList.remove('active'));
                    link.classList.add('active');
                }
            }
        });
    });
}

/* -------------------------------------------------------------------------- */
/* 3. Pointer-Tracking Spotlight Cards (Vengeance UI pattern)                 */
/* -------------------------------------------------------------------------- */
function initSpotlightCards() {
    if (!isFinePointer || prefersReducedMotion) return;

    const cards = document.querySelectorAll('.glass-card');
    cards.forEach((card) => {
        let rafPending = false;
        card.addEventListener('pointermove', (e) => {
            if (rafPending) return;
            rafPending = true;
            requestAnimationFrame(() => {
                const rect = card.getBoundingClientRect();
                const x = ((e.clientX - rect.left) / rect.width) * 100;
                const y = ((e.clientY - rect.top) / rect.height) * 100;
                card.style.setProperty('--mx', `${x.toFixed(1)}%`);
                card.style.setProperty('--my', `${y.toFixed(1)}%`);
                rafPending = false;
            });
        }, { passive: true });
    });
}

/* -------------------------------------------------------------------------- */
/* 4. Magnetic CTA Buttons (Animmaster / Vengeance pattern)                   */
/* -------------------------------------------------------------------------- */
function initMagneticButtons() {
    if (!isFinePointer || prefersReducedMotion) return;

    document.querySelectorAll('.btn-magnetic').forEach((btn) => {
        btn.addEventListener('pointermove', (e) => {
            const rect = btn.getBoundingClientRect();
            const relX = (e.clientX - rect.left - rect.width / 2) / (rect.width / 2);
            const relY = (e.clientY - rect.top - rect.height / 2) / (rect.height / 2);
            const maxPull = 5;
            btn.style.transform = `translate3d(${(relX * maxPull).toFixed(1)}px, ${(relY * maxPull).toFixed(1)}px, 0)`;
        });

        btn.addEventListener('pointerleave', () => {
            btn.style.transform = '';
        });
    });
}

/* -------------------------------------------------------------------------- */
/* 5. Scoped Commercial Client Portfolio Filtering                            */
/* -------------------------------------------------------------------------- */
function initProjectFilters() {
    const filterContainer = document.getElementById('commercial');
    if (!filterContainer) return;

    const filterBtns = filterContainer.querySelectorAll('[data-filter]');
    const projectCards = filterContainer.querySelectorAll('.project-card-item[data-category]');

    filterBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
            filterBtns.forEach((b) => {
                b.classList.remove('active');
                b.setAttribute('aria-pressed', 'false');
            });
            btn.classList.add('active');
            btn.setAttribute('aria-pressed', 'true');

            const filterValue = btn.getAttribute('data-filter');
            const matching = [];

            projectCards.forEach((card) => {
                const categories = (card.getAttribute('data-category') || '').split(' ');
                const niche = card.getAttribute('data-niche') || '';
                const isMatch = filterValue === 'all' || categories.includes(filterValue) || niche === filterValue;

                if (isMatch) {
                    card.style.display = '';
                    card.style.opacity = '1';
                    card.style.transform = 'none';
                    matching.push(card);
                } else {
                    card.style.display = 'none';
                }
            });

            if (!prefersReducedMotion && typeof window.gsap !== 'undefined' && matching.length) {
                gsap.fromTo(
                    matching,
                    { opacity: 0, y: 14 },
                    { opacity: 1, y: 0, duration: 0.35, stagger: 0.05, ease: 'power2.out', clearProps: 'transform,opacity' }
                );
            }
        });
    });
}

/* -------------------------------------------------------------------------- */
/* 6. Interactive Project Case-Study Modal System                             */
/* -------------------------------------------------------------------------- */
function initModalSystem() {
    const modal = document.getElementById('project-modal');
    if (!modal) return;

    const modalTitle = document.getElementById('modal-title');
    const modalCategory = document.getElementById('modal-category');
    const modalDescription = document.getElementById('modal-description');
    const modalRole = document.getElementById('modal-role');
    const modalTech = document.getElementById('modal-tech');
    const modalLink = document.getElementById('modal-link');
    const closeBtn = document.getElementById('modal-close');

    document.querySelectorAll('[data-open-modal]').forEach((trigger) => {
        trigger.addEventListener('click', (e) => {
            e.preventDefault();
            const title = trigger.getAttribute('data-modal-title') || 'Project Overview';
            const category = trigger.getAttribute('data-modal-category') || 'Web Platform';
            const description = trigger.getAttribute('data-modal-description') || '';
            const role = trigger.getAttribute('data-modal-role') || 'Lead Developer & Architect';
            const tech = trigger.getAttribute('data-modal-tech') || 'Laravel, PHP, MySQL, Technical SEO';
            const url = trigger.getAttribute('data-modal-url') || '#';

            if (modalTitle) modalTitle.textContent = title;
            if (modalCategory) modalCategory.textContent = category;
            if (modalDescription) modalDescription.textContent = description;
            if (modalRole) modalRole.textContent = role;
            if (modalTech) modalTech.textContent = tech;

            if (modalLink) {
                if (url && url !== '#') {
                    modalLink.href = url;
                    modalLink.style.display = 'inline-flex';
                } else {
                    modalLink.style.display = 'none';
                }
            }

            modal.classList.add('active');
            modal.setAttribute('aria-hidden', 'false');
            document.body.style.overflow = 'hidden';
        });
    });

    const closeModal = () => {
        modal.classList.remove('active');
        modal.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
    };

    if (closeBtn) closeBtn.addEventListener('click', closeModal);

    modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal.classList.contains('active')) {
            closeModal();
        }
    });
}

/* -------------------------------------------------------------------------- */
/* 7. Contact Handlers, Real Async Submission & Quick Copy Toast              */
/* -------------------------------------------------------------------------- */
function initContactHandlers() {
    const copyEmailBtn = document.getElementById('copy-email-btn');
    if (copyEmailBtn) {
        copyEmailBtn.addEventListener('click', () => {
            const email = 'jin35h5uth4r@gmail.com';
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(email).then(() => {
                    showToast('Email address copied to clipboard!');
                }).catch(() => {
                    showToast('Email: ' + email);
                });
            } else {
                showToast('Email: ' + email);
            }
        });
    }

    const contactForm = document.getElementById('contact-form');
    if (contactForm) {
        contactForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const submitBtn = contactForm.querySelector('button[type="submit"]');
            const originalHtml = submitBtn ? submitBtn.innerHTML : '';
            const formData = new FormData(contactForm);

            const name = (formData.get('name') || '').toString().trim();
            const email = (formData.get('email') || '').toString().trim();
            const subject = (formData.get('subject') || 'Portfolio Inquiry').toString().trim();
            const message = (formData.get('message') || '').toString().trim();

            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Sending...';
            }

            try {
                const res = await fetch('https://formsubmit.co/ajax/jin35h5uth4r@gmail.com', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json'
                    },
                    body: JSON.stringify({
                        name,
                        email,
                        _subject: `[Portfolio] ${subject}`,
                        message
                    })
                });

                if (res.ok) {
                    showToast('Message sent successfully! I will reply soon.');
                    contactForm.reset();
                } else {
                    throw new Error('Form endpoint returned non-OK status');
                }
            } catch (_) {
                const mailtoUrl = `mailto:jin35h5uth4r@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(`From: ${name} (${email})\n\n${message}`)}`;
                window.location.href = mailtoUrl;
                showToast('Opening your email client to send message...');
            } finally {
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = originalHtml;
                }
            }
        });
    }
}

function showToast(message) {
    let toast = document.getElementById('vfx-toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'vfx-toast';
        toast.setAttribute('role', 'status');
        toast.setAttribute('aria-live', 'polite');
        toast.style.cssText = `
            position: fixed;
            bottom: 30px;
            right: 30px;
            background: linear-gradient(135deg, #34d399 0%, #22d3ee 100%);
            color: #04060c;
            font-weight: 700;
            padding: 14px 24px;
            border-radius: 12px;
            box-shadow: 0 10px 30px rgba(6, 182, 212, 0.4);
            z-index: 10000;
            transition: opacity 0.3s ease, transform 0.3s ease;
            opacity: 0;
            transform: translateY(20px);
            pointer-events: none;
        `;
        document.body.appendChild(toast);
    }

    toast.textContent = message;
    toast.style.opacity = '1';
    toast.style.transform = 'translateY(0)';

    clearTimeout(toast._hideTimer);
    toast._hideTimer = setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(20px)';
    }, 3200);
}
