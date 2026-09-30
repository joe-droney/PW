/* Shared interactions for every page. No libraries needed. */
(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;

  /* ---- Nav: shrink on scroll + mobile menu ---- */
  const nav = document.querySelector('.nav');
  if (nav) {
    const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    const toggle = nav.querySelector('.nav__toggle');
    toggle?.addEventListener('click', () => {
      const open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(open));
    });
    nav.querySelectorAll('.nav__links a').forEach((a) =>
      a.addEventListener('click', () => {
        nav.classList.remove('is-open');
        toggle?.setAttribute('aria-expanded', 'false');
      })
    );
  }

  /* ---- Split headings into words for the rise-in animation ---- */
  document.querySelectorAll('[data-split]').forEach((el) => {
    let i = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((child) => {
        if (child.nodeType === Node.TEXT_NODE) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.append(' '); return; }
            const outer = document.createElement('span');
            outer.className = 'split-word';
            const inner = document.createElement('span');
            inner.style.setProperty('--i', i++);
            if (node.classList.contains('gradient-text')) inner.className = 'gradient-text';
            inner.textContent = part;
            outer.append(inner);
            frag.append(outer);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === Node.ELEMENT_NODE && child.tagName !== 'BR') {
          walk(child);
        }
      });
    };
    el.setAttribute('aria-label', el.textContent.trim().replace(/\s+/g, ' '));
    walk(el);
  });

  /* ---- Staggered children ---- */
  document.querySelectorAll('[data-stagger]').forEach((group) => {
    const step = Number(group.dataset.stagger) || 90;
    [...group.children].forEach((child, idx) => {
      if (!child.hasAttribute('data-reveal')) child.setAttribute('data-reveal', '');
      child.style.setProperty('--d', `${idx * step}ms`);
    });
  });

  /* ---- Scroll reveal ---- */
  const revealEls = document.querySelectorAll('[data-reveal], .tl-item');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -10% 0px', threshold: 0.08 }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  /* ---- Scroll-linked effects: progress bar, parallax, timeline fill ---- */
  const progress = document.querySelector('.progress');
  const parallax = reduceMotion ? [] : [...document.querySelectorAll('[data-parallax]')];
  const timeline = document.querySelector('.timeline');
  let ticking = false;

  const update = () => {
    const vh = window.innerHeight;
    if (progress) {
      const max = document.documentElement.scrollHeight - vh;
      progress.style.transform = `scaleX(${max > 0 ? Math.min(window.scrollY / max, 1) : 0})`;
    }
    parallax.forEach((el) => {
      const r = el.getBoundingClientRect();
      const speed = Number(el.dataset.parallax) || 0.1;
      const offset = (r.top + r.height / 2 - vh / 2) * -speed;
      el.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
    });
    if (timeline) {
      const r = timeline.getBoundingClientRect();
      const fill = (vh * 0.6 - r.top) / r.height;
      timeline.style.setProperty('--fill', Math.max(0, Math.min(1, fill)).toFixed(3));
    }
    ticking = false;
  };
  const requestUpdate = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  };
  if (progress || parallax.length || timeline) {
    update();
    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate);
  }

  /* ---- Cursor spotlight + gentle 3D tilt on project cards ---- */
  if (finePointer && !reduceMotion) {
    document.querySelectorAll('.work-card').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        card.style.setProperty('--mx', `${x * 100}%`);
        card.style.setProperty('--my', `${y * 100}%`);
        card.style.transform = `perspective(1000px) rotateX(${(0.5 - y) * 4}deg) rotateY(${(x - 0.5) * 5}deg) translateY(-4px)`;
      });
      card.addEventListener('pointerleave', () => {
        card.style.transform = '';
      });
    });
  }

  /* ---- Filters (Projects + Experience pages) ---- */
  document.querySelectorAll('.filters').forEach((bar) => {
    const scope = document.querySelector(bar.dataset.target);
    if (!scope) return;
    bar.addEventListener('click', (e) => {
      const btn = e.target.closest('.filter');
      if (!btn) return;
      bar.querySelectorAll('.filter').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      const value = btn.dataset.value;
      const apply = () => {
        scope.querySelectorAll('[data-filter-item]').forEach((item) => {
          const tags = item.dataset.filterItem.split(' ');
          item.classList.toggle('is-hidden', value !== 'all' && !tags.includes(value));
        });
        window.dispatchEvent(new Event('scroll'));
      };
      if (document.startViewTransition && !reduceMotion) document.startViewTransition(apply);
      else apply();
    });
  });

  /* ---- Lightbox for screenshots ---- */
  const zoomables = document.querySelectorAll('[data-zoom]');
  if (zoomables.length && typeof HTMLDialogElement === 'function') {
    const dlg = document.createElement('dialog');
    dlg.className = 'lightbox';
    dlg.innerHTML = '<button class="lightbox__close" aria-label="Close image">&times;</button><img alt="">';
    document.body.append(dlg);
    const img = dlg.querySelector('img');
    zoomables.forEach((el) => {
      el.setAttribute('tabindex', '0');
      el.setAttribute('role', 'button');
      const open = () => {
        img.src = el.dataset.zoom || el.src;
        img.alt = el.alt;
        dlg.showModal();
      };
      el.addEventListener('click', open);
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
      });
    });
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg || e.target.closest('.lightbox__close')) dlg.close();
    });
  }

  /* ---- Footer year ---- */
  document.querySelectorAll('[data-year]').forEach((el) => (el.textContent = new Date().getFullYear()));
})();
