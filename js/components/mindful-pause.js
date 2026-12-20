/**
 * THE PRIMER — MINDFUL PAUSE & EMOTIONAL REGULATION
 * Calming breathing orb mini-game that helps children reset attention and emotional state.
 */

import { sound } from '../audio/sound-synth.js';
import { tutor } from '../ai/primer-tutor.js';

export class MindfulPause {
  constructor(modalElement) {
    this.modal = modalElement;
    this.timeout = null;
    this.lastFocused = null;
    this.step = 0;
    this.isActive = false;
    this.init();
  }

  init() {
    if (!this.modal) return;
    this.render();

    tutor.onMindfulPauseRequested = () => {
      this.open();
    };
  }

  render() {
    this.modal.innerHTML = `
      <div class="mindful-card">
        <h2 style="font-family: var(--font-title); font-size: 1.5rem; color: var(--gold-glow); margin-bottom: 8px;">
          ✨ Starlight Pause ✨
        </h2>
        <p style="color: var(--text-cosmic-muted); font-size: 0.95rem; font-family: var(--font-kids);">
          Let's rest our minds and breathe with the celestial orb.
        </p>

        <div class="breathing-orb-container">
          <div class="breathing-orb" id="breathing-orb-element" aria-hidden="true"></div>
        </div>

        <div class="breathing-prompt-text" id="breathing-prompt-text" aria-live="polite">
          Breathe In Slowly...
        </div>

        <div style="margin-top: 24px; display: flex; gap: 14px;">
          <button type="button" class="btn-primer" id="btn-finish-mindful">
            I Feel Calm & Ready! 🌟
          </button>
        </div>
      </div>
    `;

    const finishBtn = this.modal.querySelector('#btn-finish-mindful');
    if (finishBtn) finishBtn.addEventListener('click', () => this.close());
    // Clicking the backdrop (not the card) also ends the pause.
    this.modal.addEventListener('click', (e) => {
      if (e.target === this.modal) this.close();
    });
  }

  open() {
    if (!this.modal || this.isActive) return;
    this.isActive = true;
    this.lastFocused = document.activeElement;
    this.modal.classList.add('active');
    this.modal.setAttribute('aria-hidden', 'false');
    this.modal.querySelector('#btn-finish-mindful')?.focus();
    this.startBreathingCycle();
  }

  close() {
    if (!this.isActive) return;
    this.isActive = false;
    this.modal.classList.remove('active');
    this.modal.setAttribute('aria-hidden', 'true');
    if (this.timeout) { clearTimeout(this.timeout); this.timeout = null; }
    const orb = document.getElementById('breathing-orb-element');
    if (orb) orb.classList.remove('expand');
    if (this.lastFocused?.focus) this.lastFocused.focus();
    tutor.consecutiveMistakes = 0;
    tutor.setMood('curious', "You did wonderfully. Let's resume our quest with a fresh, clear mind!");
    sound.play('sparkle');
  }

  startBreathingCycle() {
    const orb = document.getElementById('breathing-orb-element');
    const prompt = document.getElementById('breathing-prompt-text');
    if (!orb || !prompt) return;

    let phase = 0; // 0 = Inhale (4s), 1 = Hold (3s), 2 = Exhale (4s)

    const cycle = () => {
      if (!this.isActive) return;

      if (phase === 0) {
        prompt.textContent = '🌟 Breathe In Starlight...';
        orb.classList.add('expand');
        sound.play('breatheIn');
        phase = 1;
        this.timeout = setTimeout(cycle, 4000);
      } else if (phase === 1) {
        prompt.textContent = '✨ Hold Gently...';
        phase = 2;
        this.timeout = setTimeout(cycle, 2500);
      } else {
        prompt.textContent = '🌊 Breathe Out & Release...';
        orb.classList.remove('expand');
        sound.play('breatheOut');
        phase = 0;
        this.timeout = setTimeout(cycle, 4000);
      }
    };

    cycle();
  }
}
