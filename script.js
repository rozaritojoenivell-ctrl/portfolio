(() => {
  'use strict';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------- Nav ---------- */
  const nav = $('#nav');
  const menuBtn = $('#menuBtn');
  const navLinks = $('#navLinks');
  const progress = $('#progress');
  const hireBar = $('#hireBar');
  let contactVisible = false;
  const onScroll = () => {
    const y = window.scrollY;
    nav.classList.toggle('solid', y > 40);
    const max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
    hireBar.classList.toggle('show', y > window.innerHeight * 0.7 && !contactVisible);
    dock.classList.toggle('show', y > window.innerHeight * 0.5);
    const tb = timeline.getBoundingClientRect();
    const p = Math.max(0, Math.min(1, (window.innerHeight * 0.55 - tb.top) / tb.height));
    timeline.style.setProperty('--p', p.toFixed(4));
    const lineY = tb.top + 8 + (tb.height - 16) * p;
    stations.forEach(li => li.classList.toggle('passed', li.getBoundingClientRect().top + 26 <= lineY));
  };
  const dock = $('#dock');
  const timeline = $('.timeline');
  const stations = $$('.timeline li:not(.tl-marker)');
  new IntersectionObserver(([en]) => { contactVisible = en.isIntersecting; onScroll(); }).observe($('#contact'));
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
  const spyLinks = $$('.nav-links a[href^="#"]:not(.btn), .dock a');
  spyLinks.forEach(a => { (linkFor[a.getAttribute('href').slice(1)] ||= []).push(a); });
  const spy = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      spyLinks.forEach(a => a.classList.remove('active'));
      (linkFor[en.target.id] || []).forEach(a => a.classList.add('active'));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  $$('main section[id]').forEach(s => spy.observe(s));

  /* ---------- Rotating role ---------- */
  const roleEl = $('#role');
  const roles = ['Land Surveyor?', 'Quantity Estimator?', 'Architectural Drafter?', 'CAD & Civil 3D Drafter?', 'Systems Developer?'];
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

  /* ---------- 3D tilt on cards ---------- */
  if (!reduceMotion && window.matchMedia('(hover: hover)').matches) {
    $$('.card, .project, .disc, .why, .cred').forEach(el => {
      el.addEventListener('pointermove', e => {
        const b = el.getBoundingClientRect();
        const rx = ((e.clientY - b.top) / b.height - 0.5) * -7, ry = ((e.clientX - b.left) / b.width - 0.5) * 7;
        el.classList.add('tilt');
        el.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-4px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
  }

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

  /* ---------- Tool tabs ---------- */
  const tabs = $$('.tab');
  const selectTab = tab => tabs.forEach(t => {
    const on = t === tab;
    t.classList.toggle('on', on);
    t.setAttribute('aria-selected', String(on));
    t.tabIndex = on ? 0 : -1;
    $('#panel-' + t.dataset.tab).hidden = !on;
  });
  tabs.forEach((tab, i) => {
    tab.tabIndex = i === 0 ? 0 : -1;
    tab.addEventListener('click', () => selectTab(tab));
    tab.addEventListener('keydown', e => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      selectTab(next); next.focus();
    });
  });
  const f3 = n => n.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- Area by coordinates ---------- */
  const ptRows = $('#ptRows'), areaTotal = $('#areaTotal'), areaMeta = $('#areaMeta'), areaPlot = $('#areaPlot');
  let pts = [
    { e: 1000, n: 5000 }, { e: 1042.5, n: 5008.2 }, { e: 1051.3, n: 5046.7 }, { e: 1012.8, n: 5061.4 }, { e: 992.4, n: 5031.9 }
  ];
  function areaCompute() {
    const o = pts[0];
    let twice = 0, per = 0;
    pts.forEach((p, i) => {
      const q = pts[(i + 1) % pts.length];
      twice += (p.e - o.e) * (q.n - o.n) - (q.e - o.e) * (p.n - o.n);
      per += Math.hypot(q.e - p.e, q.n - p.n);
    });
    const area = Math.abs(twice) / 2;
    areaTotal.textContent = f2(area);
    areaMeta.textContent = `${(area / 10000).toFixed(4)} ha · perimeter ${f2(per)} m · ${pts.length} points`;
    const w = 320, h = 200, pad = 26;
    const es = pts.map(p => p.e), ns = pts.map(p => p.n);
    const minE = Math.min(...es), minN = Math.min(...ns);
    const spanE = Math.max(...es) - minE, spanN = Math.max(...ns) - minN;
    const sc = Math.min((w - pad * 2) / Math.max(spanE, 1e-9), (h - pad * 2) / Math.max(spanN, 1e-9));
    const offX = (w - spanE * sc) / 2, offY = (h - spanN * sc) / 2;
    const xy = pts.map(p => [offX + (p.e - minE) * sc, h - offY - (p.n - minN) * sc]);
    const cx = xy.reduce((s, p) => s + p[0], 0) / xy.length, cy = xy.reduce((s, p) => s + p[1], 0) / xy.length;
    areaPlot.innerHTML =
      `<polygon points="${xy.map(p => p.map(n => n.toFixed(1)).join(',')).join(' ')}" fill="rgba(255,106,26,.18)" stroke="#ff6a1a" stroke-width="2" stroke-linejoin="round"/>` +
      xy.map((p, i) => {
        const d = Math.hypot(p[0] - cx, p[1] - cy) || 1;
        const lx = p[0] + (p[0] - cx) / d * 13, ly = p[1] + (p[1] - cy) / d * 13 + 4;
        return `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3.5" fill="#ff6a1a"/>` +
          `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" font-size="11" font-family="JetBrains Mono, monospace" fill="#6fb3a6">P${i + 1}</text>`;
      }).join('');
  }
  function areaRender() {
    ptRows.innerHTML = '';
    pts.forEach((p, i) => {
      const tr = document.createElement('tr');
      tr.innerHTML =
        `<td class="lbl">P${i + 1}</td>` +
        `<td><input type="number" step="any" inputmode="decimal" value="${p.e}" aria-label="Point ${i + 1} easting in metres"></td>` +
        `<td><input type="number" step="any" inputmode="decimal" value="${p.n}" aria-label="Point ${i + 1} northing in metres"></td>` +
        `<td><button class="rm" type="button" aria-label="Remove point ${i + 1}">×</button></td>`;
      const [eIn, nIn] = $$('input', tr);
      eIn.addEventListener('input', () => { p.e = num(eIn.value); areaCompute(); });
      nIn.addEventListener('input', () => { p.n = num(nIn.value); areaCompute(); });
      $('.rm', tr).addEventListener('click', () => {
        if (pts.length <= 3) return;
        pts.splice(i, 1); areaRender();
      });
      ptRows.appendChild(tr);
    });
    areaCompute();
  }
  $('#addPt').addEventListener('click', () => {
    const a = pts[pts.length - 1], b = pts[0];
    pts.push({ e: +((a.e + b.e) / 2).toFixed(3), n: +((a.n + b.n) / 2).toFixed(3) });
    areaRender();
  });
  areaRender();

  /* ---------- Bearing and distance (inverse) ---------- */
  const invIn = ['invE1', 'invN1', 'invE2', 'invN2'].map(id => $('#' + id));
  const dms = secs => {
    const d = Math.floor(secs / 3600), m = Math.floor((secs % 3600) / 60), s = secs % 60;
    return `${d}°${String(m).padStart(2, '0')}′${String(s).padStart(2, '0')}″`;
  };
  function invCompute() {
    const [e1, n1, e2, n2] = invIn.map(el => num(el.value));
    const dE = e2 - e1, dN = n2 - n1, dist = Math.hypot(dE, dN);
    $('#invDist').textContent = f3(dist);
    $('#invD').textContent = `${f3(dE)} / ${f3(dN)}`;
    const plot = $('#invPlot');
    const dial = '<circle cx="160" cy="60" r="46" fill="none" stroke="rgba(255,255,255,.22)"/>' +
      '<path d="M160 8v12M160 100v12M108 60h12M200 60h12" stroke="rgba(255,255,255,.35)"/>' +
      '<text x="222" y="64" font-size="11" font-family="JetBrains Mono, monospace" fill="rgba(255,255,255,.55)">E</text>' +
      '<text x="92" y="64" font-size="11" font-family="JetBrains Mono, monospace" fill="rgba(255,255,255,.55)">W</text>' +
      '<text x="168" y="13" font-size="11" font-family="JetBrains Mono, monospace" fill="#6fb3a6">N</text>';
    if (dist === 0) {
      $('#invAz').textContent = '—'; $('#invBrg').textContent = '—';
      plot.innerHTML = dial;
      return;
    }
    let az = Math.atan2(dE, dN) * 180 / Math.PI;
    if (az < 0) az += 360;
    const s = Math.round(az * 3600) % 1296000;
    $('#invAz').textContent = dms(s);
    $('#invBrg').textContent =
      s <= 324000 ? `N ${dms(s)} E` :
      s <= 648000 ? `S ${dms(648000 - s)} E` :
      s <= 972000 ? `S ${dms(s - 648000)} W` : `N ${dms(1296000 - s)} W`;
    plot.innerHTML = dial +
      `<g transform="rotate(${az.toFixed(3)} 160 60)"><path d="M160 60V20" stroke="#ff6a1a" stroke-width="2.5" stroke-linecap="round"/><path d="M160 12l-6 11h12z" fill="#ff6a1a"/></g>` +
      '<circle cx="160" cy="60" r="3.5" fill="#fff"/>';
  }
  invIn.forEach(el => el.addEventListener('input', invCompute));
  invCompute();

  /* ---------- Concrete take-off ---------- */
  const concRows = $('#concRows'), concTotal = $('#concTotal'), concMeta = $('#concMeta'), concChart = $('#concChart'), concWaste = $('#concWaste');
  let items = [
    { name: 'Footing', l: 1.2, w: 1.2, h: 0.3, q: 8 },
    { name: 'Column', l: 0.3, w: 0.3, h: 3, q: 8 },
    { name: 'Slab on grade', l: 6, w: 4, h: 0.1, q: 1 }
  ];
  function concCompute() {
    const vols = items.map(it => it.l * it.w * it.h * it.q);
    const net = vols.reduce((a, b) => a + b, 0);
    const waste = Math.max(0, num(concWaste.value));
    $$('td.vol', concRows).forEach((td, i) => { td.textContent = f2(vols[i]); });
    concTotal.textContent = f2(net * (1 + waste / 100));
    concMeta.textContent = `net ${f2(net)} m³ + ${waste}% waste · ${items.length} items`;
    const maxV = Math.max(1e-9, ...vols), rowH = Math.min(26, 104 / items.length);
    concChart.innerHTML = items.map((it, i) => {
      const y = 3 + i * rowH, bw = Math.max(2, vols[i] / maxV * 200);
      return `<text x="0" y="${(y + rowH * 0.62).toFixed(1)}" font-size="10.5" font-family="JetBrains Mono, monospace" fill="rgba(255,255,255,.6)">${esc(it.name).slice(0, 14)}</text>` +
        `<rect x="106" y="${(y + 3).toFixed(1)}" width="${bw.toFixed(1)}" height="${(rowH - 8).toFixed(1)}" rx="3" fill="#ff6a1a"/>`;
    }).join('');
  }
  function concRender() {
    concRows.innerHTML = '';
    items.forEach((it, i) => {
      const tr = document.createElement('tr');
      const cell = (k, label) => `<td><input type="number" step="any" min="0" inputmode="decimal" value="${it[k]}" data-k="${k}" aria-label="Item ${i + 1} ${label}"></td>`;
      tr.innerHTML =
        `<td><input class="txt" type="text" value="${esc(it.name)}" aria-label="Item ${i + 1} name"></td>` +
        cell('l', 'length in metres') + cell('w', 'width in metres') + cell('h', 'height or thickness in metres') + cell('q', 'quantity') +
        `<td class="vol">—</td>` +
        `<td><button class="rm" type="button" aria-label="Remove item ${i + 1}">×</button></td>`;
      $('.txt', tr).addEventListener('input', e => { it.name = e.target.value; concCompute(); });
      $$('input[data-k]', tr).forEach(inp => inp.addEventListener('input', () => { it[inp.dataset.k] = Math.max(0, num(inp.value)); concCompute(); }));
      $('.rm', tr).addEventListener('click', () => {
        if (items.length <= 1) return;
        items.splice(i, 1); concRender();
      });
      concRows.appendChild(tr);
    });
    concCompute();
  }
  $('#addConc').addEventListener('click', () => { items.push({ name: 'Beam', l: 4, w: 0.25, h: 0.4, q: 1 }); concRender(); });
  concWaste.addEventListener('input', concCompute);
  concRender();

  /* ---------- Copy portfolio link ---------- */
  const copyBtn = $('#copyLink');
  if (navigator.clipboard) {
    copyBtn.addEventListener('click', () => {
      navigator.clipboard.writeText(location.origin + location.pathname).then(() => {
        copyBtn.textContent = 'Link Copied ✓';
        setTimeout(() => { copyBtn.textContent = 'Copy Portfolio Link'; }, 2200);
      }).catch(() => {});
    });
  } else {
    copyBtn.hidden = true;
  }

  $('#yr').textContent = new Date().getFullYear();
})();
