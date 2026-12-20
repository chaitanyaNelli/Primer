/**
 * THE PRIMER — READING & PHONICS REALM (AI ADAPTIVE)
 * The Scribe's Haven: Adaptive Real-Time Phonics Cauldron & Interactive Story Loom.
 *
 * Works fully client-side: when the optional /api backend is unreachable,
 * adaptive words and summoned stories fall back to local curriculum content
 * instead of silently doing nothing.
 */

import { CURRICULUM } from '../data/curriculum.js';
import { sound } from '../audio/sound-synth.js';
import { speech } from '../speech/speech-engine.js';
import { tutor } from '../ai/primer-tutor.js';
import { contextMemory } from '../ai/context-memory.js';
import { AdaptiveGenerator } from '../ai/adaptive-generator.js';

/** Escape text that came from the child, profile, or an API before innerHTML. */
export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/** Fisher–Yates shuffle of a copy (sort(() => Math.random() - 0.5) is biased). */
function shuffled(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Normalise a word challenge from the curriculum or the adaptive API.
 * Returns null for anything unusable so callers can fall back locally.
 * Phonemes may arrive as an array or a "S-U-N" / "S U N" string; when they
 * don't spell the word (e.g. legacy "A_E" magic-E markers) we fall back to
 * the word's own letters so the gems always spell the target.
 */
export function normalizeWord(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const word = String(raw.word || raw.target || '').trim().toUpperCase();
  if (!/^[A-Z]+$/.test(word)) return null;
  let phonemes = raw.phonemes;
  if (typeof phonemes === 'string') phonemes = phonemes.split(/[\s\-·/]+/).filter(Boolean);
  phonemes = Array.isArray(phonemes)
    ? phonemes.map(p => String(p).trim().toUpperCase()).filter(Boolean)
    : [];
  if (!phonemes.length || phonemes.join('') !== word) phonemes = word.split('');
  return {
    word,
    phonemes,
    emoji: String(raw.emoji || '✨'),
    hint: String(raw.hint || 'Listen to each sound and blend them together!'),
    metaphor: raw.metaphor ? String(raw.metaphor) : '',
    levelLabel: raw.levelLabel ? String(raw.levelLabel) : '',
    syllables: Array.isArray(raw.syllables) && raw.syllables.length ? raw.syllables.map(String) : [word]
  };
}

/** Normalise a story from the curriculum or the story API; null if unusable. */
export function normalizeStory(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.pages)) return null;
  const pages = raw.pages
    .map(page => {
      if (!page || typeof page !== 'object') return null;
      const text = String(page.text || (Array.isArray(page.words) ? page.words.join(' ') : '')).trim();
      if (!text) return null;
      const options = Array.isArray(page.options) ? page.options.map(String) : [];
      const correctIndex = Number.isInteger(page.correctIndex) ? page.correctIndex : 0;
      return {
        text,
        words: text.split(/\s+/),
        focusWords: Array.isArray(page.focusWords) ? page.focusWords.map(String) : [],
        question: page.question ? String(page.question) : '',
        options,
        correctIndex: Math.min(Math.max(correctIndex, 0), Math.max(options.length - 1, 0))
      };
    })
    .filter(Boolean);
  if (!pages.length) return null;
  return {
    id: String(raw.id || `story_${Date.now()}`),
    title: String(raw.title || 'A Magical Tale'),
    theme: String(raw.theme || ''),
    illustration: String(raw.illustration || '📖✨'),
    caption: String(raw.caption || ''),
    pages
  };
}

const DISTRACTOR_POOL = ['B', 'T', 'M', 'R', 'S', 'P', 'L', 'D', 'N', 'A', 'E', 'I', 'O', 'SH', 'CH', 'ST', 'OO', 'AI'];

