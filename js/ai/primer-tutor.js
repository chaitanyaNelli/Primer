/**
 * THE PRIMER — DEEP PATIENCE AI TUTOR & SOCRATIC SCAFFOLDING
 * Empathy-driven feedback, frustration detection, and multi-tier scaffolding.
 *
 * Works fully client-side: when no AI hint is supplied, the fallback hints
 * below are built from the actual numbers/words in the problem and escalate
 * one tier per mistake — (1) a story metaphor + a question, (2) a concrete
 * visual/counting strategy, (3) a worked first step that still leaves the
 * final step for the child — instead of repeating one generic line.
 */

import { sound } from '../audio/sound-synth.js';
import { speech } from '../speech/speech-engine.js';
import { contextMemory } from './context-memory.js';
import { mastery } from './mastery-graph.js';

const MOODS = ['happy', 'curious', 'patient', 'celebrating', 'mindful'];

const SKILL_PRAISE = {
  phonics: 'You listened to every sound and blended them like a true word-smith',
  readingFluency: 'You read that story clue like a detective',
  handwriting: 'Your rune strokes are getting steadier and braver',
  creativeWriting: 'What an imagination — that idea sparkles',
  numberSense: 'You counted with real care, one step at a time',
  algebraicBalance: 'You made both sides equal — that is real algebra thinking',
  fractions: 'You spotted how the equal parts make the whole',
  resilience: 'You kept going even when it was tricky — that is how masters grow'
};

export class PrimerTutor {
  constructor() {
    this.consecutiveMistakes = 0;
    this.rapidClickCount = 0;
    this.lastClickTime = 0;
    this.frustrationThreshold = 3;
    this.currentMood = 'curious'; // 'happy', 'curious', 'patient', 'celebrating', 'mindful'
    this.onStateChange = null;
    this.onMindfulPauseRequested = null;
    this._lastLineIndex = -1; // avoid repeating the same praise/encouragement twice in a row
  }

  setMood(mood, dialogueText = '') {
    this.currentMood = MOODS.includes(mood) ? mood : 'curious';
    if (this.onStateChange) {
      try {
        this.onStateChange({ mood: this.currentMood, dialogueText });
      } catch (e) {
        console.warn('Tutor state listener failed:', e);
      }
    }
  }

  _pick(lines) {
    if (lines.length < 2) return lines[0];
    let idx = Math.floor(Math.random() * lines.length);
    if (idx === this._lastLineIndex) idx = (idx + 1) % lines.length;
    this._lastLineIndex = idx;
    return lines[idx];
  }

  /**
   * Monitor user interaction cadence for signs of frustration or confusion
   */
  registerUserAction() {
    const now = Date.now();
    const timeDelta = this.lastClickTime ? now - this.lastClickTime : Infinity;
    this.lastClickTime = now;

    // Detect frantic rapid clicking (< 350ms between attempts)
    if (timeDelta < 350) {
      this.rapidClickCount += 1;
    } else {
      this.rapidClickCount = Math.max(0, this.rapidClickCount - 1);
    }

    if (this.rapidClickCount >= 4) {
      this.rapidClickCount = 0;
      this.triggerPatienceIntervention('rapid_clicking');
    }
  }

  /**
   * Called when a child successfully solves a challenge
   */
  onSuccess(realm, skillKey, itemDescription) {
    this.consecutiveMistakes = 0;
    this.rapidClickCount = 0;

    const levelBefore = mastery.state.level;
    const starsBefore = mastery.state.stars;
    mastery.recordAttempt(skillKey, true, realm, itemDescription);
    sound.play('success');

    const name = contextMemory.profile.name;
    const skillLine = SKILL_PRAISE[skillKey];
    const praises = [
      `Splendid, ${name}! Your starlight grows brighter with every discovery!`,
      `Magnificent thinking, ${name}! You saw the pattern with crystal clarity.`,
      `Hooray, ${name}! That was a brilliant stroke of insight.`,
      `You did it, ${name}! The Primer shimmers with your wisdom!`,
      ...(skillLine ? [`${skillLine}, ${name}! ⭐`] : [])
    ];
    let chosenPraise = this._pick(praises);

    if (mastery.state.level > levelBefore) {
      chosenPraise += ` And look — you reached Level ${mastery.state.level}! 🎉`;
    } else if (mastery.state.stars > starsBefore && mastery.state.stars % 10 === 0) {
      chosenPraise += ` That makes ${mastery.state.stars} stars in your collection! ⭐`;
    }

    this.setMood('celebrating', chosenPraise);
    speech.speak(chosenPraise);
    return chosenPraise;
  }

