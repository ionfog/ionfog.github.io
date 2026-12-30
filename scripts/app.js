/**
 * IONFOG v5 — Crisp Native Scroll + 65,000-Particle Volumetric Engine Controller
 */

import { ARCHIVE_ITEMS, CHAPTERS, IDENTITY, STAGES, WAVE_MODES } from '../data/showcase.js';
import { initIonEngine } from './ion-engine.js';

const BLUEPRINTS = {
  lattice: `
    <svg class="blueprint-svg" viewBox="0 0 420 44" fill="none" aria-hidden="true">
      <line x1="20" y1="22" x2="400" y2="22" stroke="rgba(124,184,240,0.45)" stroke-width="1.2" class="bp-flow" />
      <rect x="20" y="9" width="64" height="26" rx="2" fill="#04070f" stroke="rgba(229,207,168,0.65)" />
      <rect x="122" y="9" width="64" height="26" rx="2" fill="#04070f" stroke="rgba(255,255,255,0.28)" />
      <rect x="224" y="9" width="74" height="26" rx="2" fill="#04070f" stroke="rgba(124,184,240,0.65)" />
      <rect x="336" y="9" width="64" height="26" rx="2" fill="#04070f" stroke="rgba(255,255,255,0.28)" />
      <text x="52" y="25" text-anchor="middle" fill="#e5cfa8" font-size="8.5" font-family="JetBrains Mono, monospace">HOST</text>
      <text x="154" y="25" text-anchor="middle" fill="#f2f5fa" font-size="8.5" font-family="JetBrains Mono, monospace">RUNTIME</text>
      <text x="261" y="25" text-anchor="middle" fill="#7cb8f0" font-size="8.5" font-family="JetBrains Mono, monospace">CONTAINER</text>
      <text x="368" y="25" text-anchor="middle" fill="#f2f5fa" font-size="8.5" font-family="JetBrains Mono, monospace">INGRESS</text>
    </svg>
  `,
  dome: `
    <svg class="blueprint-svg" viewBox="0 0 420 44" fill="none" aria-hidden="true">
      <line x1="36" y1="22" x2="384" y2="22" stroke="rgba(229,207,168,0.5)" stroke-width="1.2" class="bp-flow" />
      <rect x="30" y="9" width="44" height="26" rx="2" fill="#04070f" stroke="rgba(229,207,168,0.7)" />
      <rect x="136" y="9" width="44" height="26" rx="2" fill="#04070f" stroke="rgba(124,184,240,0.65)" />
      <rect x="242" y="9" width="44" height="26" rx="2" fill="#04070f" stroke="rgba(255,255,255,0.35)" />
      <rect x="346" y="9" width="44" height="26" rx="2" fill="#04070f" stroke="rgba(229,207,168,0.7)" />
      <text x="52" y="25" text-anchor="middle" fill="#e5cfa8" font-size="8" font-family="JetBrains Mono, monospace">ID</text>
      <text x="158" y="25" text-anchor="middle" fill="#7cb8f0" font-size="8" font-family="JetBrains Mono, monospace">ACL</text>
      <text x="264" y="25" text-anchor="middle" fill="#f2f5fa" font-size="8" font-family="JetBrains Mono, monospace">TLS</text>
      <text x="368" y="25" text-anchor="middle" fill="#e5cfa8" font-size="8" font-family="JetBrains Mono, monospace">SEG</text>
    </svg>
  `,
  wave: `
    <svg class="blueprint-svg" viewBox="0 0 420 44" fill="none" aria-hidden="true">
      <path d="M12 22 Q 46 5, 80 22 T 148 22 T 216 22 T 284 22 T 352 22 T 408 22" stroke="rgba(124,184,240,0.78)" stroke-width="1.4" class="bp-flow" />
      <path d="M12 22 Q 58 38, 104 22 T 196 22 T 288 22 T 380 22" stroke="rgba(229,207,168,0.45)" stroke-width="1" />
    </svg>
  `,
};