export class ReadingRealm {
  constructor(container, companionUI) {
    this.container = container;
    this.companionUI = companionUI;
    this.currentView = 'cauldron'; // 'cauldron' | 'storybook'
    this.currentLevelIndex = 0;
    this.currentWordIndex = 0;
    this.currentStoryIndex = 0;
    this.currentStoryPage = 0;
    this.placedPhonemes = [];   // letter per slot, or null
    this.placedGemIndexes = []; // which gem bank entry fills each slot
    this.activeStories = CURRICULUM.reading.stories.map(normalizeStory).filter(Boolean);
    this.currentCustomWord = null;
    this.cauldronSolved = false;
    this.answeredQuestions = new Set(); // "storyIdx:page" already answered correctly
    this._renderToken = 0; // invalidates pending timers after navigation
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
      <div class="reading-realm-container">
        <div class="sub-nav" style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">
          <div style="display: flex; gap: 10px;" role="group" aria-label="Reading activities">
            ${viewBtn('cauldron', 'btn-view-cauldron', '✨ Phoneme Cauldron Lab')}
            ${viewBtn('storybook', 'btn-view-storybook', `📖 Living Story Library (${this.activeStories.length})`)}
          </div>

          ${this.currentView === 'storybook' ? `
            <button type="button" class="btn-primer" id="btn-summon-ai-story" style="font-size: 0.85rem; padding: 6px 14px;">
              ✨ Summon New Story
            </button>
          ` : `
            <div style="display: flex; gap: 8px; flex-wrap: wrap;">
              <button type="button" class="btn-primer" id="btn-ai-adaptive-word" style="font-size: 0.82rem; padding: 5px 12px; background: linear-gradient(135deg, #4deeea 0%, #00b4d8 100%); color: #041c2c;">
                🤖 Generate for My Level
              </button>
              <div style="display: flex; gap: 4px;" role="group" aria-label="Phonics level">
                ${CURRICULUM.reading.levels.map((lvl, idx) => `
                  <button type="button" class="sub-nav-btn ${idx === this.currentLevelIndex ? 'active' : ''}"
                    data-lvl="${idx}" aria-pressed="${idx === this.currentLevelIndex}"
                    aria-label="Level ${idx + 1}: ${escapeHtml(lvl.title)}"
                    style="font-size: 0.78rem; padding: 4px 8px;">
                    Lvl ${idx + 1}
                  </button>
                `).join('')}
              </div>
            </div>
          `}
        </div>

        <div id="reading-content-stage"></div>
      </div>
    `;

    this.container.querySelector('#btn-view-cauldron').addEventListener('click', () => {
      this.currentView = 'cauldron';
      this.render();
    });
    this.container.querySelector('#btn-view-storybook').addEventListener('click', () => {
      this.currentView = 'storybook';
      this.render();
    });

    const aiStoryBtn = this.container.querySelector('#btn-summon-ai-story');
    if (aiStoryBtn) aiStoryBtn.addEventListener('click', () => this.summonNewAIStory());

    const aiWordBtn = this.container.querySelector('#btn-ai-adaptive-word');
    if (aiWordBtn) {
      aiWordBtn.addEventListener('click', async () => {
        sound.play('sparkle');
        tutor.setMood('curious', 'Calibrating a new phonics rune to your exact mastery level... ✨');
        this.currentCustomWord = await this.fetchAdaptiveWord();
        if (this.currentView === 'cauldron') this.renderCauldron();
      });
    }

    this.container.querySelectorAll('[data-lvl]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.currentCustomWord = null;
        this.currentLevelIndex = parseInt(btn.dataset.lvl, 10);
        this.currentWordIndex = 0;
        sound.play('pop');
        this.render();
      });
    });

    if (this.currentView === 'cauldron') this.renderCauldron();
    else this.renderStorybook();
  }

  /**
   * Ask the adaptive API for a word; offline / no-key, pick a local word
   * near the current level instead of leaving the child with nothing.
   */
  async fetchAdaptiveWord() {
    try {
      const challenge = normalizeWord(await AdaptiveGenerator.getNextChallenge('reading', 'phonics'));
      if (challenge) return { ...challenge, levelLabel: challenge.levelLabel || '✨ Adaptive Challenge' };
    } catch (e) {
      console.warn('Adaptive word unavailable, using local curriculum:', e);
    }
    const levels = CURRICULUM.reading.levels;
    const pool = [levels[this.currentLevelIndex], levels[this.currentLevelIndex + 1]]
      .filter(Boolean)
      .flatMap(lvl => lvl.words);
    const current = this.currentTarget()?.word;
    const choices = pool.filter(w => w.word !== current);
    const pick = choices[Math.floor(Math.random() * choices.length)] || pool[0];
    return { ...normalizeWord(pick), levelLabel: '✨ Picked for Your Level' };
  }

  currentTarget() {
    const level = CURRICULUM.reading.levels[this.currentLevelIndex];
    return this.currentCustomWord || normalizeWord(level?.words[this.currentWordIndex]);
  }

  renderCauldron() {
    const stage = this.container.querySelector('#reading-content-stage');
    if (!stage) return;
    this._renderToken += 1;
    const token = this._renderToken;
    const level = CURRICULUM.reading.levels[this.currentLevelIndex];
    const target = this.currentTarget();
    if (!target) return;
    this.cauldronSolved = false;
    this.placedPhonemes = new Array(target.phonemes.length).fill(null);
    this.placedGemIndexes = new Array(target.phonemes.length).fill(null);

    // Target gems + 3 distractors that aren't already part of the word.
    const distractors = shuffled(DISTRACTOR_POOL.filter(l => !target.phonemes.includes(l)));
    const gemLetters = shuffled([...target.phonemes, ...distractors.slice(0, 3)]);

    stage.innerHTML = `
      <div class="cauldron-area">
        <div style="display: flex; justify-content: space-between; width: 100%; align-items: center;">
          <div style="font-family: var(--font-kids); font-size: 0.95rem; color: var(--text-parchment-muted);">
            ${escapeHtml(target.levelLabel || level.title)} • ${this.currentCustomWord ? '✨ Adaptive' : `Word ${this.currentWordIndex + 1} of ${level.words.length}`}
          </div>
          <div style="display: flex; gap: 8px;">
            <button type="button" class="btn-secondary btn-icon" id="btn-prev-word" style="width: 34px; height: 34px;" aria-label="Previous word">◀</button>
            <button type="button" class="btn-secondary btn-icon" id="btn-next-word" style="width: 34px; height: 34px;" aria-label="Next word">▶</button>
          </div>
        </div>

        <div class="target-word-card">
          <div class="target-image-display" id="cauldron-emoji-target" aria-hidden="true">${escapeHtml(target.emoji)}</div>
          <div>
            <div style="font-family: var(--font-title); font-size: 1.15rem; color: var(--gold-glow);">
              Target Word: ${escapeHtml(target.word)}
              ${target.syllables.length > 1 ? `<span style="font-size: 0.85rem;">(${target.syllables.map(escapeHtml).join(' · ')})</span>` : ''}
            </div>
            <div class="target-word-hint">"${escapeHtml(target.hint)}"</div>
            <button type="button" class="btn-secondary" id="btn-hear-word" style="margin-top: 6px; font-size: 0.82rem; padding: 4px 12px;">
              🔊 Hear the sounds
            </button>
          </div>
        </div>

        <div class="cauldron-stage">
          <div style="font-family: var(--font-kids); font-size: 0.95rem; color: var(--text-parchment-muted); margin-bottom: 8px;">
            Tap, drag, or use Tab + Enter to place the runes. Tap a filled slot to take its rune back.
          </div>

          <div class="cauldron-slots" id="cauldron-slots-container" role="group" aria-label="Slots for the word ${escapeHtml(target.word)}">
            ${target.phonemes.map((p, idx) => `
              <button type="button" class="phoneme-drop-slot" data-slot="${idx}" id="slot-${idx}"
                aria-label="Slot ${idx + 1} of ${target.phonemes.length}, empty">
                <span class="phoneme-slot-char">?</span>
              </button>
            `).join('')}
          </div>

          <div class="letter-gem-bank" id="letter-gems-bank" role="group" aria-label="Letter runes">
            ${gemLetters.map((letter, gemIdx) => `
              <button type="button" class="letter-gem" draggable="true" data-letter="${escapeHtml(letter)}" data-gem="${gemIdx}"
                aria-label="Place the sound ${escapeHtml(letter)}">
                <span>${escapeHtml(letter)}</span>
                <span class="phoneme-sublabel">/${escapeHtml(letter.toLowerCase())}/</span>
              </button>
            `).join('')}
          </div>

          <div id="cauldron-feedback" role="status" aria-live="polite"
            style="min-height: 1.4em; margin-top: 12px; font-family: var(--font-kids); font-weight: 700; color: #0369a1;"></div>
        </div>

        <div style="display: flex; gap: 14px; margin-top: 10px;">
          <button type="button" class="btn-primer" id="btn-cauldron-blend">🔮 Blend Sounds &amp; Summon Word!</button>
          <button type="button" class="btn-secondary" id="btn-cauldron-reset">🔄 Reset</button>
        </div>
      </div>
    `;

    const middle = target.phonemes.length > 2
      ? `The middle sound is /${target.phonemes[Math.floor(target.phonemes.length / 2)].toLowerCase()}/.`
      : `It ends with /${target.phonemes[target.phonemes.length - 1].toLowerCase()}/.`;
    this.companionUI?.updateSocraticHints?.([
      { title: '🌱 Clue 1: Initial Sound', content: `The first sound is /${target.phonemes[0].toLowerCase()}/.` },
      { title: '🔍 Clue 2: Next Sound', content: middle },
      { title: '✨ Clue 3: Complete Word', content: `Spell ${target.phonemes.join(' - ')} to complete "${target.word}"!` }
    ]);
    tutor.setMood('curious', `Can you forge the word "${target.word}"? Listen: / ${target.phonemes.join(' / / ')} /`);

    const stepWord = (delta) => {
      this.currentCustomWord = null;
      this.currentWordIndex = (this.currentWordIndex + delta + level.words.length) % level.words.length;
      sound.play('pop');
      this.renderCauldron();
    };
    stage.querySelector('#btn-prev-word').addEventListener('click', () => stepWord(-1));
    stage.querySelector('#btn-next-word').addEventListener('click', () => stepWord(1));
    stage.querySelector('#btn-hear-word').addEventListener('click', () => {
      speech.speak(`${target.phonemes.join('... ')}. ${target.word}!`, { rate: 0.8 });
    });

    stage.querySelectorAll('.letter-gem').forEach(gem => {
      gem.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('text/plain', JSON.stringify({
          letter: gem.dataset.letter, gemIdx: parseInt(gem.dataset.gem, 10)
        }));
        sound.play('pop');
      });
      gem.addEventListener('click', () => {
        if (gem.disabled || this.cauldronSolved) return;
        sound.play('pop');
        speech.speak(gem.dataset.letter);
        const emptySlotIdx = this.placedPhonemes.findIndex(p => p === null);
        if (emptySlotIdx === -1) {
          this.setCauldronFeedback('All slots are full — tap a slot to take a rune back, or press Blend! 🔮');
          return;
        }
        this.placeLetterInSlot(gem.dataset.letter, emptySlotIdx, parseInt(gem.dataset.gem, 10));
      });
    });

    stage.querySelectorAll('.phoneme-drop-slot').forEach(slot => {
      const slotIdx = parseInt(slot.dataset.slot, 10);
      slot.addEventListener('dragover', (e) => { e.preventDefault(); slot.classList.add('drag-over'); });
      slot.addEventListener('dragleave', () => slot.classList.remove('drag-over'));
      slot.addEventListener('drop', (e) => {
        e.preventDefault();
        slot.classList.remove('drag-over');
        try {
          const { letter, gemIdx } = JSON.parse(e.dataTransfer.getData('text/plain'));
          this.placeLetterInSlot(letter, slotIdx, gemIdx);
        } catch { /* drag from outside the gem bank: ignore */ }
      });
      slot.addEventListener('click', () => this.clearSlot(slotIdx));
    });

    stage.querySelector('#btn-cauldron-blend').addEventListener('click', () => {
      if (token === this._renderToken) this.checkCauldronSubmission();
    });
    stage.querySelector('#btn-cauldron-reset').addEventListener('click', () => this.renderCauldron());
  }

  setCauldronFeedback(message) {
    const el = this.container.querySelector('#cauldron-feedback');
    if (el) el.textContent = message;
  }

  /** Refresh slot + gem visuals from placedPhonemes / placedGemIndexes. */
  refreshCauldronSlots() {
    this.placedPhonemes.forEach((letter, idx) => {
      const slotEl = this.container.querySelector(`#slot-${idx}`);
      if (!slotEl) return;
      slotEl.classList.toggle('filled', letter !== null);
      slotEl.style.borderColor = '';
      slotEl.innerHTML = `<span class="phoneme-slot-char"${letter ? ' style="color: #0369a1;"' : ''}>${letter ? escapeHtml(letter) : '?'}</span>`;
      slotEl.setAttribute('aria-label', letter
        ? `Slot ${idx + 1}, contains ${letter}. Activate to remove it.`
        : `Slot ${idx + 1} of ${this.placedPhonemes.length}, empty`);
    });
    const usedGems = new Set(this.placedGemIndexes.filter(i => i !== null));
    this.container.querySelectorAll('.letter-gem').forEach(gem => {
      const used = usedGems.has(parseInt(gem.dataset.gem, 10));
      gem.disabled = used;
      gem.style.opacity = used ? '0.3' : '';
      gem.style.pointerEvents = used ? 'none' : '';
    });
  }

  placeLetterInSlot(letter, slotIdx, gemIdx = null) {
    if (this.cauldronSolved || slotIdx < 0 || slotIdx >= this.placedPhonemes.length) return;
    // A gem can only sit in one slot; replacing a slot frees its old gem.
    if (gemIdx !== null && this.placedGemIndexes.includes(gemIdx)) return;
    this.placedPhonemes[slotIdx] = letter;
    this.placedGemIndexes[slotIdx] = gemIdx;
    this.refreshCauldronSlots();
    this.setCauldronFeedback('');
    sound.play('sparkle');
  }

  clearSlot(slotIdx) {
    if (this.cauldronSolved || this.placedPhonemes[slotIdx] === null) return;
    this.placedPhonemes[slotIdx] = null;
    this.placedGemIndexes[slotIdx] = null;
    this.refreshCauldronSlots();
    sound.play('pop');
  }

  async checkCauldronSubmission() {
    if (this.cauldronSolved) return;
    const target = this.currentTarget();
    if (!target) return;

    const emptyCount = this.placedPhonemes.filter(p => p === null).length;
    if (emptyCount > 0) {
      // Not a mistake — just unfinished. Don't record it against mastery.
      this.setCauldronFeedback(`Almost! ${emptyCount} slot${emptyCount === 1 ? '' : 's'} still empty — place a rune in every slot. ✨`);
      tutor.setMood('patient', `Fill every glowing slot first, then blend the sounds together!`);
      sound.play('hint');
      return;
    }

    tutor.registerUserAction();
    const attempt = this.placedPhonemes.join('');
    if (attempt === target.phonemes.join('')) {
      this.cauldronSolved = true;
      tutor.onSuccess('reading', 'phonics', `Forged ${target.word}`);
      sound.play('success');
      this.setCauldronFeedback(`🎉 ${target.phonemes.join(' + ')} = ${target.word}! You forged it!`);
      const emojiTarget = this.container.querySelector('#cauldron-emoji-target');
      if (emojiTarget) {
        emojiTarget.style.transform = 'scale(1.3) rotate(10deg)';
        setTimeout(() => { emojiTarget.style.transform = 'scale(1)'; }, 800);
      }
      const token = this._renderToken;
      setTimeout(async () => {
        // Don't hijack the screen if the child moved to another view/realm.
        if (token !== this._renderToken || this.currentView !== 'cauldron') return;
        if (!this.container.querySelector('#reading-content-stage')) return;
        this.currentCustomWord = await this.fetchAdaptiveWord();
        if (token === this._renderToken && this.currentView === 'cauldron') this.renderCauldron();
      }, 2200);
      return;
    }

    // Show exactly which slots are right / wrong instead of a bare "wrong".
    let correctCount = 0;
    this.placedPhonemes.forEach((letter, idx) => {
      const slotEl = this.container.querySelector(`#slot-${idx}`);
      const isCorrect = letter === target.phonemes[idx];
      if (isCorrect) correctCount += 1;
      if (slotEl) slotEl.style.borderColor = isCorrect ? '#22c55e' : '#ef4444';
    });
    const firstWrong = this.placedPhonemes.findIndex((letter, idx) => letter !== target.phonemes[idx]);
    this.setCauldronFeedback(
      `You spelled ${attempt}. ${correctCount} of ${target.phonemes.length} sounds are right — ` +
      `check slot ${firstWrong + 1}: it should sound like /${target.phonemes[firstWrong].toLowerCase()}/. Tap it to swap the rune!`
    );
    let dynamicHint = null;
    try {
      dynamicHint = await AdaptiveGenerator.getDynamicSocraticHint(target.word, attempt);
    } catch { /* local hint below */ }
    tutor.onMistake('reading', 'phonics', {
      hint: dynamicHint || `Listen closely: ${target.phonemes.join(' - ')}. Slot ${firstWrong + 1} needs /${target.phonemes[firstWrong].toLowerCase()}/.`,
      hintMetaphor: target.metaphor || ''
    }, `Attempted ${attempt} for ${target.word}`);
  }

  renderStorybook() {
    const stage = this.container.querySelector('#reading-content-stage');
    if (!stage) return;
    this._renderToken += 1;
    if (!this.activeStories.length) {
      stage.innerHTML = '<p style="font-family: var(--font-kids);">No stories yet — summon one above! ✨</p>';
      return;
    }
    this.currentStoryIndex = Math.min(Math.max(this.currentStoryIndex, 0), this.activeStories.length - 1);
    const story = this.activeStories[this.currentStoryIndex];
    const totalPages = story.pages.length;
    this.currentStoryPage = Math.min(Math.max(this.currentStoryPage, 0), totalPages - 1);
    const page = story.pages[this.currentStoryPage];
    const questionKey = `${story.id}:${this.currentStoryPage}`;
    const alreadyAnswered = this.answeredQuestions.has(questionKey);
    // Shuffle options once per render so the answer isn't always first,
    // while remembering which shuffled entry is correct.
    const shuffledOptions = shuffled(page.options.map((text, idx) => ({ text, correct: idx === page.correctIndex })));

    stage.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; flex-wrap: wrap; gap: 10px;">
        <div style="display: flex; align-items: center; gap: 10px;">
          <label for="story-selector-dropdown" style="font-family: var(--font-kids); font-weight: 700; color: var(--text-parchment-muted);">Choose Tale:</label>
          <select id="story-selector-dropdown" style="padding: 6px 14px; border-radius: var(--radius-md); border: 1px solid var(--gold-border); background: #ffffff; font-family: var(--font-kids); font-size: 0.95rem; color: #2b1f13;">
            ${this.activeStories.map((s, idx) => `
              <option value="${idx}" ${idx === this.currentStoryIndex ? 'selected' : ''}>
                ${escapeHtml(s.illustration)} ${escapeHtml(s.title)}
              </option>
            `).join('')}
          </select>
        </div>
        <div style="font-family: var(--font-kids); font-size: 0.9rem; color: var(--text-parchment-muted);" aria-label="Page ${this.currentStoryPage + 1} of ${totalPages}">
          Page ${this.currentStoryPage + 1} of ${totalPages}
        </div>
      </div>

      <div class="storybook-layout">
        <div class="story-illustration-frame">
          <div class="story-art-emoji" aria-hidden="true">${escapeHtml(story.illustration)}</div>
          <div class="story-caption">${escapeHtml(story.caption)}</div>
          ${page.focusWords.length ? `
            <div style="margin-top: 12px; font-family: var(--font-kids); font-size: 0.9rem; color: var(--text-parchment-muted);">
              ⭐ Focus words: ${page.focusWords.map(escapeHtml).join(' · ')}
            </div>` : ''}
        </div>

        <div>
          <div class="story-text-card" aria-label="Story text. Activate any word to hear it.">
            ${page.words.map(w => {
              const clean = w.replace(/[^a-zA-Z'-]/g, '');
              return `<button type="button" class="story-interactive-word" data-word="${escapeHtml(clean)}"
                aria-label="Hear the word ${escapeHtml(clean)}"
                style="background: none; border: none;">${escapeHtml(w)}</button>`;
            }).join(' ')}
          </div>

          <div class="word-inspector" id="word-inspector-box">
            <div>
              <span style="font-size: 0.8rem; color: var(--text-parchment-muted);">Tapped Word Breakdown:</span>
              <div id="inspector-word-title" role="status" aria-live="polite" style="font-family: var(--font-kids); font-size: 1.3rem; font-weight: 700; color: #0369a1;">
                Tap any word to hear pronunciation!
              </div>
            </div>
            <button type="button" class="btn-primer btn-icon" id="btn-speak-word" aria-label="Hear the tapped word again" style="display: none; width: 36px; height: 36px;">🔊</button>
          </div>

          ${page.question && page.options.length ? `
            <div style="margin-top: 14px; background: rgba(255, 255, 255, 0.7); border-radius: var(--radius-md); padding: 14px; border: 1px dashed var(--gold-border);">
              <div style="font-family: var(--font-kids); font-weight: 700; font-size: 0.95rem; color: #854d0e; margin-bottom: 8px;">
                💡 Comprehension Quest: ${escapeHtml(page.question)}
              </div>
              <div style="display: flex; flex-wrap: wrap; gap: 8px;" role="group" aria-label="Answer choices">
                ${shuffledOptions.map((opt, optIdx) => `
                  <button type="button" class="sub-nav-btn btn-story-option" data-correct="${opt.correct}"
                    ${alreadyAnswered ? 'disabled' : ''} style="background: #ffffff;">
                    ${escapeHtml(opt.text)}
                  </button>
                `).join('')}
              </div>
              <div id="story-question-feedback" role="status" aria-live="polite"
                style="margin-top: 8px; font-family: var(--font-kids); font-weight: 700; color: #0369a1;">
                ${alreadyAnswered ? '✅ You already solved this quest — great reading!' : ''}
              </div>
            </div>
          ` : ''}

          <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 18px; flex-wrap: wrap; gap: 10px;">
            <div style="display: flex; gap: 8px;">
              <button type="button" class="btn-secondary" id="btn-prev-page" ${this.currentStoryPage === 0 ? 'disabled style="opacity: 0.5;"' : ''}>
                ◀ Previous Page
              </button>
              <button type="button" class="btn-secondary" id="btn-next-page" ${this.currentStoryPage === totalPages - 1 ? 'disabled style="opacity: 0.5;"' : ''}>
                Next Page ▶
              </button>
            </div>
            <button type="button" class="btn-primer" id="btn-read-story-aloud">🔊 Read Page Aloud</button>
          </div>
        </div>
      </div>
    `;

    tutor.setMood('curious', `Reading "${story.title}". Tap any word to sound it out!`);

    stage.querySelector('#story-selector-dropdown').addEventListener('change', (e) => {
      this.currentStoryIndex = parseInt(e.target.value, 10);
      this.currentStoryPage = 0;
      sound.play('pageFlip');
      this.renderStorybook();
    });

    stage.querySelectorAll('.story-interactive-word').forEach(wordEl => {
      wordEl.addEventListener('click', () => {
        const rawWord = wordEl.dataset.word;
        if (!rawWord) return;
        wordEl.classList.add('reading-active');
        setTimeout(() => wordEl.classList.remove('reading-active'), 800);
        sound.play('sparkle');
        speech.speak(rawWord);
        const titleEl = stage.querySelector('#inspector-word-title');
        const speakBtn = stage.querySelector('#btn-speak-word');
        if (titleEl) titleEl.textContent = `"${rawWord}" (/ ${rawWord.split('').join(' · ')} /)`;
        if (speakBtn) {
          speakBtn.style.display = 'inline-flex';
          speakBtn.onclick = () => speech.speak(rawWord);
        }
      });
    });

    const turnPage = (delta) => {
      this.currentStoryPage += delta;
      sound.play('pageFlip');
      this.renderStorybook();
    };
    stage.querySelector('#btn-prev-page')?.addEventListener('click', () => {
      if (this.currentStoryPage > 0) turnPage(-1);
    });
    stage.querySelector('#btn-next-page')?.addEventListener('click', () => {
      if (this.currentStoryPage < totalPages - 1) turnPage(1);
    });
    stage.querySelector('#btn-read-story-aloud').addEventListener('click', () => {
      speech.speak(page.text, { rate: 0.85 });
    });

    stage.querySelectorAll('.btn-story-option').forEach(btn => {
      btn.addEventListener('click', () => {
        if (btn.disabled || this.answeredQuestions.has(questionKey)) return;
        const feedback = stage.querySelector('#story-question-feedback');
        if (btn.dataset.correct === 'true') {
          btn.style.background = '#dcfce7';
          btn.style.borderColor = '#22c55e';
          stage.querySelectorAll('.btn-story-option').forEach(b => { b.disabled = true; });
          this.answeredQuestions.add(questionKey);
          if (feedback) feedback.textContent = '🎉 Correct! You found the clue in the story!';
          sound.play('success');
          tutor.onSuccess('reading', 'readingFluency', `Answered question for ${story.title}`);
        } else {
          btn.style.background = '#fee2e2';
          btn.style.borderColor = '#ef4444';
          btn.disabled = true; // one guess per option; keep trying the others
          if (feedback) feedback.textContent = 'Not quite — look back at the story text above and try another answer! 🔍';
          tutor.onMistake('reading', 'readingFluency', { hint: 'Look back at the story text above to find the clue!' }, 'Wrong comprehension option');
        }
      });
    });
  }

  /** Local 3-page story woven from the child's idea — no backend needed. */
  buildLocalStory(concept, name) {
    const idea = concept.replace(/\s+/g, ' ').trim().replace(/[.!?]+$/, '');
    const titleIdea = idea.charAt(0).toUpperCase() + idea.slice(1);
    return normalizeStory({
      id: `story_local_${Date.now()}`,
      title: `${name} and ${titleIdea}`.slice(0, 80),
      theme: 'Your Imagination',
      illustration: '🌟📖',
      caption: `A tale woven from your idea: ${idea}.`,
      pages: [
        {
          text: `One starry evening, ${name} set out on an adventure: ${idea}.`,
          focusWords: ['starry', 'evening', 'adventure'],
          question: 'When did the adventure begin?',
          options: ['At breakfast', 'One starry evening', 'At noon'],
          correctIndex: 1
        },
        {
          text: `Along the way, ${name} found a glowing map that hummed a gentle tune.`,
          focusWords: ['glowing', 'map', 'gentle'],
          question: 'What did the glowing map do?',
          options: ['It hummed a gentle tune', 'It flew away', 'It turned into a cake'],
          correctIndex: 0
        },
        {
          text: `By following the music, ${name} reached the end of the quest and cheered under the moon.`,
          focusWords: ['following', 'music', 'quest', 'moon'],
          question: 'How did the quest end?',
          options: ['With a nap', 'With a race', 'With a cheer under the moon'],
          correctIndex: 2
        }
      ]
    });
  }

  async summonNewAIStory() {
    const profile = contextMemory.profile;
    const name = profile.name || 'Explorer';
    sound.play('harp');
    const promptConcept = prompt(
      `What magical quest shall The Primer weave for ${name}? (e.g. finding a hidden time machine, discovering a flying island):`,
      'exploring the cosmic star gateway'
    );
    if (!promptConcept || !promptConcept.trim()) return;
    tutor.setMood('curious', `Weaving a brand new illustrated story for ${name}... ✨`);

    let story = null;
    try {
      const resp = await fetch('/api/story/summon-book', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, theme: profile.currentTheme || 'space', concept: promptConcept })
      });
      if (resp.ok) {
        const data = await resp.json();
        story = normalizeStory(data.story);
      }
    } catch (e) {
      console.warn('Story API unreachable, weaving locally:', e);
    }
    if (!story) story = this.buildLocalStory(promptConcept, name);

    this.activeStories.unshift(story);
    this.currentStoryIndex = 0;
    this.currentStoryPage = 0;
    sound.play('success');
    this.render(); // refresh the library count in the sub-nav too
    speech.speak(`Behold! The Primer has summoned "${story.title}"!`);
  }
}
