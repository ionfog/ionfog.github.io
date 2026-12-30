/**
 * IONFOG v4 — Unified 3D Z-Corridor Flythrough Controller
 * ONE shared requestAnimationFrame loop drives WebGL camera + CSS 3D planes.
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
    toastTimer = setTimeout(() => toastEl.classList.remove('is-show'), 2200);
  };

  hydrateStatic();
  renderStepper();
  renderDynamicStations();
  renderArchiveMatrix();

  const ion = initIonEngine(document.getElementById('ionStage'));
  const stationPlanes = Array.from(document.querySelectorAll('.station-plane')).sort((a, b) => Number(a.dataset.station) - Number(b.dataset.station));
  const stepperBtns = Array.from(document.querySelectorAll('.stage-dot-btn'));
  const railStageName = document.getElementById('railStageName');
  const railZCoord = document.getElementById('railZCoord');
  const zProgressFill = document.getElementById('zProgressFill');

  const jumpToStage = (idx) => {
    const clamped = Math.max(0, Math.min(4, Number(idx)));
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    window.scrollTo({ top: (clamped / 4) * maxScroll, behavior: 'smooth' });
  };
  document.querySelectorAll('[data-jump-stage]').forEach((el) => {
    el.addEventListener('click', (e) => { e.preventDefault(); jumpToStage(el.dataset.jumpStage); });
  });

  const firePulse = () => { ion.triggerPulse(); notify('Z-DEPTH PULSE DISPATCHED'); };
  document.getElementById('pulseBtn')?.addEventListener('click', (e) => { firePulse(); e.currentTarget.blur(); });
  document.getElementById('heroPulseBtn')?.addEventListener('click', (e) => { firePulse(); e.currentTarget.blur(); });
  window.addEventListener('keydown', (e) => {
    const tag = e.target?.tagName;
    if (e.code === 'Space' && tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'BUTTON') { e.preventDefault(); firePulse(); }
  });

  const handlePrint = () => { if (IDENTITY.pdfUrl) { window.open(IDENTITY.pdfUrl, '_blank', 'noreferrer'); return; } window.print(); };
  document.getElementById('topPrintBtn')?.addEventListener('click', handlePrint);
  document.getElementById('heroPrintBtn')?.addEventListener('click', handlePrint);
  document.getElementById('finalePrintBtn')?.addEventListener('click', handlePrint);

  initWaveControls(ion);
  const modalApi = initSpecModal();
  document.querySelectorAll('.archive-tile').forEach((tile) => tile.addEventListener('click', () => modalApi.open(tile.dataset.archiveId)));
  document.querySelectorAll('.glass-panel').forEach((panel) => {
    panel.addEventListener('pointermove', (e) => {
      const rect = panel.getBoundingClientRect();
      panel.style.setProperty('--mx', `${e.clientX - rect.left}px`);
      panel.style.setProperty('--my', `${e.clientY - rect.top}px`);
    });
  });

  let targetMouseX = 0, targetMouseY = 0, mouseX = 0, mouseY = 0;
  let targetStage = 0, currentStage = 0, lastActiveIdx = -1;

  window.addEventListener('pointermove', (e) => {
    targetMouseX = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    targetMouseY = -((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1);
  }, { passive: true });

  const readScrollTarget = () => {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    targetStage = Math.max(0, Math.min(1, window.scrollY / maxScroll)) * 4.0;
  };
  window.addEventListener('scroll', readScrollTarget, { passive: true });
  window.addEventListener('resize', readScrollTarget);
  readScrollTarget();
  currentStage = targetStage;

  function syncPlanes(stage, mx, my) {
    const isMobile = window.innerWidth <= 820;
    const parallaxX = isMobile ? 0 : -mx * 16;
    const parallaxY = isMobile ? 0 : my * 10;
    const rotY = isMobile ? 0 : mx * 2.4;
    const rotX = isMobile ? 0 : my * 1.6;

    stationPlanes.forEach((plane, idx) => {
      const rel = idx - stage;
      const absRel = Math.abs(rel);
      if (absRel > 0.92) {
        plane.style.opacity = '0'; plane.style.visibility = 'hidden'; plane.classList.remove('is-interactive');
        return;
      }
      const zPx = rel > 0 ? -rel * 560 : -rel * 440;
      const opacity = Math.max(0, 1 - Math.pow(absRel / 0.72, 1.9));
      plane.style.visibility = 'visible';
      plane.style.opacity = opacity.toFixed(3);
      plane.classList.toggle('is-interactive', absRel < 0.42);
      plane.style.transform = `translate3d(${parallaxX.toFixed(1)}px, ${parallaxY.toFixed(1)}px, ${zPx.toFixed(1)}px) rotateY(${rotY.toFixed(2)}deg) rotateX(${rotX.toFixed(2)}deg)`;
      plane.style.filter = absRel <= 0.14 ? 'none' : `blur(${Math.min(8, (absRel - 0.14) * 14).toFixed(1)}px)`;
    });

    if (zProgressFill) zProgressFill.style.transform = `scaleY(${Math.max(0, Math.min(1, stage / 4.0))})`;
    const activeIdx = Math.round(Math.max(0, Math.min(4, stage)));
    if (activeIdx !== lastActiveIdx) {
      lastActiveIdx = activeIdx;
      stepperBtns.forEach((btn, i) => btn.classList.toggle('is-active', i === activeIdx));
      if (railStageName) railStageName.textContent = `${STAGES[activeIdx].code} · ${STAGES[activeIdx].name}`;
    }
  }

  function frameLoop(now) {
    if (!document.hidden) {
      currentStage += (targetStage - currentStage) * 0.085;
      if (Math.abs(targetStage - currentStage) < 0.0005) currentStage = targetStage;
      mouseX += (targetMouseX - mouseX) * 0.065;
      mouseY += (targetMouseY - mouseY) * 0.065;
      const camZ = ion.renderFrame({ stage: currentStage, mouseX, mouseY, now });
      syncPlanes(currentStage, mouseX, mouseY);
      if (railZCoord && typeof camZ === 'number') railZCoord.textContent = `Z ${camZ >= 0 ? '+' : '-'}${Math.abs(camZ).toFixed(1).padStart(5, '0')}M`;
    }
    requestAnimationFrame(frameLoop);
  }
  requestAnimationFrame(frameLoop);
  startClock(document.getElementById('railClock'));
});

function hydrateStatic() {
  const set = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; };
  set('heroEyebrow', IDENTITY.heroEyebrow); set('heroTitleEn', IDENTITY.heroTitleEn); set('heroTitleZh', IDENTITY.heroTitleZh); set('heroLead', IDENTITY.heroLead);
  set('finaleEyebrow', IDENTITY.finaleEyebrow); set('finaleTitle', IDENTITY.finaleTitle); set('finaleLead', IDENTITY.finaleLead);
}

function renderStepper() {
  const nav = document.getElementById('stageStepper');
  if (!nav) return;
  nav.innerHTML = STAGES.map((s) => `<button type="button" class="stage-dot-btn ${s.index === 0 ? 'is-active' : ''}" data-jump-stage="${s.index}">${s.code}</button>`).join('');
}

function renderDynamicStations() {
  const host = document.getElementById('dynamicStations');
  if (!host) return;
  host.innerHTML = CHAPTERS.map(
    (ch) => `
    <section class="station-plane" data-station="${ch.stageIndex}" id="station-${ch.stageIndex}">
      <div class="station-inner ${ch.align === 'right' ? 'align-right' : ''}">
        <article class="glass-panel arch-frame">
          <span class="tick tl" aria-hidden="true"></span><span class="tick tr" aria-hidden="true"></span>
          <span class="tick bl" aria-hidden="true"></span><span class="tick br" aria-hidden="true"></span>
          <div class="panel-inner">
            <div class="panel-kicker"><span class="meta">${ch.category}</span><span class="panel-code tabular">${ch.code}</span></div>
            <h2 class="panel-title-zh">${ch.titleZh}</h2>
            <p class="panel-title-en">${ch.titleEn}</p>
            <p class="panel-summary">${ch.summary}</p>
            <div class="blueprint-box">${BLUEPRINTS[ch.blueprint] || ''}<span class="blueprint-caption mono">${ch.schematic}</span></div>
            ${ch.interactiveWave ? `
              <div class="wave-controls" id="waveControls">
                <div class="wave-mode-row" role="group" aria-label="波场模式控制">
                  ${WAVE_MODES.map((m, idx) => `<button type="button" class="wave-mode-btn ${idx === 0 ? 'is-active' : ''}" data-wave-mode="${m.id}">${m.label}</button>`).join('')}
                </div>
                <div>
                  <div class="slider-header"><span>TURBULENCE · 波场湍流强度</span><span class="tabular" id="turbReadout">0.22</span></div>
                  <input type="range" min="0" max="1" step="0.02" value="0.22" class="ion-slider" id="turbSlider" aria-label="波场湍流强度" />
                </div>
                <p class="wave-note" id="waveNote">${WAVE_MODES[0].note}</p>
              </div>
            ` : ''}
            <div class="spec-list">${ch.specs.map((s) => `<div class="spec-row"><span class="spec-key">${s.label}</span><p class="spec-val">${s.text}</p></div>`).join('')}</div>
            <div class="tag-row">${ch.tags.map((t) => `<span class="chip">${t}</span>`).join('')}</div>
            <div class="panel-footer"><span>${ch.repoStatus}</span><a href="${ch.repoUrl}" target="_blank" rel="noreferrer" class="hud-link">GITHUB ↗</a></div>
          </div>
        </article>
      </div>
    </section>
  `
  ).join('');
}

function initWaveControls(ion) {
  const slider = document.getElementById('turbSlider'), readout = document.getElementById('turbReadout'), noteEl = document.getElementById('waveNote');
  document.querySelectorAll('[data-wave-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const found = WAVE_MODES.find((m) => m.id === btn.dataset.waveMode);
      if (!found) return;
      document.querySelectorAll('[data-wave-mode]').forEach((b) => { const active = b === btn; b.classList.toggle('is-active', active); b.setAttribute('aria-pressed', String(active)); });
      ion.setWaveParams({ mode: found.waveMode, turbulence: found.turbulence });
      if (slider) slider.value = String(found.turbulence);
      if (readout) readout.textContent = found.turbulence.toFixed(2);
      if (noteEl) noteEl.textContent = found.note;
    });
  });
  slider?.addEventListener('input', (e) => { const val = Number(e.target.value); ion.setWaveParams({ turbulence: val }); if (readout) readout.textContent = val.toFixed(2); });
}

function renderArchiveMatrix() {
  const host = document.getElementById('archiveMatrix');
  if (!host) return;
  host.innerHTML = ARCHIVE_ITEMS.map(
    (item) => `
    <button type="button" class="archive-tile arch-frame" data-archive-id="${item.id}">
      <span class="tick tl" aria-hidden="true"></span><span class="tick br" aria-hidden="true"></span>
      <div class="archive-tile-top meta"><span class="tabular">${item.code} // ${item.deliverable}</span><span>OPEN ↗</span></div>
      <h3 class="archive-tile-title">${item.domain}</h3>
      <span class="archive-tile-sub">${item.domainEn}</span>
    </button>
  `
  ).join('');
}

function initSpecModal() {
  const backdrop = document.getElementById('specModalBackdrop'), body = document.getElementById('specModalBody');
  const close = () => { backdrop?.classList.remove('is-open'); backdrop?.setAttribute('aria-hidden', 'true'); };
  const open = (archiveId) => {
    const item = ARCHIVE_ITEMS.find((x) => x.id === archiveId);
    if (!item || !backdrop || !body) return;
    body.innerHTML = `
      <span class="tick tl" aria-hidden="true"></span><span class="tick tr" aria-hidden="true"></span>
      <span class="tick bl" aria-hidden="true"></span><span class="tick br" aria-hidden="true"></span>
      <div class="modal-top"><span class="meta" style="color:var(--accent-near);">ARCHIVE ${item.code} · ${item.deliverable}</span><button type="button" class="modal-close" id="specModalCloseBtn">ESC</button></div>
      <h3 class="modal-title">${item.domain}</h3>
      <p class="panel-summary">${item.summary}</p>
      <div class="blueprint-box"><span class="blueprint-caption mono" style="color:var(--accent-far);">${item.schematic}</span></div>
      <div class="spec-list">${item.specs.map((s) => `<div class="spec-row"><span class="spec-key">${s.label}</span><p class="spec-val">${s.text}</p></div>`).join('')}</div>
      <div class="tag-row">${item.tags.map((t) => `<span class="chip">${t}</span>`).join('')}</div>
      <div class="panel-footer"><span>同步发布入口</span><a href="${IDENTITY.github}" target="_blank" rel="noreferrer" class="hud-link">github.com/ionfog ↗</a></div>
    `;
    body.querySelector('#specModalCloseBtn')?.addEventListener('click', close);
    backdrop.classList.add('is-open'); backdrop.setAttribute('aria-hidden', 'false');
  };
  backdrop?.addEventListener('click', (e) => { if (e.target === backdrop) close(); });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && backdrop?.classList.contains('is-open')) close(); });
  return { open, close };
}

function startClock(el) {
  if (!el) return;
  const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Shanghai', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
  const tick = () => { el.textContent = `UTC+8 ${fmt.format(new Date())}`; };
  tick();
  setInterval(tick, 1000);
}