document.addEventListener('DOMContentLoaded', () => {
  const toastEl = document.getElementById('toast');
  let toastTimer = null;
  const notify = (msg) => {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-show'), 1900);
  };

  // 1. Hydrate content & UI chrome
  hydrateStatic();
  renderStepper();
  renderDynamicStations();
  renderArchiveMatrix();

  // 2. Initialize 65,000-particle GPU WebGL engine
  const ion = initIonEngine(document.getElementById('ionStage'));

  // 3. Smooth section jump triggers
  const jumpToStage = (idx) => {
    document.getElementById(`stage-${idx}`)?.scrollIntoView({ behavior: 'smooth' });
  };
  document.querySelectorAll('[data-jump-stage]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      jumpToStage(el.dataset.jumpStage);
    });
  });

  // 4. High-contrast shockwave pulse (Capture Spacebar so page NEVER scrolls!)
  const firePulse = () => {
    ion.triggerPulse();
    notify('ION SHOCKWAVE DISPATCHED');
  };
  document.getElementById('pulseBtn')?.addEventListener('click', (e) => {
    firePulse();
    e.currentTarget.blur();
  });
  document.getElementById('heroPulseBtn')?.addEventListener('click', (e) => {
    firePulse();
    e.currentTarget.blur();
  });

  const modalBackdrop = document.getElementById('specModalBackdrop');
  const handleSpaceKey = (e) => {
    const isSpace = e.code === 'Space' || e.key === ' ' || e.key === 'Spacebar' || e.keyCode === 32;
    if (!isSpace) return;
    if (modalBackdrop?.classList.contains('is-open')) return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'keydown' && !e.repeat) {
      firePulse();
    }
  };
  document.addEventListener('keydown', handleSpaceKey, { capture: true, passive: false });
  document.addEventListener('keyup', handleSpaceKey, { capture: true, passive: false });

  // 5. Print / CV handler
  const handlePrint = () => {
    if (IDENTITY.pdfUrl) {
      window.open(IDENTITY.pdfUrl, '_blank', 'noreferrer');
      return;
    }
    window.print();
  };
  document.getElementById('topPrintBtn')?.addEventListener('click', handlePrint);
  document.getElementById('heroPrintBtn')?.addEventListener('click', handlePrint);
  document.getElementById('finalePrintBtn')?.addEventListener('click', handlePrint);

  // 6. Stage 03 live wavefield shader controls
  initWaveControls(ion);

  // 7. Stage 04 hover-to-preview + Spec Modal
  const modalApi = initSpecModal();
  document.querySelectorAll('.archive-tile').forEach((tile) => {
    const idx = Number(tile.dataset.stagePreview);
    tile.addEventListener('pointerenter', () => ion.setPreviewStage(idx));
    tile.addEventListener('pointerleave', () => ion.setPreviewStage(null));
    tile.addEventListener('click', () => {
      ion.setPreviewStage(null);
      modalApi.open(tile.dataset.archiveId);
    });
  });

  // 8. Cursor spotlight sheen on glass panels
  document.querySelectorAll('.glass-panel').forEach((panel) => {
    panel.addEventListener('pointermove', (e) => {
      const rect = panel.getBoundingClientRect();
      panel.style.setProperty('--mx', `${e.clientX - rect.left}px`);
      panel.style.setProperty('--my', `${e.clientY - rect.top}px`);
    });
  });

  // 9. Continuous native scroll -> smooth WebGL stage & velocity sync
  const sections = Array.from(document.querySelectorAll('[data-stage-index]'));
  const stepperBtns = Array.from(document.querySelectorAll('.stage-dot-btn'));
  const railStageName = document.getElementById('railStageName');
  const railDepthPct = document.getElementById('railDepthPct');
  const zProgressFill = document.getElementById('zProgressFill');

  let lastScrollY = window.scrollY;
  let lastScrollTime = performance.now();

  function syncScroll() {
    const now = performance.now();
    const dy = window.scrollY - lastScrollY;
    const dt = Math.max(8, now - lastScrollTime);
    const vel = dy / dt;
    lastScrollY = window.scrollY;
    lastScrollTime = now;

    const viewMid = window.scrollY + window.innerHeight * 0.48;
    let stage = 0;

    for (let i = 0; i < sections.length - 1; i++) {
      const a = sections[i].offsetTop + sections[i].offsetHeight * 0.5;
      const b = sections[i + 1].offsetTop + sections[i + 1].offsetHeight * 0.5;
      if (viewMid >= a && viewMid <= b) {
        stage = i + (viewMid - a) / Math.max(1, b - a);
        break;
      }
      if (viewMid > b) stage = i + 1;
    }

    ion.setScrollState(stage, vel * 0.7);

    const activeIdx = Math.round(Math.max(0, Math.min(4, stage)));
    stepperBtns.forEach((btn, i) => btn.classList.toggle('is-active', i === activeIdx));
    if (railStageName) {
      const meta = STAGES[activeIdx];
      railStageName.textContent = `${meta.code} · ${meta.name}`;
    }

    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const ratio = Math.max(0, Math.min(1, window.scrollY / maxScroll));
    if (zProgressFill) zProgressFill.style.transform = `scaleY(${ratio})`;
    if (railDepthPct) railDepthPct.textContent = `DEPTH ${String(Math.round(ratio * 100)).padStart(2, '0')}%`;
  }

  window.addEventListener('scroll', syncScroll, { passive: true });
  window.addEventListener('resize', syncScroll);
  syncScroll();

  // 10. Live UTC+8 clock
  startClock(document.getElementById('railClock'));
});

