/**
 * THE PRIMER — MAIN APPLICATION CONTROLLER
 * Integrates Starfield Canvas, Realm Coordinator, AI Companion, and Modals.
 */

import { sound } from './audio/sound-synth.js';
import { speech } from './speech/speech-engine.js';
import { contextMemory } from './ai/context-memory.js';
import { mastery } from './ai/mastery-graph.js';
import { tutor } from './ai/primer-tutor.js';

import { CompanionUI } from './components/companion-ui.js';
import { MindfulPause } from './components/mindful-pause.js';
import { ParentPortal } from './components/parent-portal.js';

import { ReadingRealm } from './modules/reading-realm.js';
import { WritingRealm } from './modules/writing-realm.js';
import { MathRealm } from './modules/math-realm.js';

class PrimerApp {
  constructor() {
    this.currentRealm = 'reading'; // 'reading' | 'writing' | 'math'
    this.companionUI = null;
    this.mindfulPause = null;
    this.parentPortal = null;
    this.readingRealm = null;
    this.writingRealm = null;
    this.mathRealm = null;
  }

  init() {
    this.initStarfield();
    this.initUI();
    this.initRealms();
    this.bindEvents();
    this.updateProfileDisplay();

    // Initial warm welcome
    setTimeout(() => {
      const greeting = contextMemory.getGreeting();
      tutor.setMood('happy', greeting);
      sound.play('harp');
    }, 600);
  }

  initStarfield() {
    const canvas = document.getElementById('starfield-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);
    let rafId = null;

    window.addEventListener('resize', () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      if (reduceMotion.matches) drawFrame(false); // repaint static sky at new size
    });

    const stars = Array.from({ length: 85 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      size: Math.random() * 2 + 0.6,
      speed: Math.random() * 0.3 + 0.1,
      alpha: Math.random() * 0.7 + 0.3,
      alphaSpeed: (Math.random() * 0.02 + 0.005) * (Math.random() > 0.5 ? 1 : -1)
    }));

    const drawFrame = (move) => {
      ctx.clearRect(0, 0, width, height);

      // Deep space gradient
      const grad = ctx.createLinearGradient(0, 0, 0, height);
      grad.addColorStop(0, '#090b16');
      grad.addColorStop(0.5, '#0e1226');
      grad.addColorStop(1, '#080a14');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      stars.forEach(star => {
        if (move) {
          star.y -= star.speed;
          if (star.y < 0) {
            star.y = height;
            star.x = Math.random() * width;
          }
          star.alpha += star.alphaSpeed;
          if (star.alpha > 0.95 || star.alpha < 0.2) {
            star.alphaSpeed = -star.alphaSpeed;
          }
        }
        // Keep stars on-canvas after a shrink-resize.
        if (star.x > width) star.x = Math.random() * width;
        if (star.y > height) star.y = Math.random() * height;

        ctx.fillStyle = `rgba(255, 230, 160, ${star.alpha})`;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fill();
      });

    };

