/**
 * THE PRIMER — MATHEMATICS REALM (AI ADAPTIVE)
 * The Chrono-Alchemist's Spire: Adaptive Real-Time Ten-Frames, Balance Scales, Fraction Slicers, and Number Line Hops.
 *
 * Progress (current view, position in each challenge bank, solved counts,
 * streak) is persisted to localStorage with safe parsing, so a reload picks
 * up where the child left off. Each view's bank extends the curriculum
 * challenges with generated levels (subtraction ten-frames, multiplication
 * balance groups, more fraction denominators, number lines to 20/50 with
 * skip-counting), and "Generate for My Level" works fully on-device via
 * AdaptiveGenerator's local fallback when no backend/API key is available.
 */

import { CURRICULUM } from '../data/curriculum.js';
import { sound } from '../audio/sound-synth.js';
import { speech } from '../speech/speech-engine.js';
import { tutor } from '../ai/primer-tutor.js';
import { contextMemory } from '../ai/context-memory.js';
import { mastery } from '../ai/mastery-graph.js';
import { AdaptiveGenerator } from '../ai/adaptive-generator.js';

const VIEWS = ['tenframe', 'balance', 'fractions', 'numberline'];
const SKILL_BY_VIEW = {
  tenframe: 'numberSense',
  balance: 'algebraicBalance',
  fractions: 'fractions',
  numberline: 'numberSense'
};
const STORAGE_KEY = 'the_primer_math_progress_v1';