function hydrateStatic() {
  const set = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };
  set('heroEyebrow', IDENTITY.heroEyebrow);
  set('heroTitleEn', IDENTITY.heroTitleEn);
  set('heroTitleZh', IDENTITY.heroTitleZh);
  set('heroLead', IDENTITY.heroLead);
  set('finaleEyebrow', IDENTITY.finaleEyebrow);
  set('finaleTitle', IDENTITY.finaleTitle);
  set('finaleLead', IDENTITY.finaleLead);
}

function renderStepper() {
  const nav = document.getElementById('stageStepper');
  if (!nav) return;
  nav.innerHTML = STAGES.map(
    (s) =>
      `<button type="button" class="stage-dot-btn ${s.index === 0 ? 'is-active' : ''}" data-jump-stage="${s.index}">${s.code}</button>`
  ).join('');
}

function renderDynamicStations() {
  const host = document.getElementById('dynamicStations');
  if (!host) return;
  host.innerHTML = CHAPTERS.map(
    (ch) => `
    <section class="scroll-stage" id="stage-${ch.stageIndex}" data-stage-index="${ch.stageIndex}">
      <div class="frame">
        <div class="chapter-row ${ch.align === 'right' ? 'align-right' : ''}">
          <article class="glass-panel arch-frame">
            <span class="tick tl" aria-hidden="true"></span>
            <span class="tick tr" aria-hidden="true"></span>
            <span class="tick bl" aria-hidden="true"></span>
            <span class="tick br" aria-hidden="true"></span>
            <div class="panel-inner">
              <div class="panel-kicker">
                <span class="meta">${ch.category}</span>
                <span class="panel-code tabular">${ch.code}</span>
              </div>
              <h2 class="panel-title-zh">${ch.titleZh}</h2>
              <p class="panel-title-en">${ch.titleEn}</p>
              <p class="panel-summary">${ch.summary}</p>

              <div class="blueprint-box">
                ${BLUEPRINTS[ch.blueprint] || ''}
                <span class="blueprint-caption mono">${ch.schematic}</span>
              </div>

              ${
                ch.interactiveWave
                  ? `
                <div class="wave-controls" id="waveControls">
                  <div class="wave-mode-row" role="group" aria-label="波场模式控制">
                    ${WAVE_MODES.map(
                      (m, idx) => `
                      <button type="button" class="wave-mode-btn ${idx === 0 ? 'is-active' : ''}" data-wave-mode="${m.id}">
                        ${m.label}
                      </button>
                    `
                    ).join('')}
                  </div>
                  <div>
                    <div class="slider-header">
                      <span>TURBULENCE · 波场湍流强度</span>
                      <span class="tabular" id="turbReadout">0.22</span>
                    </div>
                    <input type="range" min="0" max="1" step="0.02" value="0.22" class="ion-slider" id="turbSlider" aria-label="波场湍流强度" />
                  </div>
                  <p class="wave-note" id="waveNote">${WAVE_MODES[0].note}</p>
                </div>
              `
                  : ''
              }

              <div class="spec-list">
                ${ch.specs
                  .map(
                    (s) => `
                  <div class="spec-row">
                    <span class="spec-key">${s.label}</span>
                    <p class="spec-val">${s.text}</p>
                  </div>
                `
                  )
                  .join('')}
              </div>

              <div class="tag-row">
                ${ch.tags.map((t) => `<span class="chip">${t}</span>`).join('')}
              </div>

              <div class="panel-footer">
                <span>${ch.repoStatus}</span>
                <a href="${ch.repoUrl}" target="_blank" rel="noreferrer" class="hud-link">GITHUB ↗</a>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  `
  ).join('');
}

