(() => {
  'use strict';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------- Nav ---------- */
  const nav = $('#nav');
  const menuBtn = $('#menuBtn');
  const navLinks = $('#navLinks');
  const onScroll = () => nav.classList.toggle('solid', window.scrollY > 40);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
  const closeMenu = () => { navLinks.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); };
  menuBtn.addEventListener('click', () => {
    const open = navLinks.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', String(open));
  });
  navLinks.addEventListener('click', e => { if (e.target.closest('a')) closeMenu(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });

  /* Scroll spy */
  const linkFor = {};
  $$('.nav-links a[href^="#"]:not(.btn)').forEach(a => { linkFor[a.getAttribute('href').slice(1)] = a; });
  const spy = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      Object.values(linkFor).forEach(a => a.classList.remove('active'));
      const a = linkFor[en.target.id];
      if (a) a.classList.add('active');
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  $$('main section[id]').forEach(s => spy.observe(s));

  /* ---------- Rotating role ---------- */
  const roleEl = $('#role');
  const roles = ['Land Surveyor', 'Quantity Estimator', 'CAD & Civil 3D Drafter', 'Systems Developer'];
  if (!reduceMotion) {
    let ri = 0, ci = roles[0].length, deleting = true;
    const tick = () => {
      const word = roles[ri];
      ci += deleting ? -1 : 1;
      roleEl.textContent = word.slice(0, ci);
      let delay = deleting ? 38 : 70;
      if (!deleting && ci === word.length) { deleting = true; delay = 2200; }
      else if (deleting && ci === 0) { deleting = false; ri = (ri + 1) % roles.length; delay = 280; }
      setTimeout(tick, delay);
    };
    setTimeout(tick, 4600);
  }

  /* ---------- Contour canvas ---------- */
  const canvas = $('#contours');
  const hero = $('#home');
  const ctx = canvas.getContext('2d');
  const hills = [
    { x: 0.78, y: 0.36, r: 0.52, seed: 1.3, rings: 16 },
    { x: 0.14, y: 0.92, r: 0.40, seed: 4.1, rings: 12 },
    { x: 1.02, y: 1.02, r: 0.34, seed: 2.2, rings: 10 }
  ];
  let W = 0, H = 0, heroVisible = true;
  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = hero.clientWidth; H = hero.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw(performance.now());
  };
  function draw(now) {
    const t = now / 1000;
    const m = Math.min(W, H);
    ctx.clearRect(0, 0, W, H);
    for (const h of hills) {
      const cx = h.x * W, cy = h.y * H;
      for (let i = 1; i <= h.rings; i++) {
        const rad = h.r * m * (i / h.rings) * 1.5;
        const index = i % 5 === 0;
        ctx.beginPath();
        for (let a = 0; a <= Math.PI * 2 + 0.05; a += 0.06) {
          const k = 1
            + 0.14 * Math.sin(3 * a + h.seed + t * 0.16)
            + 0.08 * Math.sin(5 * a - h.seed * 2 - t * 0.11)
            + 0.05 * Math.sin(2 * a + i * 0.3 + t * 0.07);
          const x = cx + Math.cos(a) * rad * k;
          const y = cy + Math.sin(a) * rad * k * 0.78;
          if (a === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = index ? 'rgba(111,179,166,0.34)' : 'rgba(111,179,166,0.14)';
        ctx.lineWidth = index ? 1.4 : 1;
        ctx.stroke();
      }
    }
  }
  let last = 0;
  const loop = now => {
    if (heroVisible && now - last > 40) { draw(now); last = now; }
    requestAnimationFrame(loop);
  };
  new IntersectionObserver(([en]) => { heroVisible = en.isIntersecting; }).observe(hero);
  window.addEventListener('resize', resize);
  resize();
  if (!reduceMotion) requestAnimationFrame(loop);

  /* Coordinate readout follows the pointer */
  const rE = $('#rE'), rN = $('#rN'), rZ = $('#rZ');
  const fmt = (v, d = 3) => v.toFixed(d).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  hero.addEventListener('pointermove', e => {
    const b = hero.getBoundingClientRect();
    const px = (e.clientX - b.left) / b.width, py = (e.clientY - b.top) / b.height;
    rE.textContent = fmt(412000 + px * 850);
    rN.textContent = fmt(1806000 + (1 - py) * 480);
    const d = Math.hypot(px - hills[0].x, (py - hills[0].y) * 1.3);
    rZ.textContent = fmt(Math.max(0, 240 - d * 260));
  });

  /* ---------- Reveal + counters ---------- */
  const countUp = el => {
    const end = +el.dataset.count, suffix = el.dataset.suffix || '';
    if (reduceMotion) { el.textContent = end + suffix; return; }
    const t0 = performance.now(), dur = 1100;
    const step = now => {
      const p = Math.min(1, (now - t0) / dur);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))) + suffix;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      en.target.classList.add('in');
      if (en.target.dataset.count) countUp(en.target);
      io.unobserve(en.target);
    });
  }, { threshold: 0.12 });
  $$('.reveal, [data-count]').forEach(el => io.observe(el));

  /* ---------- Intro video with chapter flow ---------- */
  const video = $('#introVideo');
  if (video) {
    const frame = $('#viewfinder');
    const chapters = $$('#flow li');
    const starts = chapters.map(li => +li.dataset.t);
    const sync = () => {
      const t = video.currentTime, dur = video.duration || 59;
      const live = frame.classList.contains('started');
      let idx = 0;
      starts.forEach((s, i) => { if (t >= s) idx = i; });
      chapters.forEach((li, i) => {
        li.classList.toggle('active', live && i === idx);
        li.classList.toggle('done', live && i < idx);
        const end = i < starts.length - 1 ? starts[i + 1] : dur;
        const p = !live || i > idx ? 0 : i < idx ? 1 : Math.min(1, (t - starts[i]) / (end - starts[i]));
        $('.bar', li).style.width = (p * 100) + '%';
      });
    };
    video.addEventListener('timeupdate', sync);
    video.addEventListener('seeked', sync);
    video.addEventListener('play', () => { frame.classList.add('started', 'playing'); sync(); });
    video.addEventListener('pause', () => frame.classList.remove('playing'));
    video.addEventListener('ended', () => { frame.classList.remove('playing', 'started'); sync(); });
    $('#introPlay').addEventListener('click', () => video.play());
    chapters.forEach((li, i) => $('button', li).addEventListener('click', () => {
      video.currentTime = starts[i];
      video.play();
    }));
  }

  /* ---------- Project filter ---------- */
  const filters = $$('.filter');
  const projects = $$('.project');
  filters.forEach(btn => btn.addEventListener('click', () => {
    filters.forEach(b => b.classList.toggle('on', b === btn));
    const f = btn.dataset.filter;
    projects.forEach(p => {
      p.classList.toggle('hide', f !== 'all' && p.dataset.cat !== f);
      p.classList.add('in');
    });
  }));

  /* ---------- Earthwork volume calculator ---------- */
  const rowsEl = $('#volRows'), totalEl = $('#volTotal'), metaEl = $('#volMeta'), chart = $('#volChart');
  let rows = [
    { sta: 0, area: 12.5 }, { sta: 20, area: 18.2 }, { sta: 40, area: 15.6 }, { sta: 60, area: 9.8 }, { sta: 80, area: 4.1 }
  ];
  const num = v => { const n = parseFloat(v); return Number.isFinite(n) ? n : 0; };
  const f2 = n => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  function compute() {
    let total = 0;
    const vols = rows.map((r, i) => {
      if (i === rows.length - 1) return null;
      const L = rows[i + 1].sta - r.sta;
      const v = L > 0 ? (r.area + rows[i + 1].area) / 2 * L : 0;
      total += v;
      return v;
    });
    $$('td.vol', rowsEl).forEach((td, i) => { td.textContent = vols[i] === null ? '—' : f2(vols[i]); });
    totalEl.textContent = f2(total);
    const len = rows.length > 1 ? rows[rows.length - 1].sta - rows[0].sta : 0;
    const ordered = rows.every((r, i) => i === 0 || r.sta > rows[i - 1].sta);
    metaEl.textContent = ordered
      ? `${rows.length} stations · ${f2(len)} m alignment`
      : 'Stations must increase from top to bottom';
    drawChart();
  }

  function drawChart() {
    const w = 320, h = 120, pad = 10;
    const maxA = Math.max(1, ...rows.map(r => r.area));
    const s0 = rows[0] ? rows[0].sta : 0;
    const span = Math.max(1, (rows[rows.length - 1] ? rows[rows.length - 1].sta : 1) - s0);
    const pts = rows.map(r => [pad + (r.sta - s0) / span * (w - pad * 2), h - pad - r.area / maxA * (h - pad * 2)]);
    const line = pts.map(p => p.map(n => n.toFixed(1)).join(',')).join(' ');
    const area = pts.length ? `${pad},${h - pad} ${line} ${w - pad},${h - pad}` : '';
    chart.innerHTML =
      `<line x1="${pad}" y1="${h - pad}" x2="${w - pad}" y2="${h - pad}" stroke="rgba(255,255,255,.25)"/>` +
      `<polygon points="${area}" fill="rgba(255,106,26,.18)"/>` +
      `<polyline points="${line}" fill="none" stroke="#ff6a1a" stroke-width="2" stroke-linejoin="round"/>` +
      pts.map(p => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3" fill="#ff6a1a"/>`).join('');
  }

  function render() {
    rowsEl.innerHTML = '';
    rows.forEach((r, i) => {
      const tr = document.createElement('tr');
      tr.innerHTML =
        `<td><input type="number" step="any" inputmode="decimal" value="${r.sta}" aria-label="Station ${i + 1} chainage in metres"></td>` +
        `<td><input type="number" step="any" min="0" inputmode="decimal" value="${r.area}" aria-label="Station ${i + 1} section area in square metres"></td>` +
        `<td class="vol">—</td>` +
        `<td><button class="rm" type="button" aria-label="Remove station ${i + 1}">×</button></td>`;
      const [staIn, areaIn] = $$('input', tr);
      staIn.addEventListener('input', () => { r.sta = num(staIn.value); compute(); });
      areaIn.addEventListener('input', () => { r.area = Math.max(0, num(areaIn.value)); compute(); });
      $('.rm', tr).addEventListener('click', () => {
        if (rows.length <= 2) return;
        rows.splice(i, 1); render();
      });
      rowsEl.appendChild(tr);
    });
    compute();
  }
  $('#addRow').addEventListener('click', () => {
    const lastRow = rows[rows.length - 1];
    const gap = rows.length > 1 ? lastRow.sta - rows[rows.length - 2].sta : 20;
    rows.push({ sta: lastRow.sta + (gap > 0 ? gap : 20), area: lastRow.area });
    render();
  });
  render();

  $('#yr').textContent = new Date().getFullYear();
})();