  /**
   * Called when a child makes an error or asks for assistance.
   * hintObject may carry { hint, hintMetaphor, visualHint, stepHint } —
   * whichever tier the child has reached is what they hear, so repeated
   * mistakes get more concrete help instead of the same line again.
   */
  onMistake(realm, skillKey, hintObject, itemDescription) {
    this.consecutiveMistakes += 1;
    mastery.recordAttempt(skillKey, false, realm, itemDescription);
    sound.play('hint');

    const name = contextMemory.profile.name;
    const hints = (hintObject && typeof hintObject === 'object') ? hintObject : {};
    const tier = Math.min(this.consecutiveMistakes, 3);
    const tierText =
      (tier === 1 && (hints.hintMetaphor || hints.hint)) ||
      (tier === 2 && (hints.visualHint || hints.hint || hints.hintMetaphor)) ||
      (tier === 3 && (hints.stepHint || hints.hint || hints.visualHint || hints.hintMetaphor)) ||
      this._fallbackHint(skillKey, tier);

    if (this.consecutiveMistakes >= this.frustrationThreshold) {
      // Still give the most concrete clue before the mindful pause, so the
      // child returns knowing exactly what to try next.
      this.triggerPatienceIntervention('mistakes', tierText);
      return tierText;
    }

    const gentleEncouragements = [
      `What an intriguing idea, ${name}! Let us take a slow, curious look together.`,
      `Every master was once an apprentice, ${name}. Let's look at this clue:`,
      `No rush at all, ${name}! Take a gentle breath and let's explore this step.`,
      `Good trying, ${name} — mistakes are just signposts. Here is a clue:`
    ];
    const hintText = `${this._pick(gentleEncouragements)} ${tierText}`;

    this.setMood('patient', hintText);
    speech.speak(hintText);
    return hintText;
  }

  /** Skill-aware Socratic fallback when a realm supplies no hint at all. */
  _fallbackHint(skillKey, tier) {
    const metaphor = {
      numberSense: () => contextMemory.getThemedMetaphor('addition'),
      algebraicBalance: () => contextMemory.getThemedMetaphor('balance'),
      fractions: () => contextMemory.getThemedMetaphor('fractions'),
      phonics: () => contextMemory.getThemedMetaphor('phonics'),
      readingFluency: () => 'following the story footprints back to the clue',
      handwriting: () => 'tracing the glowing path the way a comet crosses the sky',
      creativeWriting: () => 'opening a tiny door in your imagination and peeking inside'
    }[skillKey]?.() || 'exploring this puzzle one small piece at a time';

    const bySkill = {
      numberSense: [
        `Imagine ${metaphor}. Which number are we starting from, and which number are we aiming for?`,
        'Touch each one as you count out loud — did any get counted twice, or skipped?',
        'Start from the first number and count up on your fingers, one finger per step. Where do you land?'
      ],
      algebraicBalance: [
        `Imagine ${metaphor}. What does the left side add up to altogether?`,
        'Add up each side separately first. Which side is heavier, and by how much?',
        'Write it as: what I have + ? = the other side. Count up from what you have to reach it.'
      ],
      fractions: [
        `Imagine ${metaphor}. Into how many equal pieces is the whole cut?`,
        'Count ALL the pieces first — that is the bottom number. Then count only the coloured ones for the top.',
        'Say it as a sentence: "___ out of ___ pieces are coloured." Those two numbers are your fraction.'
      ],
      phonics: [
        `Imagine ${metaphor}. What sound does the word start with?`,
        'Say the word very slowly, like a robot. Which sound do you hear in the middle?',
        'Stretch the word out: first sound… middle sound… last sound. Now blend them back together.'
      ]
    };
    const lines = bySkill[skillKey] || [
      `Imagine ${metaphor}. What is the very first small step you could try?`,
      'Look at the parts one at a time. Which part do you already understand?',
      'Try just the first tiny step, then check: does it look right so far?'
    ];
    return lines[Math.min(tier, 3) - 1];
  }

  /**
   * Trigger Mindful Pause when frustration or overwhelm is sensed
   */
  triggerPatienceIntervention(reason, clueToRemember = '') {
    sound.play('breatheIn');
    // Reset the counter here (not only when the pause modal closes) so a
    // child who dismisses the pause is not sent straight back into it.
    if (reason === 'mistakes') this.consecutiveMistakes = 0;

    const name = contextMemory.profile.name;
    const mindfulMsg = `Let's take a peaceful starlight breath together, ${name}. Breathe in the calm light... and release.`
      + (clueToRemember ? ` When you are ready, remember this clue: ${clueToRemember}` : '');
    this.setMood('mindful', mindfulMsg);
    speech.speak(mindfulMsg);

    if (this.onMindfulPauseRequested) {
      try {
        this.onMindfulPauseRequested(reason);
      } catch (e) {
        console.warn('Mindful pause listener failed:', e);
      }
    }
  }