function initWaveControls(ion) {
  const slider = document.getElementById('turbSlider');
  const readout = document.getElementById('turbReadout');
  const noteEl = document.getElementById('waveNote');

  document.querySelectorAll('[data-wave-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const found = WAVE_MODES.find((m) => m.id === btn.dataset.waveMode);
      if (!found) return;
      document.querySelectorAll('[data-wave-mode]').forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      ion.setWaveParams({ mode: found.waveMode, turbulence: found.turbulence });
      if (slider) slider.value = String(found.turbulence);
      if (readout) readout.textContent = found.turbulence.toFixed(2);
      if (noteEl) noteEl.textContent = found.note;
    });
  });

  slider?.addEventListener('input', (e) => {
    const val = Number(e.target.value);
    ion.setWaveParams({ turbulence: val });
    if (readout) readout.textContent = val.toFixed(2);
  });
}

function renderArchiveMatrix() {
  const host = document.getElementById('archiveMatrix');
  if (!host) return;
  host.innerHTML = ARCHIVE_ITEMS.map(
    (item) => `
    <button type="button" class="archive-tile arch-frame" data-archive-id="${item.id}" data-stage-preview="${item.stagePreview}">
      <span class="tick tl" aria-hidden="true"></span>
      <span class="tick br" aria-hidden="true"></span>
      <div class="archive-tile-top meta">
        <span class="tabular">${item.code} // ${item.deliverable}</span>
        <span>PREVIEW ↗</span>
      </div>
      <h3 class="archive-tile-title">${item.domain}</h3>
      <span class="archive-tile-sub">${item.domainEn}</span>
    </button>
  `
  ).join('');
}

function initSpecModal() {
  const backdrop = document.getElementById('specModalBackdrop');
  const body = document.getElementById('specModalBody');

  function close() {
    backdrop?.classList.remove('is-open');
    backdrop?.setAttribute('aria-hidden', 'true');
  }

  function open(archiveId) {
    const item = ARCHIVE_ITEMS.find((x) => x.id === archiveId);
    if (!item || !backdrop || !body) return;

    body.innerHTML = `
      <span class="tick tl" aria-hidden="true"></span>
      <span class="tick tr" aria-hidden="true"></span>
      <span class="tick bl" aria-hidden="true"></span>
      <span class="tick br" aria-hidden="true"></span>
      <div class="modal-top">
        <span class="meta" style="color:var(--accent-near);">ARCHIVE ${item.code} · ${item.deliverable}</span>
        <button type="button" class="modal-close" id="specModalCloseBtn">ESC</button>
      </div>
      <h3 class="modal-title">${item.domain}</h3>
      <p class="panel-summary">${item.summary}</p>
      <div class="blueprint-box">
        <span class="blueprint-caption mono" style="color:var(--accent-far);">${item.schematic}</span>
      </div>
      <div class="spec-list">
        ${item.specs
          .map(
            (s) => `
          <div class="spec-row">
            <span class="spec-key">${s.label}</span>
            <p class="spec-val">${s.text}</p>
          </div>
        `
          )
          .join('')}
      </div>
      <div class="tag-row">
        ${item.tags.map((t) => `<span class="chip">${t}</span>`).join('')}
      </div>
      <div class="panel-footer">
        <span>同步发布入口</span>
        <a href="${IDENTITY.github}" target="_blank" rel="noreferrer" class="hud-link">github.com/ionfog ↗</a>
      </div>
    `;

    body.querySelector('#specModalCloseBtn')?.addEventListener('click', close);
    backdrop.classList.add('is-open');
    backdrop.setAttribute('aria-hidden', 'false');
  }

  backdrop?.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && backdrop?.classList.contains('is-open')) close();
  });

  return { open, close };
}

function startClock(el) {
  if (!el) return;
  const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Shanghai',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  const tick = () => {
    el.textContent = `UTC+8 ${fmt.format(new Date())}`;
  };
  tick();
  setInterval(tick, 1000);
}