const escapeHtml = (value) => String(value ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const gcd = (a, b) => (b ? gcd(b, a % b) : a);

/** Deterministic option set (stable across renders) around a correct answer. */
function numberOptions(correct, seed = 0) {
  const options = new Set([correct]);
  for (const c of [correct + 1, correct - 1, correct + 2, correct + 3, correct - 2, correct * 2]) {
    if (options.size >= 4) break;
    if (c > 0 && c !== correct) options.add(c);
  }
  let extra = correct + 4;
  while (options.size < 4) options.add(extra++);
  const list = [...options];
  const rotate = ((seed % list.length) + list.length) % list.length;
  return [...list.slice(rotate), ...list.slice(0, rotate)];
}

// ---------------------------------------------------------------------------
// Expanded challenge banks: curriculum levels + generated variety.
// ---------------------------------------------------------------------------

function buildTenFrameBank() {
  const bank = CURRICULUM.math.tenFrameChallenges.map(c => ({ ...c, type: 'tenframe' }));
  const combos = [
    // [initial, target] — making 5–10, then taking away
    [2, 5], [4, 6], [1, 7], [5, 8], [2, 9], [8, 10], [4, 10], [7, 10], [9, 10],
    [8, 5], [10, 7], [9, 6], [7, 4], [10, 3]
  ];
  combos.forEach(([initialCount, targetSum], i) => {
    const adding = targetSum > initialCount;
    bank.push({
      id: `tf_extra_${i}`,
      type: 'tenframe',
      title: adding
        ? `Level ${bank.length + 1}: Making ${targetSum}`
        : `Level ${bank.length + 1}: Taking Away to ${targetSum}`,
      instruction: adding
        ? `We have ${initialCount} orbs. Tap empty cells to add crystals until there are exactly ${targetSum}!`
        : `We have ${initialCount} orbs, but the beacon needs only ${targetSum}. Tap orbs to take them away until ${targetSum} remain!`,
      initialCount,
      targetSum,
      correctAnswer: targetSum - initialCount,
      hintMetaphor: adding
        ? `Start from ${initialCount} and count up to ${targetSum}!`
        : `Start from ${initialCount} and count down to ${targetSum}!`
    });
  });
  return bank;
}

function buildBalanceBank() {
  const bank = CURRICULUM.math.balanceScaleChallenges.map(c => ({
    ...c, type: 'balance', correctAnswer: c.targetMissingWeight
  }));
  const combos = [
    // [leftWeights, rightWeights] — bigger totals, then equal-groups (×)
    [[7, 5], [9]], [[8, 6], [5]], [[12], [7, 2]], [[9, 8], [10]],
    [[15], [6, 4]], [[11, 9], [13]], [[18], [9, 5]],
    [[4, 4, 4], [6]], [[5, 5, 5], [9]], [[3, 3, 3, 3], [5]],
    [[6, 6], [4]], [[7, 7, 7], [12]]
  ];
  combos.forEach(([leftWeights, rightWeights], i) => {
    const totalLeft = leftWeights.reduce((a, b) => a + b, 0);
    const totalRight = rightWeights.reduce((a, b) => a + b, 0);
    const missing = totalLeft - totalRight;
    const isGroups = leftWeights.length > 2 && leftWeights.every(w => w === leftWeights[0]);
    bank.push({
      id: `scale_extra_${i}`,
      type: 'balance',
      title: isGroups
        ? `Level ${bank.length + 1}: Equal Groups (${leftWeights.length} × ${leftWeights[0]})`
        : `Level ${bank.length + 1}: Balance to ${totalLeft}`,
      instruction: isGroups
        ? `Left pan has ${leftWeights.length} groups of ${leftWeights[0]} (${leftWeights.join(' + ')} = ${totalLeft}). Right pan has ${rightWeights.join(' + ')}. What gem balances it?`
        : `Left pan: ${leftWeights.join(' + ')} = ${totalLeft}. Right pan has ${rightWeights.join(' + ')}. What weight makes the beam perfectly level?`,
      leftWeights,
      rightWeights,
      correctAnswer: missing,
      targetMissingWeight: missing,
      options: numberOptions(missing, i + 1),
      hintMetaphor: 'Both pans must hold exactly the same total.'
    });
  });
  return bank;
}

function buildFractionBank() {
  const bank = CURRICULUM.math.fractionChallenges.map(c => ({ ...c, type: 'fraction' }));
  const combos = [
    // [selected, total]
    [1, 2], [1, 4], [2, 3], [1, 5], [3, 5], [4, 5], [1, 6], [5, 6],
    [3, 8], [5, 8], [7, 8], [3, 10], [7, 10], [9, 10]
  ];
  combos.forEach(([selectedSlices, totalSlices], i) => {
    const fractionName = `${selectedSlices}/${totalSlices}`;
    const divisor = gcd(selectedSlices, totalSlices);
    const distractors = [
      `${totalSlices - selectedSlices}/${totalSlices}`,
      `1/${totalSlices}`,
      `${Math.min(totalSlices, selectedSlices + 1)}/${totalSlices}`,
      `${selectedSlices}/${totalSlices + 1}`
    ].filter((v, idx, arr) => v !== fractionName && arr.indexOf(v) === idx).slice(0, 3);
    const rotated = [fractionName, ...distractors];
    const rotate = i % rotated.length;
    const options = [...rotated.slice(rotate), ...rotated.slice(0, rotate)];
    bank.push({
      id: `frac_extra_${i}`,
      type: 'fraction',
      title: `Level ${bank.length + 1}: ${selectedSlices} out of ${totalSlices}`,
      instruction: `The pie is sliced into ${totalSlices} equal pieces. ${selectedSlices} ${selectedSlices === 1 ? 'slice is' : 'slices are'} golden cheese. What fraction is that?`,
      totalSlices,
      selectedSlices,
      fractionName: divisor > 1
        ? `${fractionName} (= ${selectedSlices / divisor}/${totalSlices / divisor})`
        : fractionName,
      options,
      correctIndex: options.indexOf(fractionName)
    });
  });
  return bank;
}

function buildNumberLineBank() {
  const bank = CURRICULUM.math.numberLineChallenges.map(c => ({
    ...c, type: 'numberline', hopStep: 1, minPos: 0, maxPos: 10
  }));
  const combos = [
    // [start, operation, hopStep, hops, min, max]
    [4, '+', 1, 6, 0, 10], [10, '-', 1, 7, 0, 10], [6, '+', 1, 9, 0, 20],
    [15, '-', 1, 8, 0, 20], [12, '+', 1, 7, 0, 20], [18, '-', 1, 9, 0, 20],
    [8, '+', 1, 7, 0, 20], // crosses a ten
    [0, '+', 2, 5, 0, 20], [20, '-', 2, 6, 0, 20], [4, '+', 2, 7, 0, 20],
    [5, '+', 5, 4, 0, 50], [40, '-', 5, 5, 0, 50], [10, '+', 5, 6, 0, 50],
    [27, '+', 1, 6, 20, 40], [34, '-', 1, 7, 20, 40]
  ];
  combos.forEach(([startPos, operation, hopStep, hops, minPos, maxPos], i) => {
    const hopDistance = hopStep * hops;
    const targetPos = operation === '+' ? startPos + hopDistance : startPos - hopDistance;
    bank.push({
      id: `nl_extra_${i}`,
      type: 'numberline',
      title: hopStep > 1
        ? `Level ${bank.length + 1}: Skip-Counting by ${hopStep}s`
        : `Level ${bank.length + 1}: ${operation === '+' ? 'Forward' : 'Backward'} to ${targetPos}`,
      instruction: hopStep > 1
        ? `Start at ${startPos} and make ${hops} hops of ${hopStep} ${operation === '+' ? 'forward' : 'backward'} (${operation}${hopDistance}). Where do you land?`
        : `Start at number ${startPos} and hop ${operation === '+' ? 'forward' : 'backward'} ${hopDistance} spaces (${operation}${hopDistance}). Where does the rover land?`,
      startPos, hopDistance, hopStep, operation, targetPos, minPos, maxPos
    });
  });
  return bank;
}

const BANKS = {
  tenframe: buildTenFrameBank(),
  balance: buildBalanceBank(),
  fractions: buildFractionBank(),
  numberline: buildNumberLineBank()
};

export class MathRealm {
  constructor(container, companionUI) {
    this.container = container;
    this.companionUI = companionUI;
    this.currentCustomChallenge = null;
    this.tenFrameOrbs = [];
    this._solved = false;
    this._advanceTimer = null;
    this._generating = false;

    const saved = this._loadProgress();
    this.currentView = saved.currentView;
    this.tfIndex = saved.indices.tenframe;
    this.balanceIndex = saved.indices.balance;
    this.fractionIndex = saved.indices.fractions;
    this.nlIndex = saved.indices.numberline;
    this.completed = saved.completed;
    this.streak = saved.streak;
    this.bestStreak = saved.bestStreak;
  }

  // --- progress persistence -------------------------------------------------

  _loadProgress() {
    const defaults = {
      currentView: 'tenframe',
      indices: { tenframe: 0, balance: 0, fractions: 0, numberline: 0 },
      completed: { tenframe: 0, balance: 0, fractions: 0, numberline: 0 },
      streak: 0,
      bestStreak: 0
    };
    let raw = null;
    try {
      const saved = typeof localStorage !== 'undefined'
        ? localStorage.getItem(STORAGE_KEY) : null;
      if (saved) raw = JSON.parse(saved);
    } catch (e) {
      console.warn('Could not read saved math progress, starting fresh:', e);
    }
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return defaults;

    const count = (v) => Math.max(0, Math.floor(Number(v)) || 0);
    const index = (v, view) => count(v) % BANKS[view].length;
    return {
      currentView: VIEWS.includes(raw.currentView) ? raw.currentView : defaults.currentView,
      indices: {
        tenframe: index(raw.indices?.tenframe, 'tenframe'),
        balance: index(raw.indices?.balance, 'balance'),
        fractions: index(raw.indices?.fractions, 'fractions'),
        numberline: index(raw.indices?.numberline, 'numberline')
      },
      completed: {
        tenframe: count(raw.completed?.tenframe),
        balance: count(raw.completed?.balance),
        fractions: count(raw.completed?.fractions),
        numberline: count(raw.completed?.numberline)
      },
      streak: count(raw.streak),
      bestStreak: count(raw.bestStreak)
    };
  }

  _saveProgress() {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        currentView: this.currentView,
        indices: {
          tenframe: this.tfIndex,
          balance: this.balanceIndex,
          fractions: this.fractionIndex,
          numberline: this.nlIndex
        },
        completed: this.completed,
        streak: this.streak,
        bestStreak: this.bestStreak
      }));
    } catch (e) {
      console.warn('Could not save math progress:', e);
    }
  }

  // --- shared helpers ---------------------------------------------------------

  mount() {
    this.render();
  }

  _indexFor(view) {
    return {
      tenframe: this.tfIndex, balance: this.balanceIndex,
      fractions: this.fractionIndex, numberline: this.nlIndex
    }[view];
  }

  _setIndex(view, value) {
    const wrapped = ((value % BANKS[view].length) + BANKS[view].length) % BANKS[view].length;
    if (view === 'tenframe') this.tfIndex = wrapped;
    else if (view === 'balance') this.balanceIndex = wrapped;
    else if (view === 'fractions') this.fractionIndex = wrapped;
    else this.nlIndex = wrapped;
    this._saveProgress();
    return wrapped;
  }

  /**
   * The challenge to show for a view: a validated custom (adaptive) one if
   * present and of the right type, otherwise the bank entry at the saved
   * index. A malformed custom challenge can never break rendering.
   */
  _challengeFor(view) {
    const custom = this.currentCustomChallenge;
    const expectedType = view === 'fractions' ? 'fraction' : view;
    if (custom && custom.type === expectedType) {
      const validated = AdaptiveGenerator._validateChallenge('math', custom);
      if (validated) return { challenge: validated, isCustom: true };
      this.currentCustomChallenge = null;
    }
    return { challenge: BANKS[view][this._indexFor(view)], isCustom: false };
  }

  _setHints(hints) {
    if (this.companionUI?.updateSocraticHints) {
      this.companionUI.updateSocraticHints(hints);
    }
  }

  /** Tiered hint object for tutor.onMistake, derived from the problem itself. */
  _mistakeHints(type, challenge, specificHint) {
    const ladder = tutor.getSocraticHints(type, challenge);
    return {
      hint: specificHint,
      hintMetaphor: ladder[0].content,
      visualHint: `${specificHint} ${ladder[1].content}`,
      stepHint: ladder[2].content
    };
  }

  _onMistake(view, type, challenge, specificHint, attemptDescription) {
    if (this._solved) return;
    this.streak = 0;
    this._saveProgress();
    tutor.onMistake('math', SKILL_BY_VIEW[view],
      this._mistakeHints(type, challenge, specificHint), attemptDescription);
  }

  /**
   * Single solved path for every view: guards against double-clicks farming
   * stars, records mastery + persisted progress, refreshes the header, then
   * advances to the next bank challenge (clearing any custom challenge so
   * the same problem never repeats forever).
   */
  _onSolved(view, description) {
    if (this._solved) return;
    this._solved = true;
    this.completed[view] += 1;
    this.streak += 1;
    this.bestStreak = Math.max(this.bestStreak, this.streak);
    this._saveProgress();

    tutor.onSuccess('math', SKILL_BY_VIEW[view], description);
    this._refreshHeader();

    this._clearAdvance();
    this._advanceTimer = setTimeout(() => {
      this._advanceTimer = null;
      // The child may have switched realms meanwhile; don't yank them back.
      if (!this.container?.querySelector?.('#math-content-stage')) return;
      this.currentCustomChallenge = null;
      this._setIndex(view, this._indexFor(view) + 1);
      this.render();
    }, 1800);
  }

  _clearAdvance() {
    if (this._advanceTimer) {
      clearTimeout(this._advanceTimer);
      this._advanceTimer = null;
    }
  }

  /** Stars/level/mastery in the app header, kept in sync after each solve. */
  _refreshHeader() {
    const levelEl = document.getElementById('header-learner-level');
    if (levelEl) levelEl.textContent = `Lvl ${mastery.state.level} • ⭐ ${mastery.state.stars}`;
    const score = mastery.getOverallMastery();
    const fill = document.getElementById('book-progress-fill');
    const label = document.getElementById('book-progress-label');
    if (fill) fill.style.width = `${score}%`;
    if (label) label.textContent = `${score}% Mastery`;
  }

  _progressLabel(view, isCustom) {
    if (isCustom) return '✨ Adaptive Challenge for Your Level';
    const solved = this.completed[view];
    return `Challenge ${this._indexFor(view) + 1} of ${BANKS[view].length}`
      + (solved ? ` • ✅ ${solved} solved` : '')
      + (this.streak >= 2 ? ` • 🔥 ${this.streak} in a row` : '');
  }

  _navButtons(view) {
    return `
      <div style="display: flex; gap: 8px;">
        <button class="btn-secondary btn-icon" data-nav="prev" style="width: 32px; height: 32px;" title="Previous challenge">◀</button>
        <button class="btn-secondary btn-icon" data-nav="next" style="width: 32px; height: 32px;" title="Next challenge">▶</button>
      </div>`;
  }

  _bindNav(stage, view, renderFn) {
    stage.querySelectorAll('[data-nav]').forEach(btn => {
      btn.addEventListener('click', () => {
        this._clearAdvance();
        this.currentCustomChallenge = null;
        this._setIndex(view, this._indexFor(view) + (btn.dataset.nav === 'next' ? 1 : -1));
        renderFn.call(this);
      });
    });
  }

  render() {
    this._clearAdvance();
    const solvedTotal = Object.values(this.completed).reduce((a, b) => a + b, 0);
    this.container.innerHTML = `
      <div class="math-realm-container">
        <!-- Sub navigation -->
        <div class="sub-nav" style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;">
          <div style="display: flex; gap: 8px; flex-wrap: wrap;">
            <button class="sub-nav-btn ${this.currentView === 'tenframe' ? 'active' : ''}" data-view="tenframe">
              🪐 Ten-Frames
            </button>
            <button class="sub-nav-btn ${this.currentView === 'balance' ? 'active' : ''}" data-view="balance">
              ⚖️ Balance Scale
            </button>
            <button class="sub-nav-btn ${this.currentView === 'fractions' ? 'active' : ''}" data-view="fractions">
              🍕 Fraction Slicer
            </button>
            <button class="sub-nav-btn ${this.currentView === 'numberline' ? 'active' : ''}" data-view="numberline">
              🚀 Number Line Hop
            </button>
          </div>

          <div style="display: flex; align-items: center; gap: 10px;">
            <span style="font-family: var(--font-kids); font-size: 0.85rem; color: var(--text-parchment-muted);">
              ⭐ ${mastery.state.stars}${solvedTotal ? ` • ✅ ${solvedTotal} math solved` : ''}${this.streak >= 2 ? ` • 🔥 ${this.streak}` : ''}
            </span>
            <button class="btn-primer" id="btn-ai-adaptive-math" style="font-size: 0.82rem; padding: 5px 12px; background: linear-gradient(135deg, #ffd166 0%, #ff9e00 100%); color: #2a1800;">
              🤖 Generate for My Level
            </button>
          </div>
        </div>

        <div id="math-content-stage">
          <!-- Dynamic Content Loaded Below -->
        </div>
      </div>
    `;

    this.container.querySelectorAll('[data-view]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.currentView = btn.dataset.view;
        this.currentCustomChallenge = null;
        this._saveProgress();
        this.render();
      });
    });

    const adaptiveBtn = this.container.querySelector('#btn-ai-adaptive-math');
    adaptiveBtn.addEventListener('click', async () => {
      if (this._generating) return;
      this._generating = true;
      adaptiveBtn.disabled = true;
      adaptiveBtn.textContent = '✨ Calibrating…';
      sound.play('sparkle');
      tutor.setMood('curious', `Calibrating a math challenge to your exact mastery graph... 🔢`);
      try {
        const challenge = await AdaptiveGenerator.getNextChallenge(
          'math', SKILL_BY_VIEW[this.currentView]);
        if (challenge) {
          this.currentCustomChallenge = challenge;
          const viewByType = {
            tenframe: 'tenframe', balance: 'balance',
            fraction: 'fractions', numberline: 'numberline'
          };
          if (viewByType[challenge.type]) this.currentView = viewByType[challenge.type];
          this._saveProgress();
        }
      } catch (e) {
        console.warn('Adaptive math challenge failed:', e);
        tutor.setMood('patient', `The stars are cloudy for a moment, ${contextMemory.profile.name} — try the next challenge instead!`);
      } finally {
        this._generating = false;
        this.render();
      }
    });

    switch (this.currentView) {
      case 'tenframe': this.renderTenFrame(); break;
      case 'balance': this.renderBalanceScale(); break;
      case 'fractions': this.renderFractionSlicer(); break;
      case 'numberline': this.renderNumberLine(); break;
      default: this.currentView = 'tenframe'; this.renderTenFrame();
    }
  }

  // 1. TEN-FRAME MANIPULATIVE
  renderTenFrame() {
    this._clearAdvance();
    this._solved = false;
    const stage = this.container.querySelector('#math-content-stage');
    if (!stage) return;
    const { challenge, isCustom } = this._challengeFor('tenframe');
    const adding = challenge.targetSum > challenge.initialCount;

    this.tenFrameOrbs = new Array(10).fill(false);
    for (let i = 0; i < challenge.initialCount; i++) {
      this.tenFrameOrbs[i] = true;
    }

    stage.innerHTML = `
      <div class="ten-frame-wrapper">
        <div style="display: flex; justify-content: space-between; width: 100%; align-items: center;">
          <div style="font-family: var(--font-kids); font-size: 0.9rem; color: var(--text-parchment-muted);">
            ${this._progressLabel('tenframe', isCustom)}
          </div>
          ${this._navButtons('tenframe')}
        </div>

        <div class="math-challenge-banner" style="width: 100%;">
          <div>
            <div style="font-size: 0.85rem; color: var(--amber-warmth); text-transform: uppercase; font-weight: 700;">
              ${escapeHtml(challenge.title)}
            </div>
            <div class="math-question-text">
              ${escapeHtml(challenge.instruction)}
            </div>
          </div>
          <button class="btn-primer btn-icon" id="btn-speak-math-question" title="Listen to question">🔊</button>
        </div>

        <div class="ten-frame-grid" id="ten-frame-grid">
          ${this.tenFrameOrbs.map((active, idx) => `
            <div class="ten-frame-cell" data-index="${idx}" role="button" tabindex="0"
                 aria-label="Cell ${idx + 1}${active ? ', filled' : ', empty'}">
              ${active ? `<div class="crystal-orb">⭐</div>` : ''}
            </div>
          `).join('')}
        </div>

        <div id="ten-frame-count" style="font-family: var(--font-kids); font-size: 1rem; color: var(--text-parchment-muted);">
          ${challenge.initialCount} orbs placed • goal: ${challenge.targetSum}
        </div>

        <div style="display: flex; align-items: center; gap: 14px;">
          <button class="btn-primer" id="btn-check-ten-frame">
            ✨ Submit Ten-Frame!
          </button>
          <button class="btn-secondary" id="btn-reset-ten-frame">
            🔄 Reset
          </button>
        </div>
      </div>
    `;

    this._setHints(tutor.getSocraticHints('tenframe', challenge).map(h => ({
      title: h.title, content: h.content
    })));

    tutor.setMood('curious', adding
      ? `Target is ${challenge.targetSum} orbs. Tap empty cells to place crystals!`
      : `We need exactly ${challenge.targetSum} orbs. Tap filled cells to lift crystals away!`);

    this._bindNav(stage, 'tenframe', this.renderTenFrame);

    stage.querySelector('#btn-speak-math-question').addEventListener('click', () => {
      speech.speak(challenge.instruction);
    });

    const countLabel = stage.querySelector('#ten-frame-count');
    const toggleCell = (cell) => {
      if (this._solved) return;
      const idx = parseInt(cell.dataset.index, 10);
      this.tenFrameOrbs[idx] = !this.tenFrameOrbs[idx];
      sound.play('pop');
      cell.innerHTML = this.tenFrameOrbs[idx] ? `<div class="crystal-orb blue">💎</div>` : '';
      cell.setAttribute('aria-label', `Cell ${idx + 1}${this.tenFrameOrbs[idx] ? ', filled' : ', empty'}`);
      const filled = this.tenFrameOrbs.filter(Boolean).length;
      countLabel.textContent = `${filled} orbs placed • goal: ${challenge.targetSum}`;
    };
    stage.querySelectorAll('.ten-frame-cell').forEach(cell => {
      cell.addEventListener('click', () => toggleCell(cell));
      cell.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggleCell(cell);
        }
      });
    });

    stage.querySelector('#btn-check-ten-frame').addEventListener('click', () => {
      if (this._solved) return;
      tutor.registerUserAction();
      const currentFilledCount = this.tenFrameOrbs.filter(Boolean).length;
      if (currentFilledCount === challenge.targetSum) {
        this._onSolved('tenframe', `Completed 10-Frame challenge ${challenge.title}`);
      } else {
        const diff = Math.abs(currentFilledCount - challenge.targetSum);
        this._onMistake('tenframe', 'tenframe', challenge,
          currentFilledCount < challenge.targetSum
            ? `Currently you have ${currentFilledCount} orbs and we need ${challenge.targetSum} — that's ${diff} too few. Which empty cells could you fill?`
            : `Currently you have ${currentFilledCount} orbs and we need ${challenge.targetSum} — that's ${diff} too many. Which orbs could you lift away?`,
          `Counted ${currentFilledCount}`);
      }
    });

    stage.querySelector('#btn-reset-ten-frame').addEventListener('click', () => {
      this.renderTenFrame();
    });
  }

  // 2. BALANCE SCALE OF TRUTH
  renderBalanceScale() {
    this._clearAdvance();
    this._solved = false;
    const stage = this.container.querySelector('#math-content-stage');
    if (!stage) return;
    const { challenge, isCustom } = this._challengeFor('balance');
    const totalLeft = challenge.leftWeights.reduce((a, b) => a + b, 0);
    const totalRightBase = challenge.rightWeights.reduce((a, b) => a + b, 0);
    const missing = totalLeft - totalRightBase;

    stage.innerHTML = `
      <div class="math-realm-container">
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <div style="font-family: var(--font-kids); font-size: 0.9rem; color: var(--text-parchment-muted);">
            ${this._progressLabel('balance', isCustom)}
          </div>
          ${this._navButtons('balance')}
        </div>

        <div class="math-challenge-banner">
          <div>
            <div style="font-size: 0.85rem; color: var(--amber-warmth); text-transform: uppercase; font-weight: 700;">
              ${escapeHtml(challenge.title)}
            </div>
            <div class="math-question-text">
              ${escapeHtml(challenge.instruction)}
            </div>
          </div>
        </div>

        <div class="balance-scale-stage">
          <div class="scale-beam" id="scale-beam-bar">
            <div class="scale-pan left" id="scale-pan-left">
              ${challenge.leftWeights.join(' + ')} (= ${totalLeft})
            </div>
            <div class="scale-pan right" id="scale-pan-right">
              ${challenge.rightWeights.join(' + ')} + ?
            </div>
          </div>
          <div class="scale-fulcrum"></div>
        </div>

        <div style="display: flex; flex-direction: column; align-items: center; gap: 12px; margin-top: 20px;">
          <div style="font-family: var(--font-kids); font-size: 1rem; color: var(--text-parchment-muted);">
            Choose a weight gem to balance the right pan:
          </div>
          <div style="display: flex; gap: 14px; flex-wrap: wrap; justify-content: center;">
            ${challenge.options.map(opt => `
              <button class="btn-primer btn-balance-opt" data-val="${escapeHtml(opt)}" style="min-width: 60px; font-size: 1.25rem;">
                ${escapeHtml(opt)} 💎
              </button>
            `).join('')}
          </div>
        </div>
      </div>
    `;

    const beam = stage.querySelector('#scale-beam-bar');
    beam.style.transform = totalRightBase < totalLeft ? 'rotate(-8deg)'
      : totalRightBase > totalLeft ? 'rotate(8deg)' : 'rotate(0deg)';

    this._setHints(tutor.getSocraticHints('balance', challenge).map(h => ({
      title: h.title, content: h.content
    })));

    tutor.setMood('curious', `Left side has ${totalLeft}. Find the weight gem that balances it!`);

    this._bindNav(stage, 'balance', this.renderBalanceScale);

    stage.querySelectorAll('.btn-balance-opt').forEach(btn => {
      btn.addEventListener('click', () => {
        if (this._solved) return;
        tutor.registerUserAction();
        const val = parseInt(btn.dataset.val, 10);
        const rightPan = stage.querySelector('#scale-pan-right');
        rightPan.textContent = `${challenge.rightWeights.join(' + ')} + ${val}`;

        const totalRight = totalRightBase + val;
        if (totalRight === totalLeft) {
          beam.style.transform = 'rotate(0deg)';
          this._onSolved('balance', `Balanced scale ${totalLeft} = ${totalRight}`);
        } else if (totalRight < totalLeft) {
          beam.style.transform = 'rotate(-8deg)';
          this._onMistake('balance', 'balance', challenge,
            `Still too light on the right: ${totalRight} is less than ${totalLeft}. Try a heavier gem — how much more weight is needed?`,
            `Attempted ${val}`);
        } else {
          beam.style.transform = 'rotate(8deg)';
          this._onMistake('balance', 'balance', challenge,
            `Too heavy on the right: ${totalRight} is more than ${totalLeft}. Try a lighter gem.`,
            `Attempted ${val}`);
        }
      });
    });
  }

  // 3. FRACTION SLICER
  renderFractionSlicer() {
    this._clearAdvance();
    this._solved = false;
    const stage = this.container.querySelector('#math-content-stage');
    if (!stage) return;
    const { challenge, isCustom } = this._challengeFor('fractions');

    stage.innerHTML = `
      <div class="fraction-slicer-area">
        <div style="display: flex; justify-content: space-between; width: 100%; align-items: center;">
          <div style="font-family: var(--font-kids); font-size: 0.9rem; color: var(--text-parchment-muted);">
            ${this._progressLabel('fractions', isCustom)}
          </div>
          ${this._navButtons('fractions')}
        </div>

        <div class="math-challenge-banner" style="width: 100%;">
          <div>
            <div style="font-size: 0.85rem; color: var(--amber-warmth); text-transform: uppercase; font-weight: 700;">
              ${escapeHtml(challenge.title)}
            </div>
            <div class="math-question-text">
              ${escapeHtml(challenge.instruction)}
            </div>
          </div>
        </div>

        <div class="fraction-wheel-container">
          <svg viewBox="0 0 100 100" width="100%" height="100%" id="fraction-svg-pie"
               role="img" aria-label="${challenge.selectedSlices} of ${challenge.totalSlices} slices shaded">
            ${this.renderFractionSVG(challenge.totalSlices, challenge.selectedSlices)}
          </svg>
        </div>

        <div style="display: flex; flex-wrap: wrap; justify-content: center; gap: 12px;">
          ${challenge.options.map((opt, idx) => `
            <button class="btn-primer btn-frac-choice" data-idx="${idx}">
              ${escapeHtml(opt)}
            </button>
          `).join('')}
        </div>
      </div>
    `;

    this._setHints(tutor.getSocraticHints('fraction', challenge).map(h => ({
      title: h.title, content: h.content
    })));

    tutor.setMood('curious', `Look at the golden highlighted pieces. Which fraction represents this?`);

    this._bindNav(stage, 'fractions', this.renderFractionSlicer);

    stage.querySelectorAll('.btn-frac-choice').forEach(btn => {
      btn.addEventListener('click', () => {
        if (this._solved) return;
        tutor.registerUserAction();
        const idx = parseInt(btn.dataset.idx, 10);
        if (idx === challenge.correctIndex) {
          this._onSolved('fractions', `Solved fraction ${challenge.fractionName}`);
        } else {
          this._onMistake('fractions', 'fraction', challenge,
            `Count the colored slices for the top number, and ALL the slices for the bottom number. What do you get?`,
            `Chose ${challenge.options[idx]}`);
        }
      });
    });
  }

  renderFractionSVG(total, selected) {
    const slices = Math.max(2, Math.floor(Number(total)) || 2);
    const shaded = Math.min(slices, Math.max(0, Math.floor(Number(selected)) || 0));
    let paths = '';
    const cx = 50, cy = 50, r = 44;
    const angleStep = (2 * Math.PI) / slices;
    const largeArc = angleStep > Math.PI ? 1 : 0;

    for (let i = 0; i < slices; i++) {
      const startAngle = i * angleStep - Math.PI / 2;
      const endAngle = (i + 1) * angleStep - Math.PI / 2;
      const x1 = (cx + r * Math.cos(startAngle)).toFixed(2);
      const y1 = (cy + r * Math.sin(startAngle)).toFixed(2);
      const x2 = (cx + r * Math.cos(endAngle)).toFixed(2);
      const y2 = (cy + r * Math.sin(endAngle)).toFixed(2);

      const fill = i < shaded ? '#ffd166' : '#f4ebd9';
      paths += `<path d="M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z" fill="${fill}" stroke="#ffffff" stroke-width="2"/>`;
    }
    return paths;
  }

  // 4. NUMBER LINE HOP
  renderNumberLine() {
    this._clearAdvance();
    this._solved = false;
    const stage = this.container.querySelector('#math-content-stage');
    if (!stage) return;
    const { challenge, isCustom } = this._challengeFor('numberline');
    const hopStep = Math.max(1, Math.round(challenge.hopStep) || 1);
    const minPos = Number.isFinite(challenge.minPos) ? challenge.minPos : 0;
    const maxPos = Number.isFinite(challenge.maxPos) ? challenge.maxPos : 10;
    let currentRoverPos = challenge.startPos;

    // Ticks land on every hopStep so skip-counting tracks stay readable;
    // shrink ticks when the track is long (e.g. 0–20) instead of overflowing.
    const ticks = [];
    for (let n = minPos; n <= maxPos; n += hopStep) ticks.push(n);
    if (!ticks.includes(challenge.startPos)) ticks.push(challenge.startPos);
    ticks.sort((a, b) => a - b);
    const tickSize = ticks.length > 16 ? 26 : ticks.length > 11 ? 30 : 36;
    const tickFont = ticks.length > 16 ? '0.72rem' : '0.9rem';

    stage.innerHTML = `
      <div class="number-line-stage">
        <div style="display: flex; justify-content: space-between; width: 100%; align-items: center;">
          <div style="font-family: var(--font-kids); font-size: 0.9rem; color: var(--text-parchment-muted);">
            ${this._progressLabel('numberline', isCustom)}
          </div>
          ${this._navButtons('numberline')}
        </div>

        <div class="math-challenge-banner" style="width: 100%;">
          <div>
            <div style="font-size: 0.85rem; color: var(--amber-warmth); text-transform: uppercase; font-weight: 700;">
              ${escapeHtml(challenge.title)}
            </div>
            <div class="math-question-text">
              ${escapeHtml(challenge.instruction)}
            </div>
          </div>
        </div>

        <div class="number-line-track" style="max-width: 100%;">
          <div class="number-line-axis"></div>
          ${ticks.map(n => `
            <div class="number-line-tick ${n === currentRoverPos ? 'highlight' : ''}" data-val="${n}"
                 style="width: ${tickSize}px; height: ${tickSize}px; font-size: ${tickFont}; flex-shrink: 0;">
              ${n}
            </div>
          `).join('')}
        </div>

        <div id="number-line-pos" style="font-family: var(--font-kids); font-size: 1rem; color: var(--text-parchment-muted);">
          🚀 Rover is at ${currentRoverPos}
        </div>

        <div style="display: flex; flex-wrap: wrap; justify-content: center; gap: 12px;">
          <button class="btn-primer" id="btn-hop-forward">
            🚀 Hop +${hopStep} Forward
          </button>
          <button class="btn-secondary" id="btn-hop-backward">
            ⬅️ Hop −${hopStep} Backward
          </button>
          <button class="btn-primer" id="btn-verify-hop">
            ✨ Land Rover &amp; Check!
          </button>
          <button class="btn-secondary" id="btn-reset-hop">
            🔄 Reset Pad
          </button>
        </div>
      </div>
    `;

    this._setHints(tutor.getSocraticHints('numberline', challenge).map(h => ({
      title: h.title, content: h.content
    })));

    tutor.setMood('curious', hopStep > 1
      ? `Hop the rover in jumps of ${hopStep}, ${challenge.operation === '+' ? 'forward' : 'backward'} from ${challenge.startPos}!`
      : `Hop the rover ${challenge.operation} ${challenge.hopDistance} steps from ${challenge.startPos}!`);

    this._bindNav(stage, 'numberline', this.renderNumberLine);

    const posLabel = stage.querySelector('#number-line-pos');
    const updateTicks = () => {
      stage.querySelectorAll('.number-line-tick').forEach(tick => {
        const val = parseInt(tick.dataset.val, 10);
        tick.classList.toggle('highlight', val === currentRoverPos);
      });
      posLabel.textContent = `🚀 Rover is at ${currentRoverPos}`;
    };

    stage.querySelector('#btn-hop-forward').addEventListener('click', () => {
      if (this._solved || currentRoverPos + hopStep > maxPos) return;
      currentRoverPos += hopStep;
      sound.play('pop');
      updateTicks();
    });

    stage.querySelector('#btn-hop-backward').addEventListener('click', () => {
      if (this._solved || currentRoverPos - hopStep < minPos) return;
      currentRoverPos -= hopStep;
      sound.play('pop');
      updateTicks();
    });

    stage.querySelector('#btn-verify-hop').addEventListener('click', () => {
      if (this._solved) return;
      tutor.registerUserAction();
      if (currentRoverPos === challenge.targetPos) {
        this._onSolved('numberline', `Completed Number Line Hop to ${challenge.targetPos}`);
      } else {
        const direction = currentRoverPos < challenge.targetPos ? 'forward' : 'backward';
        this._onMistake('numberline', 'numberline', challenge,
          `You are at ${currentRoverPos}. Count your hops again from ${challenge.startPos} — do you need to hop a little more ${direction}?`,
          `Landed at ${currentRoverPos}`);
      }
    });

    stage.querySelector('#btn-reset-hop').addEventListener('click', () => {
      if (this._solved) return;
      currentRoverPos = challenge.startPos;
      updateTicks();
      sound.play('pop');
    });
  }
}
