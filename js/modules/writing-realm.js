/**
 * THE PRIMER — WRITING & HANDWRITING REALM (ENHANCED)
 * The Runecrafter's Workshop: Stardust Handwriting Canvas, Anagram Forge & Multi-Chapter Co-Authoring.
 *
 * Works fully client-side: story weaving falls back to local templates when
 * the optional /api backend is unreachable.
 */

import { CURRICULUM } from '../data/curriculum.js';
import { sound } from '../audio/sound-synth.js';
import { speech } from '../speech/speech-engine.js';
import { tutor } from '../ai/primer-tutor.js';
import { contextMemory } from '../ai/context-memory.js';

/** Escape text that came from the child, profile, or an API before innerHTML. */
function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function shuffled(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const INK_COLORS = [
  { color: '#ffd700', name: 'Starlight Gold' },
  { color: '#4deeea', name: 'Aurora Cyan' },
  { color: '#ff5d8f', name: 'Mystic Rose' },
  { color: '#2ee6a8', name: 'Emerald Light' },
  { color: '#b388ff', name: 'Nebula Violet' }
];

const FALLBACK_ANAGRAMS = [
  { target: 'STAR', letters: ['T', 'S', 'R', 'A'], hint: 'A sparkling celestial diamond in the night sky', rhyme: 'FAR and CAR' },
  { target: 'MOON', letters: ['O', 'M', 'N', 'O'], hint: 'Glows like silver over the sleeping world', rhyme: 'SOON and TUNE' },
  { target: 'BOOK', letters: ['O', 'B', 'K', 'O'], hint: 'Filled with wondrous tales and magical secrets', rhyme: 'LOOK and COOK' }
];

export class WritingRealm {
  constructor(container, companionUI) {
    this.container = container;
    this.companionUI = companionUI;
    this.currentView = 'tracing'; // 'tracing' | 'storycraft' | 'anagram'
    this.currentRuneIndex = 0;
    this.currentPromptIndex = 0;
    this.currentAnagramIndex = 0;
    this.currentColor = '#ffd700';
    this.isDrawing = false;
    this.strokes = [];      // array of strokes, each an array of {x, y}
    this.drawnPoints = [];  // flattened strokes, kept for compatibility
    this.canvas = null;
    this.ctx = null;
    this.storyChapters = []; // { prompt, childText, chapterText }
    this.anagramPlaced = []; // { char, gemIdx }
    this.anagramSolved = false;
    this._lastTraceSignature = '';
    this._renderToken = 0;
    this._pen = { x: 180, y: 150, down: false }; // keyboard stardust pen
  }

  mount() {
    this.render();
  }

  render() {
    this._renderToken += 1;
    const viewBtn = (view, id, label) => `
      <button type="button" class="sub-nav-btn ${this.currentView === view ? 'active' : ''}"
        id="${id}" aria-pressed="${this.currentView === view}">${label}</button>`;
    this.container.innerHTML = `
      <div class="writing-realm-container">
        <div class="sub-nav" role="group" aria-label="Writing activities">
          ${viewBtn('tracing', 'btn-view-tracing', '✍️ Stardust Rune Tracer')}
          ${viewBtn('storycraft', 'btn-view-storycraft', '🏰 Co-Author Story Weaver')}
          ${viewBtn('anagram', 'btn-view-anagram', '🔨 Anagram Word Forge')}
        </div>
        <div id="writing-content-stage"></div>
      </div>
    `;

    const go = (view) => () => { this.currentView = view; this.render(); };
    this.container.querySelector('#btn-view-tracing').addEventListener('click', go('tracing'));
    this.container.querySelector('#btn-view-storycraft').addEventListener('click', go('storycraft'));
    this.container.querySelector('#btn-view-anagram').addEventListener('click', go('anagram'));

    if (this.currentView === 'tracing') this.renderTracingCanvas();
    else if (this.currentView === 'storycraft') this.renderStoryCrafter();
    else this.renderAnagramForge();
  }

  // ---------------------------------------------------------------- tracing
  renderTracingCanvas() {
    const stage = this.container.querySelector('#writing-content-stage');
    if (!stage) return;
    this._renderToken += 1;
    const runes = CURRICULUM.writing.runes;
    this.currentRuneIndex = Math.min(Math.max(this.currentRuneIndex, 0), runes.length - 1);
    const rune = runes[this.currentRuneIndex];

    stage.innerHTML = `
      <div class="tracing-canvas-wrapper">
        <div style="display: flex; justify-content: space-between; width: 100%; align-items: center; margin-bottom: 12px; flex-wrap: wrap; gap: 10px;">
          <div>
            <span style="font-family: var(--font-title); font-size: 1.2rem; color: var(--text-parchment-ink);">
              Trace Rune: <strong style="color: var(--amber-warmth);">${escapeHtml(rune.char)}</strong>
              <span style="font-size: 0.85rem; color: var(--text-parchment-muted);">(${this.currentRuneIndex + 1} of ${runes.length})</span>
            </span>
            <div style="font-family: var(--font-kids); font-size: 0.9rem; color: var(--text-parchment-muted);">
              "${escapeHtml(rune.hint)}"
            </div>
          </div>
          <div style="display: flex; gap: 8px; align-items: center;">
            <label for="rune-picker" style="font-family: var(--font-kids); font-size: 0.85rem;">Jump to:</label>
            <select id="rune-picker" aria-label="Choose a letter, number, or rune to trace"
              style="padding: 5px 10px; border-radius: var(--radius-md); border: 1px solid var(--gold-border); background: #ffffff; font-family: var(--font-kids);">
              ${runes.map((r, idx) => `<option value="${idx}" ${idx === this.currentRuneIndex ? 'selected' : ''}>${escapeHtml(r.char)}</option>`).join('')}
            </select>
            <button type="button" class="btn-secondary btn-icon" id="btn-prev-rune" style="width: 34px; height: 34px;" aria-label="Previous rune">◀</button>
            <button type="button" class="btn-secondary btn-icon" id="btn-next-rune" style="width: 34px; height: 34px;" aria-label="Next rune">▶</button>
          </div>
        </div>

        <canvas id="tracing-canvas" width="360" height="300" tabindex="0" role="img"
          aria-label="Tracing canvas for the rune ${escapeHtml(rune.char)}. Draw with mouse, finger, or stylus. Keyboard: arrow keys move the stardust pen, Space puts the pen down or lifts it."
          style="touch-action: none; max-width: 100%;"></canvas>

        <div id="tracing-feedback" role="status" aria-live="polite"
          style="min-height: 1.4em; margin-top: 8px; font-family: var(--font-kids); font-weight: 700; color: #0369a1; text-align: center;"></div>

        <div class="canvas-toolbar">
          <div class="ink-color-picker" role="group" aria-label="Ink colour">
            ${INK_COLORS.map(({ color, name }) => `
              <button type="button" class="ink-dot ${color === this.currentColor ? 'active' : ''}"
                style="background: ${color}; cursor: pointer;" data-color="${color}"
                title="${name}" aria-label="Use ${name} ink" aria-pressed="${color === this.currentColor}"></button>
            `).join('')}
          </div>
          <div style="display: flex; gap: 10px; flex-wrap: wrap;">
            <button type="button" class="btn-secondary" id="btn-hear-rune">🔊 Hear it</button>
            <button type="button" class="btn-secondary" id="btn-watch-rune">👀 Watch me</button>
            <button type="button" class="btn-secondary" id="btn-clear-canvas">🧹 Clear Ink</button>
            <button type="button" class="btn-primer" id="btn-evaluate-tracing">✨ Check Rune!</button>
          </div>
        </div>
      </div>
    `;

    this.companionUI?.updateSocraticHints?.([
      { title: '🌟 Clue 1: Start at the Star', content: 'Begin your stroke at the glowing golden star and follow the path.' },
      { title: '✍️ Clue 2: Smooth Strokes', content: 'Draw smoothly. You may lift your pen between strokes — the ink will not jump!' },
      { title: '✨ Clue 3: Complete Shape', content: rune.hint }
    ]);
    tutor.setMood('curious', `Draw the rune '${rune.char}'. Connect the starlight guides!`);

    this.initCanvas(rune);

    const stepRune = (delta) => {
      this.currentRuneIndex = (this.currentRuneIndex + delta + runes.length) % runes.length;
      sound.play('pop');
      this.renderTracingCanvas();
    };
    stage.querySelector('#btn-prev-rune').addEventListener('click', () => stepRune(-1));
    stage.querySelector('#btn-next-rune').addEventListener('click', () => stepRune(1));
    stage.querySelector('#rune-picker').addEventListener('change', (e) => {
      this.currentRuneIndex = parseInt(e.target.value, 10);
      this.renderTracingCanvas();
    });
    stage.querySelector('#btn-clear-canvas').addEventListener('click', () => this.clearCanvas(rune));
    stage.querySelector('#btn-evaluate-tracing').addEventListener('click', () => this.evaluateTracing(rune));
    stage.querySelector('#btn-hear-rune').addEventListener('click', () => {
      speech.speak(rune.char === '⭐' ? 'Star! Draw the five point cosmic star.' : `This is the letter ${rune.char}. ${rune.hint}`);
    });
    stage.querySelector('#btn-watch-rune').addEventListener('click', () => this.animateGuide(rune));

    stage.querySelectorAll('.ink-dot').forEach(dot => {
      dot.addEventListener('click', () => {
        stage.querySelectorAll('.ink-dot').forEach(d => {
          d.classList.remove('active');
          d.setAttribute('aria-pressed', 'false');
        });
        dot.classList.add('active');
        dot.setAttribute('aria-pressed', 'true');
        this.currentColor = dot.dataset.color;
        sound.play('pop');
        this.renderStrokes(rune); // recolour existing ink immediately
      });
    });
  }

  initCanvas(rune) {
    this.canvas = this.container.querySelector('#tracing-canvas');
    if (!this.canvas) return;
    this.ctx = this.canvas.getContext('2d');
    this.strokes = [];
    this.drawnPoints = [];
    this._lastTraceSignature = '';
    this._pen = { x: rune.guidePoints[0].x, y: rune.guidePoints[0].y, down: false };
    this.drawBackgroundGuide(rune);

    // Pointer Events unify mouse/touch/stylus and, with capture, replace the
    // old per-render window 'mouseup' listener that leaked on every visit.
    const start = (e) => {
      this.isDrawing = true;
      this.canvas.setPointerCapture?.(e.pointerId);
      const pt = this.getCanvasPoint(e);
      this.strokes.push([pt]);
      this.drawnPoints.push(pt);
      sound.play('sparkle');
      this.renderStrokes(rune);
    };
    const move = (e) => {
      if (!this.isDrawing) return;
      const pt = this.getCanvasPoint(e);
      this.strokes[this.strokes.length - 1].push(pt);
      this.drawnPoints.push(pt);
      this.renderStrokes(rune);
    };
    const stop = () => { this.isDrawing = false; };

    this.canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); start(e); });
    this.canvas.addEventListener('pointermove', (e) => { if (this.isDrawing) e.preventDefault(); move(e); });
    this.canvas.addEventListener('pointerup', stop);
    this.canvas.addEventListener('pointercancel', stop);

    // Keyboard stardust pen: arrows move, Space toggles pen down/up.
    this.canvas.addEventListener('keydown', (e) => {
      const step = e.shiftKey ? 24 : 10;
      const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
      if (moves[e.key]) {
        e.preventDefault();
        this._pen.x = Math.min(355, Math.max(5, this._pen.x + moves[e.key][0]));
        this._pen.y = Math.min(295, Math.max(5, this._pen.y + moves[e.key][1]));
        if (this._pen.down) {
          const pt = { x: this._pen.x, y: this._pen.y };
          this.strokes[this.strokes.length - 1].push(pt);
          this.drawnPoints.push(pt);
        }
        this.renderStrokes(rune);
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        this._pen.down = !this._pen.down;
        if (this._pen.down) {
          const pt = { x: this._pen.x, y: this._pen.y };
          this.strokes.push([pt]);
          this.drawnPoints.push(pt);
        }
        sound.play('pop');
        this.setTracingFeedback(this._pen.down
          ? '✒️ Pen down — use the arrow keys to draw.'
          : '✋ Pen lifted — move to the next stroke, then press Space.');
        this.renderStrokes(rune);
      }
    });
  }

  getCanvasPoint(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (this.canvas.width / rect.width),
      y: (e.clientY - rect.top) * (this.canvas.height / rect.height)
    };
  }

  drawBackgroundGuide(rune, highlightUpTo = -1) {
    if (!this.ctx) return;
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    this.ctx.strokeStyle = 'rgba(0, 0, 0, 0.08)';
    this.ctx.lineWidth = 1;
    this.ctx.setLineDash([]);
    this.ctx.beginPath();
    this.ctx.moveTo(20, 50); this.ctx.lineTo(340, 50);
    this.ctx.moveTo(20, 250); this.ctx.lineTo(340, 250);
    this.ctx.stroke();

    this.ctx.strokeStyle = 'rgba(212, 168, 67, 0.35)';
    this.ctx.setLineDash([6, 6]);
    this.ctx.beginPath();
    this.ctx.moveTo(20, 150); this.ctx.lineTo(340, 150);
    this.ctx.stroke();
    this.ctx.setLineDash([]);

    this.ctx.strokeStyle = 'rgba(180, 140, 80, 0.22)';
    this.ctx.lineWidth = 26;
    this.ctx.lineCap = 'round';
    this.ctx.lineJoin = 'round';
    this.ctx.beginPath();
    rune.guidePoints.forEach((pt, idx) => {
      if (idx === 0) this.ctx.moveTo(pt.x, pt.y);
      else this.ctx.lineTo(pt.x, pt.y);
    });
    this.ctx.stroke();

    // "Watch me" progress: brighten the path travelled so far.
    if (highlightUpTo > 0) {
      this.ctx.strokeStyle = 'rgba(255, 183, 0, 0.85)';
      this.ctx.lineWidth = 10;
      this.ctx.beginPath();
      rune.guidePoints.slice(0, highlightUpTo + 1).forEach((pt, idx) => {
        if (idx === 0) this.ctx.moveTo(pt.x, pt.y);
        else this.ctx.lineTo(pt.x, pt.y);
      });
      this.ctx.stroke();
    }

    rune.guidePoints.forEach((pt, idx) => {
      this.ctx.fillStyle = idx === 0 ? '#ffd700' : 'rgba(180, 140, 80, 0.6)';
      this.ctx.beginPath();
      this.ctx.arc(pt.x, pt.y, idx === 0 ? 8 : 5, 0, Math.PI * 2);
      this.ctx.fill();
    });
  }

  renderStrokes(rune) {
    this.drawBackgroundGuide(rune);
    this.drawInk();
  }

  drawInk() {
    if (!this.ctx) return;
    this.ctx.strokeStyle = this.currentColor;
    this.ctx.lineWidth = 14;
    this.ctx.lineCap = 'round';
    this.ctx.lineJoin = 'round';
    this.ctx.shadowColor = this.currentColor;
    this.ctx.shadowBlur = 10;
    // Each stroke is its own path, so lifting the pen never draws a jump line.
    for (const stroke of this.strokes) {
      if (!stroke.length) continue;
      this.ctx.beginPath();
      this.ctx.moveTo(stroke[0].x, stroke[0].y);
      if (stroke.length === 1) this.ctx.lineTo(stroke[0].x + 0.1, stroke[0].y + 0.1);
      for (let i = 1; i < stroke.length; i++) this.ctx.lineTo(stroke[i].x, stroke[i].y);
      this.ctx.stroke();
    }
    this.ctx.shadowBlur = 0;
    // Keyboard pen cursor.
    if (document.activeElement === this.canvas) {
      this.ctx.strokeStyle = this._pen.down ? '#0369a1' : 'rgba(3, 105, 161, 0.55)';
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      this.ctx.arc(this._pen.x, this._pen.y, 9, 0, Math.PI * 2);
      this.ctx.stroke();
    }
  }

  /** Animate the guide path checkpoint by checkpoint ("Watch me"). */
  animateGuide(rune) {
    const token = this._renderToken;
    let step = 0;
    sound.play('harp');
    const tick = () => {
      if (token !== this._renderToken || !this.canvas?.isConnected) return;
      this.drawBackgroundGuide(rune, step);
      this.drawInk(); // keep the child's ink visible over the highlight
      step += 1;
      if (step < rune.guidePoints.length) setTimeout(tick, 450);
      else setTimeout(() => { if (token === this._renderToken) this.renderStrokes(rune); }, 600);
    };
    tick();
  }

  setTracingFeedback(message) {
    const el = this.container.querySelector('#tracing-feedback');
    if (el) el.textContent = message;
  }

  clearCanvas(rune) {
    this.strokes = [];
    this.drawnPoints = [];
    this._lastTraceSignature = '';
    this._pen.down = false;
    this.drawBackgroundGuide(rune);
    this.setTracingFeedback('');
    sound.play('pop');
  }

  /** Sample points along the guide polyline for coverage scoring. */
  guideSamples(rune, spacing = 10) {
    const samples = [];
    for (let i = 1; i < rune.guidePoints.length; i++) {
      const a = rune.guidePoints[i - 1];
      const b = rune.guidePoints[i];
      const steps = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / spacing));
      for (let s = 0; s < steps; s++) {
        samples.push({ x: a.x + (b.x - a.x) * (s / steps), y: a.y + (b.y - a.y) * (s / steps) });
      }
    }
    samples.push({ ...rune.guidePoints[rune.guidePoints.length - 1] });
    return samples;
  }

  distanceToGuide(pt, rune) {
    let best = Infinity;
    for (let i = 1; i < rune.guidePoints.length; i++) {
      const a = rune.guidePoints[i - 1];
      const b = rune.guidePoints[i];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const lenSq = dx * dx + dy * dy || 1;
      const t = Math.min(1, Math.max(0, ((pt.x - a.x) * dx + (pt.y - a.y) * dy) / lenSq));
      best = Math.min(best, Math.hypot(pt.x - (a.x + t * dx), pt.y - (a.y + t * dy)));
    }
    return best;
  }

  evaluateTracing(rune) {
    if (this.drawnPoints.length < 12) {
      // Unfinished, not a mistake: don't record it against mastery.
      this.setTracingFeedback('Draw the full rune along the glowing path, then check again! ✍️');
      tutor.setMood('patient', 'Draw the full rune along the glowing path first!');
      sound.play('hint');
      return;
    }
    const signature = `${rune.char}:${this.drawnPoints.length}:${this.strokes.length}`;
    if (signature === this._lastTraceSignature) {
      this.setTracingFeedback('That is the same drawing — add more ink, clear it, or try the next rune! ▶');
      return;
    }
    this._lastTraceSignature = signature;
    tutor.registerUserAction();

    const TOLERANCE = 30;
    const samples = this.guideSamples(rune);
    const covered = samples.filter(s =>
      this.drawnPoints.some(pt => Math.hypot(pt.x - s.x, pt.y - s.y) < TOLERANCE)).length;
    const coverage = covered / samples.length;
    // Precision stops "scribble everywhere" from passing on coverage alone.
    const onPath = this.drawnPoints.filter(pt => this.distanceToGuide(pt, rune) < TOLERANCE).length;
    const precision = onPath / this.drawnPoints.length;
    const score = Math.round(100 * (0.65 * coverage + 0.35 * precision));

    if (coverage >= 0.65 && precision >= 0.55) {
      const praise = score >= 85
        ? `🌟 ${score}% — a shining, steady '${rune.char}'!`
        : `🎉 ${score}% — you traced '${rune.char}'! Try the next rune!`;
      this.setTracingFeedback(praise);
      tutor.onSuccess('writing', 'handwriting', `Traced rune '${rune.char}' (${score}%)`);
      sound.play('success');
    } else {
      const missed = rune.guidePoints.findIndex(gp =>
        !this.drawnPoints.some(pt => Math.hypot(pt.x - gp.x, pt.y - gp.y) < TOLERANCE));
      const where = missed > 0
        ? `Your ink missed checkpoint ${missed + 1} of ${rune.guidePoints.length} — follow the stars in order.`
        : 'Try to keep your ink on the glowing path.';
      this.setTracingFeedback(`💪 ${score}% so far. ${where}`);
      tutor.onMistake('writing', 'handwriting', {
        hint: where,
        hintMetaphor: rune.hint
      }, `Incomplete trace for '${rune.char}' (${score}%)`);
    }
  }

  // ------------------------------------------------------------ storycraft
  renderStoryCrafter() {
    const stage = this.container.querySelector('#writing-content-stage');
    if (!stage) return;
    this._renderToken += 1;
    const prompts = CURRICULUM.writing.storyPrompts;
    this.currentPromptIndex = ((this.currentPromptIndex % prompts.length) + prompts.length) % prompts.length;
    const prompt = prompts[this.currentPromptIndex];
    const profile = contextMemory.profile;
    const name = profile.name || 'Explorer';

    stage.innerHTML = `
      <div class="story-crafter-grid">
        <div class="ai-prompt-box">
          <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px;">
            <div style="display: flex; align-items: center; gap: 8px;">
              <span style="font-size: 1.4rem;" aria-hidden="true">🔮</span>
              <strong style="font-family: var(--font-title); color: #831843;">The Story Oracle</strong>
            </div>
            <span style="font-size: 0.75rem; color: #be185d; font-weight: 600;">Prompt ${this.currentPromptIndex + 1} of ${prompts.length}</span>
          </div>

          <p style="font-family: var(--font-story); font-size: 1.15rem; line-height: 1.7; color: #2c1a1d; margin-bottom: 14px;">
            "${escapeHtml(prompt.starter)}"
          </p>
          <div style="font-family: var(--font-kids); font-weight: 700; color: #9d174d; margin-bottom: 8px;">
            ${escapeHtml(prompt.question)}
          </div>

          <div class="story-idea-pills" role="group" aria-label="Idea words you can add">
            ${prompt.suggestedWords.map(w => `
              <button type="button" class="idea-pill" data-word="${escapeHtml(w)}"
                aria-label="Add the idea ${escapeHtml(w)} to your story"
                style="border: none; cursor: pointer; font: inherit;">+ ${escapeHtml(w)}</button>
            `).join('')}
          </div>

          <button type="button" class="btn-secondary" id="btn-next-prompt" style="margin-top: 14px; font-size: 0.85rem;">
            🎲 New Story Prompt
          </button>
        </div>

        <div style="display: flex; flex-direction: column; gap: 12px;">
          <label for="coauthor-story-input" style="font-family: var(--font-kids); font-weight: 700;">
            ✍️ Your turn, ${escapeHtml(name)} — what happens next?
          </label>
          <textarea class="story-input-textarea" id="coauthor-story-input" rows="4"
            placeholder="Type or speak what happens next in your adventure, ${escapeHtml(name)}..."></textarea>
          <div id="story-word-count" role="status" aria-live="polite"
            style="font-family: var(--font-kids); font-size: 0.85rem; color: var(--text-parchment-muted);">0 words — a whole sentence is a great goal!</div>

          <div style="display: flex; gap: 10px; flex-wrap: wrap;">
            <button type="button" class="btn-primer" id="btn-submit-story-turn">✨ Weave Into Story!</button>
            <button type="button" class="btn-secondary" id="btn-story-mic">🎙️ Speak Idea</button>
          </div>

          <div id="story-weave-result" role="status" aria-live="polite"
            style="display: ${this.storyChapters.length ? 'block' : 'none'}; background: #ffffff; border-radius: var(--radius-md); padding: 14px; border: 2px solid var(--mystic-rose); font-family: var(--font-story); font-size: 1.1rem; line-height: 1.7;">
            ${this.storyChapters.map((ch, i) => `
              <p style="margin: 0 0 10px;"><strong>✨ Chapter ${i + 1}:</strong> ${escapeHtml(ch.chapterText)}</p>
            `).join('')}
          </div>
        </div>
      </div>
    `;

    this.companionUI?.updateSocraticHints?.([
      { title: '📖 Clue 1: Imagination', content: 'What magical creature or surprise would you love to see in the story?' },
      { title: '✍️ Clue 2: Descriptive Words', content: 'Use glowing, sparkling, or mysterious words to describe it!' },
      { title: '🔗 Clue 3: Sentence Glue', content: 'Start with "Suddenly..." or "Then..." to connect your idea to the story!' }
    ]);
    tutor.setMood('curious', `What happens next in your story, ${name}? Pick an idea or write your own!`);

    const input = stage.querySelector('#coauthor-story-input');
    const wordCount = stage.querySelector('#story-word-count');
    const updateCount = () => {
      const words = input.value.trim() ? input.value.trim().split(/\s+/).length : 0;
      wordCount.textContent = words === 0
        ? '0 words — a whole sentence is a great goal!'
        : `${words} word${words === 1 ? '' : 's'}${words >= 5 ? ' — that is a proper story sentence! 🌟' : ' — keep going, add who, where, or how!'}`;
    };
    input.addEventListener('input', updateCount);

    stage.querySelectorAll('.idea-pill').forEach(pill => {
      pill.addEventListener('click', () => {
        input.value += (input.value && !input.value.endsWith(' ') ? ' ' : '') + pill.dataset.word;
        updateCount();
        input.focus();
        sound.play('pop');
      });
    });

    stage.querySelector('#btn-next-prompt').addEventListener('click', () => {
      this.currentPromptIndex += 1;
      sound.play('pageFlip');
      this.renderStoryCrafter();
    });

    stage.querySelector('#btn-submit-story-turn').addEventListener('click', async () => {
      const text = input.value.trim();
      if (!text) {
        wordCount.textContent = 'Write or speak an idea first — tap an idea pill if you are stuck! 💡';
        tutor.setMood('patient', 'Write or speak an idea for the story first!');
        sound.play('hint');
        input.focus();
        return;
      }

      const res = stage.querySelector('#story-weave-result');
      res.style.display = 'block';
      res.innerHTML = '<em>Weaving your imagination into the living tapestry... ✨</em>';

      let chapterText = this.weaveLocalChapter(text, name);
      try {
        const response = await fetch('/api/story/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, theme: profile.currentTheme || 'dragons', input: text })
        });
        if (response.ok) {
          const data = await response.json();
          if (data.chapter) chapterText = String(data.chapter);
        }
      } catch {
        console.log('Backend API offline, using local story generation.');
      }

      this.storyChapters.push({ prompt: prompt.id, childText: text, chapterText });
      tutor.onSuccess('writing', 'creativeWriting', `Co-authored story chapter ${this.storyChapters.length}`);
      input.value = '';
      updateCount();
      res.innerHTML = this.storyChapters.map((ch, i) => `
        <p style="margin: 0 0 10px;"><strong>✨ Chapter ${i + 1}:</strong> ${escapeHtml(ch.chapterText)}</p>
      `).join('');
      speech.speak(chapterText);
    });

    stage.querySelector('#btn-story-mic').addEventListener('click', () => {
      wordCount.textContent = '🎙️ Listening... say your idea!';
      speech.listen(
        (transcript) => {
          input.value += (input.value && !input.value.endsWith(' ') ? ' ' : '') + transcript;
          updateCount();
          sound.play('sparkle');
        },
        () => {
          wordCount.textContent = '🎙️ I could not hear that — typing your idea works just as well!';
          sound.play('hint');
        }
      );
    });
  }

  /** Turn the child's words into a grammatical next chapter, locally. */
  weaveLocalChapter(text, name) {
    const cleaned = text.replace(/\s+/g, ' ').trim();
    const sentence = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
    const punctuated = /[.!?]$/.test(sentence) ? sentence : `${sentence}.`;
    const templates = [
      `${punctuated} A golden aura illuminated the sky, revealing a hidden passage to the ancient observatory! 🌌`,
      `Suddenly — ${punctuated.charAt(0).toLowerCase() + punctuated.slice(1)} The whole forest held its breath, then burst into sparkling applause. ✨`,
      `${punctuated} ${name} grinned, because the adventure was only just beginning... 🗝️`,
      `${punctuated} Somewhere far above, a friendly star winked and lit the path ahead. ⭐`
    ];
    return templates[this.storyChapters.length % templates.length];
  }

  // --------------------------------------------------------------- anagram
  anagramPuzzles() {
    const puzzles = CURRICULUM.writing.anagramPuzzles;
    return Array.isArray(puzzles) && puzzles.length ? puzzles : FALLBACK_ANAGRAMS;
  }

  renderAnagramForge() {
    const stage = this.container.querySelector('#writing-content-stage');
    if (!stage) return;
    this._renderToken += 1;
    const puzzles = this.anagramPuzzles();
    this.currentAnagramIndex = ((this.currentAnagramIndex % puzzles.length) + puzzles.length) % puzzles.length;
    const puzzle = puzzles[this.currentAnagramIndex];
    this.anagramPlaced = [];
    this.anagramSolved = false;

    // Scramble the bank; never present the answer already spelled out.
    let bank = shuffled(puzzle.letters);
    for (let tries = 0; bank.join('') === puzzle.target && tries < 10; tries++) bank = shuffled(puzzle.letters);

    stage.innerHTML = `
      <div style="display: flex; flex-direction: column; align-items: center; gap: 20px; padding: 10px 0;">
        <div style="text-align: center;">
          <h3 style="font-family: var(--font-title); font-size: 1.3rem; color: var(--text-parchment-ink);">
            🔨 Anagram Rune Forge
            <span style="font-size: 0.85rem; color: var(--text-parchment-muted);">(Puzzle ${this.currentAnagramIndex + 1} of ${puzzles.length})</span>
          </h3>
          <p style="font-family: var(--font-kids); color: var(--text-parchment-muted);">
            Unscramble the runes to forge the word: "${escapeHtml(puzzle.hint)}"
          </p>
          <p style="font-family: var(--font-kids); font-size: 0.85rem; color: var(--text-parchment-muted);">
            Tap letters to place them. Tap a placed letter to take it back.
          </p>
        </div>

        <div class="cauldron-slots" id="forge-slots" style="min-height: 80px;" role="group" aria-label="Your forged word">
          ${puzzle.target.split('').map((_, idx) => `
            <button type="button" class="phoneme-drop-slot" id="forge-slot-${idx}" data-slot="${idx}"
              aria-label="Slot ${idx + 1} of ${puzzle.target.length}, empty">
              <span class="phoneme-slot-char">_</span>
            </button>
          `).join('')}
        </div>

        <div class="letter-gem-bank" id="forge-gem-bank" role="group" aria-label="Scrambled letters">
          ${bank.map((char, idx) => `
            <button type="button" class="letter-gem forge-gem" data-char="${escapeHtml(char)}" data-idx="${idx}"
              aria-label="Place the letter ${escapeHtml(char)}">
              <span>${escapeHtml(char)}</span>
            </button>
          `).join('')}
        </div>

        <div id="forge-feedback" role="status" aria-live="polite"
          style="min-height: 1.4em; font-family: var(--font-kids); font-weight: 700; color: #0369a1; text-align: center;"></div>

        <div style="display: flex; gap: 12px; flex-wrap: wrap; justify-content: center;">
          <button type="button" class="btn-primer" id="btn-forge-submit">✨ Forge Word!</button>
          <button type="button" class="btn-secondary" id="btn-forge-reset">🔄 Reset</button>
          <button type="button" class="btn-secondary" id="btn-forge-next">⏭️ Next Puzzle</button>
        </div>
      </div>
    `;

    this.companionUI?.updateSocraticHints?.([
      { title: '🔨 Clue 1: First Letter', content: `The word begins with the letter '${puzzle.target[0]}'.` },
      { title: '🔍 Clue 2: Rhyme Clue', content: `It rhymes with ${puzzle.rhyme || 'a word you know'}!` },
      { title: '✨ Clue 3: Say It Slowly', content: `Say the clue out loud: "${puzzle.hint}" — which word fits?` }
    ]);
    tutor.setMood('curious', `Unscramble the letters, ${contextMemory.profile.name || 'Explorer'}! Clue: ${puzzle.hint}.`);

    const feedback = stage.querySelector('#forge-feedback');
    const refresh = () => {
      puzzle.target.split('').forEach((_, idx) => {
        const slotEl = stage.querySelector(`#forge-slot-${idx}`);
        const placed = this.anagramPlaced[idx];
        slotEl.classList.toggle('filled', Boolean(placed));
        slotEl.style.borderColor = '';
        slotEl.innerHTML = `<span class="phoneme-slot-char"${placed ? ' style="color: #0369a1;"' : ''}>${placed ? escapeHtml(placed.char) : '_'}</span>`;
        slotEl.setAttribute('aria-label', placed
          ? `Slot ${idx + 1}, contains ${placed.char}. Activate to remove it.`
          : `Slot ${idx + 1} of ${puzzle.target.length}, empty`);
      });
      const used = new Set(this.anagramPlaced.map(p => p.gemIdx));
      stage.querySelectorAll('.forge-gem').forEach(gem => {
        const isUsed = used.has(parseInt(gem.dataset.idx, 10));
        gem.disabled = isUsed;
        gem.style.opacity = isUsed ? '0.3' : '';
        gem.style.pointerEvents = isUsed ? 'none' : '';
      });
    };

    stage.querySelectorAll('.forge-gem').forEach(gem => {
      gem.addEventListener('click', () => {
        if (this.anagramSolved || gem.disabled) return;
        if (this.anagramPlaced.length >= puzzle.target.length) {
          feedback.textContent = 'All slots are full — tap a placed letter to swap it, or press Forge! 🔨';
          return;
        }
        this.anagramPlaced.push({ char: gem.dataset.char, gemIdx: parseInt(gem.dataset.idx, 10) });
        feedback.textContent = '';
        refresh();
        speech.speak(gem.dataset.char);
        sound.play('pop');
      });
    });

    stage.querySelectorAll('.phoneme-drop-slot').forEach(slot => {
      slot.addEventListener('click', () => {
        const idx = parseInt(slot.dataset.slot, 10);
        if (this.anagramSolved || idx >= this.anagramPlaced.length) return;
        this.anagramPlaced.splice(idx, 1); // later letters slide left
        feedback.textContent = '';
        refresh();
        sound.play('pop');
      });
    });

    stage.querySelector('#btn-forge-submit').addEventListener('click', () => {
      if (this.anagramSolved) return;
      if (this.anagramPlaced.length < puzzle.target.length) {
        feedback.textContent = `Place all ${puzzle.target.length} letters first — ${puzzle.target.length - this.anagramPlaced.length} to go! ✨`;
        tutor.setMood('patient', 'Place every letter, then forge the word!');
        sound.play('hint');
        return;
      }
      tutor.registerUserAction();
      const attempt = this.anagramPlaced.map(p => p.char).join('');
      if (attempt === puzzle.target) {
        this.anagramSolved = true;
        feedback.textContent = `🎉 ${puzzle.target}! You forged it! Press Next Puzzle for another.`;
        puzzle.target.split('').forEach((_, idx) => {
          const slotEl = stage.querySelector(`#forge-slot-${idx}`);
          if (slotEl) slotEl.style.borderColor = '#22c55e';
        });
        tutor.onSuccess('writing', 'handwriting', `Forged anagram: ${puzzle.target}`);
        sound.play('success');
        speech.speak(puzzle.target);
      } else {
        let correctCount = 0;
        this.anagramPlaced.forEach((placed, idx) => {
          const slotEl = stage.querySelector(`#forge-slot-${idx}`);
          const isCorrect = placed.char === puzzle.target[idx];
          if (isCorrect) correctCount += 1;
          if (slotEl) slotEl.style.borderColor = isCorrect ? '#22c55e' : '#ef4444';
        });
        feedback.textContent = `You forged ${attempt}. ${correctCount} of ${puzzle.target.length} letters are in the right place — tap a red slot to swap it!`;
        tutor.onMistake('writing', 'handwriting', {
          hint: `Try putting '${puzzle.target[0]}' first. The green slots are already correct!`
        }, `Attempted anagram ${attempt} for ${puzzle.target}`);
      }
    });

    stage.querySelector('#btn-forge-reset').addEventListener('click', () => this.renderAnagramForge());
    stage.querySelector('#btn-forge-next').addEventListener('click', () => {
      this.currentAnagramIndex += 1;
      sound.play('pageFlip');
      this.renderAnagramForge();
    });
  }
}