    const animate = () => {
      drawFrame(true);
      rafId = requestAnimationFrame(animate);
    };
    const start = () => {
      if (reduceMotion.matches) { drawFrame(false); return; } // static sky, no loop
      if (rafId === null && !document.hidden) animate();
    };
    const stop = () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = null;
    };
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
    if (typeof reduceMotion.addEventListener === 'function') {
      reduceMotion.addEventListener('change', () => { stop(); start(); });
    }
    start();
  }

  initUI() {
    const companionContainer = document.getElementById('companion-container');
    const mindfulModal = document.getElementById('mindful-pause-modal');
    const parentModal = document.getElementById('parent-portal-modal');

    this.companionUI = new CompanionUI(companionContainer);
    this.mindfulPause = new MindfulPause(mindfulModal);
    this.parentPortal = new ParentPortal(parentModal, () => {
      this.updateProfileDisplay();
    });
  }

  initRealms() {
    const realmContainer = document.getElementById('realm-content-container');
    this.readingRealm = new ReadingRealm(realmContainer, this.companionUI);
    this.writingRealm = new WritingRealm(realmContainer, this.companionUI);
    this.mathRealm = new MathRealm(realmContainer, this.companionUI);

    this.switchRealm('reading');
  }

  switchRealm(realmKey) {
    if (!['reading', 'writing', 'math'].includes(realmKey)) return;
    this.currentRealm = realmKey;
    sound.play('pageFlip');

    // Update active tab button
    document.querySelectorAll('.realm-tab').forEach(tab => {
      const isActive = tab.dataset.realm === realmKey;
      tab.classList.toggle('active', isActive);
      tab.setAttribute('aria-pressed', String(isActive));
    });

    // Update header labels
    const realmTitles = {
      reading: { title: "The Scribe's Haven", sub: 'Phonemic Alchemy & Living Stories', icon: '📖' },
      writing: { title: "The Runecrafter's Workshop", sub: 'Stardust Penmanship & Story Weaving', icon: '✍️' },
      math: { title: "The Chrono-Alchemist's Spire", sub: 'Visual Manipulatives & Spatial Logic', icon: '🔢' }
    };

    const info = realmTitles[realmKey];
    const setText = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; };
    setText('book-realm-title', info.title);
    setText('book-realm-sublevel', info.sub);
    setText('book-realm-icon', info.icon);

    // Mount corresponding module
    if (realmKey === 'reading') this.readingRealm.mount();
    else if (realmKey === 'writing') this.writingRealm.mount();
    else if (realmKey === 'math') this.mathRealm.mount();

    this.updateProgressIndicator();
  }

  updateProfileDisplay() {
    const profile = contextMemory.profile;
    const stats = mastery.state;

    const setText = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; };
    setText('header-learner-name', profile.name || 'Explorer');
    setText('header-learner-level', `Lvl ${stats.level} • ⭐ ${stats.stars}`);
    setText('header-learner-avatar', profile.avatar || '🦉');

    this.updateProgressIndicator();
  }

  updateProgressIndicator() {
    const raw = Number(mastery.getOverallMastery());
    const score = Number.isFinite(raw) ? Math.min(100, Math.max(0, Math.round(raw))) : 0;
    const fill = document.getElementById('book-progress-fill');
    const label = document.getElementById('book-progress-label');
    const track = document.getElementById('book-progress-track');
    if (fill) fill.style.width = `${score}%`;
    if (label) label.textContent = `${score}% Mastery`;
    if (track) track.setAttribute('aria-valuenow', String(score));
  }

  bindEvents() {
    const on = (id, handler) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', handler);
      return el;
    };

    // Realm switcher buttons
    document.querySelectorAll('.realm-tab').forEach(tab => {
      tab.addEventListener('click', () => this.switchRealm(tab.dataset.realm));
    });

    on('brand-logo-btn', () => this.switchRealm('reading'));
    on('btn-open-parent-portal', () => this.parentPortal?.open());
    on('learner-profile-btn', () => this.parentPortal?.open());
    on('btn-manual-mindful-pause', () => this.mindfulPause?.open());

    // Audio mute toggle (keep the emoji in its aria-hidden span)
    const soundToggle = on('btn-toggle-sound', () => {
      const isMuted = sound.toggleMute();
      const icon = soundToggle.querySelector('span') || soundToggle;
      icon.textContent = isMuted ? '🔇' : '🔊';
      soundToggle.title = isMuted ? 'Unmute Sound' : 'Mute Sound';
      soundToggle.setAttribute('aria-label', isMuted ? 'Unmute sound' : 'Mute sound');
      soundToggle.setAttribute('aria-pressed', String(isMuted));
    });

    // Keyboard realm switching: 1/2/3 anywhere (not while typing / in a
    // modal), Left/Right arrows when focus is on a realm tab.
    const realmOrder = ['reading', 'writing', 'math'];
    document.addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target;
      const isTyping = target && (target.isContentEditable ||
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));
      if (e.key === 'Escape') {
        if (this.parentPortal?.modal?.classList.contains('active')) this.parentPortal.close();
        else if (this.mindfulPause?.isActive) this.mindfulPause.close();
        return;
      }
      if (isTyping) return;
      const modalOpen = document.querySelector('.mindful-modal-backdrop.active');
      if (modalOpen) return;
      if (['1', '2', '3'].includes(e.key)) {
        this.switchRealm(realmOrder[Number(e.key) - 1]);
      } else if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') &&
                 target?.classList?.contains('realm-tab')) {
        e.preventDefault();
        const delta = e.key === 'ArrowRight' ? 1 : -1;
        const next = realmOrder[(realmOrder.indexOf(this.currentRealm) + delta + 3) % 3];
        this.switchRealm(next);
        document.querySelector(`.realm-tab[data-realm="${next}"]`)?.focus();
      }
    });

    // Global first click unlocks audio context
    window.addEventListener('click', () => sound.unlock(), { once: true });
  }
}

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  const app = new PrimerApp();
  app.init();
  window.__PRIMER_APP__ = app;
});