  /**
   * Generate Socratic Hint Ladder for the current problem.
   * Accepts the challenge shapes used by the realms (ten-frame, balance,
   * fraction, number line, phonics word) and derives concrete, escalating
   * clues from the problem's own numbers — the last rung works the first
   * step but leaves the final answer for the child to find.
   */
  getSocraticHints(levelType, problemData = {}) {
    const p = (problemData && typeof problemData === 'object') ? problemData : {};
    const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : null);
    let ladder = null;

    const initial = num(p.initialCount);
    const target = num(p.targetSum);
    if (levelType === 'tenframe' || (initial !== null && target !== null)) {
      const adding = target >= initial;
      ladder = [
        `We start with ${initial} and want ${target}. Do we need to add orbs, or take some away?`,
        adding
          ? `The top row holds 5. Count the empty spaces one by one — how many spaces are waiting?`
          : `Count how many orbs are sitting beyond ${target} — those are the ones to lift away.`,
        adding
          ? `Count up from ${initial}: ${initial + 1}, ${initial + 2}, … until you reach ${target}. How many steps did you count?`
          : `Count down from ${initial} until you reach ${target}. How many orbs did you remove?`
      ];
    } else if (Array.isArray(p.leftWeights) && Array.isArray(p.rightWeights)) {
      const left = p.leftWeights.reduce((a, b) => a + (num(b) || 0), 0);
      const right = p.rightWeights.reduce((a, b) => a + (num(b) || 0), 0);
      ladder = [
        `Imagine ${contextMemory.getThemedMetaphor('balance')}. What does the left pan add up to?`,
        `The left pan is ${p.leftWeights.join(' + ')} = ${left}. The right pan already has ${right}. Which side needs more?`,
        `Count up from ${right} to ${left}: that many steps is the missing gem. ${right} + ? = ${left}`
      ];
    } else if (num(p.totalSlices) && num(p.selectedSlices) !== null) {
      ladder = [
        `Imagine ${contextMemory.getThemedMetaphor('fractions')}. Are all the pieces the same size?`,
        `Count every piece in the whole circle first — that number goes underneath the line.`,
        `Now count only the golden pieces for the top number: "___ out of ${p.totalSlices}".`
      ];
    } else if (num(p.startPos) !== null && num(p.hopDistance) !== null) {
      const forward = p.operation !== '-';
      const step = num(p.hopStep) || 1;
      const hops = Math.max(1, Math.round(p.hopDistance / step));
      ladder = [
        `The rover starts at ${p.startPos}. Should it hop ${forward ? 'forward to bigger numbers' : 'backward to smaller numbers'}?`,
        `It makes ${hops} hop${hops === 1 ? '' : 's'} of ${step}. Point at each landing spot as you count.`,
        `Hop with me: start at ${p.startPos}, then ${forward ? '+' : '−'}${step} is ${p.startPos + (forward ? step : -step)}… keep going ${hops} times. Where do you land?`
      ];
    } else if (Array.isArray(p.phonemes) && p.phonemes.length) {
      ladder = [
        `Imagine ${contextMemory.getThemedMetaphor('phonics')}. What sound begins the word?`,
        `Say it slowly: /${String(p.phonemes[0]).toLowerCase()}/ … what sound comes next?`,
        `Stretch every sound: ${p.phonemes.map(s => `/${String(s).toLowerCase()}/`).join(' … ')} — now blend them fast!`
      ];
    }

    const [metaphor, visual, step] = ladder || [
      p.hintMetaphor || 'Think of how each piece fits into the whole story. What do you notice first?',
      p.visualHint || 'Observe the colour-coded parts on your parchment canvas. Which part is the clue?',
      p.stepHint || 'Try just the first small step, then check whether it looks right.'
    ];

    return [
      { level: 1, title: '🌟 Level 1: The Cosmic Story Metaphor', content: p.hintMetaphor && ladder ? `${p.hintMetaphor} ${metaphor}` : metaphor },
      { level: 2, title: '🔍 Level 2: Visual Scaffolding', content: p.visualHint || visual },
      { level: 3, title: '✨ Level 3: Step-by-Step Discovery', content: p.stepHint || step }
    ];
  }
}

export const tutor = new PrimerTutor();
