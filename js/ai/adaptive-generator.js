/**
 * THE PRIMER — CLIENT ADAPTIVE AI CHALLENGE GENERATOR
 * Dynamically queries the backend/Gemini AI for custom challenges tailored to the child's live knowledge state.
 *
 * No API key / no server required: if the backend is unreachable (static
 * hosting, file://, offline, slow, or it returns a malformed challenge),
 * a local procedural generator builds an equivalent challenge on-device,
 * scaled by the child's age + mastery and themed to their interests.
 * getNextChallenge therefore always resolves to a usable challenge and
 * getDynamicSocraticHint always resolves to a hint string.
 */

import { contextMemory } from './context-memory.js';
import { mastery } from './mastery-graph.js';

const FETCH_TIMEOUT_MS = 3000;
let warnedOffline = false; // log the offline fallback once, not per challenge

const randInt = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const shuffle = (arr) => {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};
const gcd = (a, b) => (b ? gcd(b, a % b) : a);

/** 4 distinct positive options around the correct answer, shuffled. */
function numberOptions(correct, spread = 3) {
  const options = new Set([correct]);
  const candidates = shuffle([
    correct + 1, correct - 1, correct + 2, correct - 2,
    correct + spread, correct + spread + 1, correct * 2, Math.max(1, correct - spread)
  ]);
  for (const c of candidates) {
    if (options.size >= 4) break;
    if (Number.isInteger(c) && c > 0 && c !== correct) options.add(c);
  }
  let extra = correct + 4;
  while (options.size < 4) options.add(extra++);
  return shuffle([...options]);
}

const THEME_NOUNS = {
  dragons: { item: 'golden stars', place: 'dragon nest', friend: 'Pip the dragon' },
  space: { item: 'plasma batteries', place: 'rocket', friend: 'Rover Pip' },
  ocean: { item: 'shiny pearls', place: 'coral reef', friend: 'Lumina the dolphin' },
  forest: { item: 'acorns', place: 'hollow tree', friend: 'the squirrel' }
};

export class AdaptiveGenerator {
  /**
   * Request an adaptive challenge from the AI engine based on child's current knowledge & mastery.
   * Falls back to the on-device generator; never returns null.
   */
  static async getNextChallenge(realm, skillKey) {
    const profile = contextMemory.profile;
    const skillData = mastery.state.skills[skillKey] || { score: 50 };
    const masteryScore = Number.isFinite(skillData.score) ? skillData.score : mastery.getOverallMastery();

    const remote = await this._fetchJson('/api/adaptive/next-challenge', {
      realm,
      skillKey,
      name: profile.name,
      age: profile.age,
      theme: profile.currentTheme || 'dragons',
      masteryScore
    });
    const validated = this._validateChallenge(realm, remote?.challenge);
    if (validated) return validated;

    return this.generateLocalChallenge(realm, skillKey, masteryScore);
  }

  /**
   * Request a bespoke Socratic Hint for the specific mistake made by the child.
   * Falls back to a local hint built from the attempt; never returns null.
   */
  static async getDynamicSocraticHint(challengeContext, mistakeAttempt) {
    const profile = contextMemory.profile;
    const remote = await this._fetchJson('/api/adaptive/socratic-hint', {
      name: profile.name,
      theme: profile.currentTheme || 'dragons',
      context: challengeContext,
      attempt: mistakeAttempt
    });
    if (remote?.success && typeof remote.hint === 'string' && remote.hint.trim()) {
      return remote.hint.trim();
    }
    return this.generateLocalHint(challengeContext, mistakeAttempt);
  }

  /** POST JSON with a hard timeout; resolves to null on any failure. */
  static async _fetchJson(url, body) {
    // file:// and other non-http contexts have no backend to ask.
    if (typeof fetch === 'undefined') return null;
    if (typeof location !== 'undefined' && !/^https?:$/.test(location.protocol)) return null;

    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS) : null;
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        ...(controller ? { signal: controller.signal } : {})
      });
      if (!response.ok) return null;
      return await response.json();
    } catch (e) {
      if (!warnedOffline) {
        warnedOffline = true;
        console.warn('Adaptive API unreachable, using on-device generator:', e?.message || e);
      }
      return null;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  /**
   * A remote (AI-generated) challenge is only trusted if it carries every
   * field the realms render with; anything malformed is replaced locally
   * instead of crashing a realm or posing an unsolvable problem.
   */
  static _validateChallenge(realm, challenge) {
    if (!challenge || typeof challenge !== 'object') return null;
    const num = (v) => Number.isFinite(Number(v));
    const text = (v, fallback) => (typeof v === 'string' && v.trim() ? v : fallback);

    if (realm === 'reading') {
      if (typeof challenge.word !== 'string' || !challenge.word.trim()) return null;
      if (!Array.isArray(challenge.phonemes) || !challenge.phonemes.length
          || !challenge.phonemes.every(p => typeof p === 'string' && p)) return null;
      return {
        ...challenge,
        word: challenge.word.toUpperCase(),
        phonemes: challenge.phonemes.map(p => p.toUpperCase()),
        emoji: text(challenge.emoji, '✨'),
        hint: text(challenge.hint, 'Sound out each part slowly!'),
        metaphor: text(challenge.metaphor, `The sound /${challenge.phonemes[0].toLowerCase()}/ comes first!`),
        levelLabel: text(challenge.levelLabel, 'Adaptive Phonics')
      };
    }

    if (realm === 'math') {
      const base = {
        ...challenge,
        title: text(challenge.title, 'Adaptive Math Challenge'),
        instruction: text(challenge.instruction, 'Solve this math puzzle!'),
        hintMetaphor: text(challenge.hintMetaphor, 'Break it into smaller friendly parts!')
      };
      switch (challenge.type) {
        case 'tenframe': {
          if (!num(challenge.initialCount) || !num(challenge.targetSum)) return null;
          const initialCount = Math.min(10, Math.max(0, Math.round(challenge.initialCount)));
          const targetSum = Math.min(10, Math.max(0, Math.round(challenge.targetSum)));
          if (initialCount === targetSum) return null; // already solved
          return { ...base, initialCount, targetSum, correctAnswer: targetSum - initialCount };
        }
        case 'balance': {
          const weights = (v) => Array.isArray(v) && v.length && v.every(num)
            ? v.map(n => Math.round(Number(n))) : null;
          const leftWeights = weights(challenge.leftWeights);
          const rightWeights = weights(challenge.rightWeights);
          if (!leftWeights || !rightWeights) return null;
          const missing = leftWeights.reduce((a, b) => a + b, 0)
            - rightWeights.reduce((a, b) => a + b, 0);
          if (missing <= 0) return null;
          const options = Array.isArray(challenge.options)
            ? [...new Set(challenge.options.filter(num).map(n => Math.round(Number(n))))]
            : [];
          return {
            ...base, leftWeights, rightWeights,
            correctAnswer: missing,
            targetMissingWeight: missing,
            options: options.includes(missing) && options.length >= 2 ? options : numberOptions(missing)
          };
        }
        case 'fraction': {
          if (!num(challenge.totalSlices) || !num(challenge.selectedSlices)) return null;
          const totalSlices = Math.min(12, Math.max(2, Math.round(challenge.totalSlices)));
          const selectedSlices = Math.min(totalSlices, Math.max(0, Math.round(challenge.selectedSlices)));
          const fractionName = `${selectedSlices}/${totalSlices}`;
          let options = Array.isArray(challenge.options)
            ? challenge.options.filter(o => typeof o === 'string' && o.trim()) : [];
          if (!options.some(o => o.startsWith(fractionName)) || options.length < 2) {
            options = shuffle([fractionName, `${totalSlices - selectedSlices}/${totalSlices}`,
              `1/${totalSlices}`, `${Math.min(totalSlices, selectedSlices + 1)}/${totalSlices}`]
              .filter((v, i, a) => a.indexOf(v) === i));
          }
          return {
            ...base, totalSlices, selectedSlices,
            fractionName: text(challenge.fractionName, fractionName),
            options,
            correctIndex: options.findIndex(o => o.startsWith(fractionName))
          };
        }
        case 'numberline': {
          if (!num(challenge.startPos) || !num(challenge.hopDistance)) return null;
          const startPos = Math.round(challenge.startPos);
          const hopDistance = Math.abs(Math.round(challenge.hopDistance));
          const operation = challenge.operation === '-' ? '-' : '+';
          if (!hopDistance) return null;
          const targetPos = operation === '+' ? startPos + hopDistance : startPos - hopDistance;
          return {
            ...base, startPos, hopDistance, operation, targetPos,
            hopStep: num(challenge.hopStep) ? Math.max(1, Math.round(challenge.hopStep)) : 1,
            minPos: num(challenge.minPos) ? Math.round(challenge.minPos) : Math.min(0, targetPos),
            maxPos: num(challenge.maxPos) ? Math.round(challenge.maxPos) : Math.max(10, targetPos)
          };
        }
        default:
          return null;
      }
    }

    // writing / anything else: accept if it carries at least one known field
    const known = ['runeChar', 'storyStarter', 'storyQuestion', 'suggestedWords', 'hint'];
    return known.some(k => challenge[k] !== undefined) ? challenge : null;
  }

  /** Difficulty tier 1–4 from mastery, nudged by age (audience is 4–11). */
  static _tier(masteryScore) {
    const age = contextMemory.profile.age || 6;
    let tier = masteryScore < 55 ? 1 : masteryScore < 72 ? 2 : masteryScore < 88 ? 3 : 4;
    if (age <= 5) tier = Math.min(tier, 2);
    if (age >= 9) tier = Math.max(tier, 3);
    return tier;
  }

  static generateLocalChallenge(realm, skillKey, masteryScore = 50) {
    const tier = this._tier(masteryScore);
    if (realm === 'math') return this._localMathChallenge(skillKey, tier);
    if (realm === 'writing') return this._localWritingChallenge(tier);
    return this._localReadingChallenge(tier);
  }

  static _localMathChallenge(skillKey, tier) {
    const profile = contextMemory.profile;
    const nouns = THEME_NOUNS[profile.currentTheme] || THEME_NOUNS.dragons;
    const name = profile.name;

    const typeBySkill = {
      fractions: 'fraction',
      algebraicBalance: 'balance',
      numberSense: pick(['tenframe', 'numberline', 'tenframe'])
    };
    const type = typeBySkill[skillKey]
      || pick(['tenframe', 'balance', 'fraction', 'numberline']);

    if (type === 'tenframe') {
      // Tier 1: add up to a small target. Tier 2+: make 10, or take away.
      let initialCount; let targetSum;
      if (tier === 1) {
        targetSum = randInt(5, 8);
        initialCount = randInt(1, targetSum - 1);
      } else if (Math.random() < 0.35) {
        initialCount = randInt(6, 10);
        targetSum = randInt(2, initialCount - 1);
      } else {
        targetSum = 10;
        initialCount = randInt(2, 9);
      }
      const adding = targetSum > initialCount;
      return {
        type, tier,
        title: adding ? `Making ${targetSum} with ${nouns.item}` : `Sharing ${nouns.item} away`,
        instruction: adding
          ? `${name} has ${initialCount} ${nouns.item} in the ${nouns.place}. Tap the empty cells to add more until there are exactly ${targetSum}!`
          : `There are ${initialCount} ${nouns.item}, but ${nouns.friend} needs some. Tap orbs to take them away until exactly ${targetSum} remain!`,
        initialCount, targetSum,
        correctAnswer: targetSum - initialCount,
        hintMetaphor: `Imagine ${contextMemory.getThemedMetaphor(adding ? 'addition' : 'subtraction')}.`,
        visualHint: 'The top row holds 5 — use it as a stepping stone.',
        stepHint: adding
          ? `Count up from ${initialCount} to ${targetSum}, one finger per step.`
          : `Count down from ${initialCount} to ${targetSum} as you lift orbs away.`
      };
    }

    if (type === 'balance') {
      let leftWeights; let rightWeights;
      if (tier >= 3 && Math.random() < 0.5) {
        // Multiplication as equal groups: 3 groups of 4 vs 6 + ?
        const group = randInt(3, 6);
        const groups = randInt(2, 4);
        leftWeights = Array(groups).fill(group);
        const total = group * groups;
        const rightBase = randInt(2, total - 2);
        rightWeights = [rightBase];
      } else {
        const maxTotal = [10, 14, 20, 30][tier - 1];
        const total = randInt(6, maxTotal);
        const leftA = randInt(2, total - 2);
        leftWeights = tier === 1 ? [total] : [leftA, total - leftA];
        const rightBase = randInt(1, total - 2);
        rightWeights = tier >= 3 && rightBase > 3
          ? [Math.floor(rightBase / 2), rightBase - Math.floor(rightBase / 2)]
          : [rightBase];
      }
      const totalLeft = leftWeights.reduce((a, b) => a + b, 0);
      const totalRight = rightWeights.reduce((a, b) => a + b, 0);
      const missing = totalLeft - totalRight;
      return {
        type, tier,
        title: 'Balance Scale of Truth',
        instruction: `Left pan: ${leftWeights.join(' + ')} = ${totalLeft}. Right pan has ${rightWeights.join(' + ')}. What weight gem makes the beam perfectly level?`,
        leftWeights, rightWeights,
        correctAnswer: missing,
        targetMissingWeight: missing,
        options: numberOptions(missing, tier + 1),
        hintMetaphor: `Imagine ${contextMemory.getThemedMetaphor('balance')}.`,
        visualHint: `Both pans must hold the same total: ${totalLeft}.`,
        stepHint: `Count up from ${totalRight} to ${totalLeft} — that is the missing gem.`
      };
    }

    if (type === 'fraction') {
      const denominators = [[2, 3, 4], [3, 4, 5, 6], [4, 5, 6, 8, 10], [6, 8, 10, 12]][tier - 1];
      const totalSlices = pick(denominators);
      const selectedSlices = randInt(1, totalSlices - 1);
      const fractionName = `${selectedSlices}/${totalSlices}`;
      const divisor = gcd(selectedSlices, totalSlices);
      const simplified = divisor > 1
        ? `${selectedSlices / divisor}/${totalSlices / divisor}` : null;
      const distractors = shuffle([
        `${totalSlices - selectedSlices}/${totalSlices}`,
        `1/${totalSlices}`,
        `${Math.min(totalSlices, selectedSlices + 1)}/${totalSlices}`,
        `${selectedSlices}/${totalSlices + 1}`,
        '1/2'
      ].filter((v, i, a) => v !== fractionName && a.indexOf(v) === i)).slice(0, 3);
      const options = shuffle([fractionName, ...distractors]);
      return {
        type, tier,
        title: `Fraction Slicer (${fractionName})`,
        instruction: `The pie at the ${nouns.place} is sliced into ${totalSlices} equal pieces. ${selectedSlices} piece${selectedSlices === 1 ? ' is' : 's are'} golden. What fraction is golden?`,
        totalSlices, selectedSlices,
        fractionName: simplified ? `${fractionName} (= ${simplified})` : fractionName,
        options,
        correctIndex: options.indexOf(fractionName),
        hintMetaphor: `Imagine ${contextMemory.getThemedMetaphor('fractions')}.`,
        visualHint: 'Bottom number = all the pieces. Top number = golden pieces.',
        stepHint: `Say it: "${selectedSlices} out of ${totalSlices}" — now write those two numbers.`
      };
    }

    // numberline
    let startPos; let hopStep = 1; let hops; let operation;
    if (tier === 1) {
      operation = Math.random() < 0.7 ? '+' : '-';
      startPos = operation === '+' ? randInt(1, 6) : randInt(5, 10);
      hops = randInt(2, operation === '+' ? 10 - startPos : startPos);
    } else if (tier === 2) {
      operation = pick(['+', '+', '-']);
      startPos = operation === '+' ? randInt(4, 14) : randInt(9, 20);
      hops = randInt(3, operation === '+' ? 20 - startPos : startPos - 1);
    } else if (Math.random() < 0.55) {
      // Skip-counting hops of 2 or 5
      hopStep = pick([2, 5]);
      operation = pick(['+', '+', '-']);
      hops = randInt(3, 6);
      const distance = hopStep * hops;
      startPos = operation === '+'
        ? randInt(0, Math.max(0, 50 - distance))
        : randInt(distance, 50);
      if (hopStep === 2) startPos -= startPos % 2;
      if (hopStep === 5) startPos -= startPos % 5;
    } else {
      // Crossing a ten, e.g. 27 + 6, inside a 20-wide window
      operation = pick(['+', '-']);
      const ten = pick([20, 30, 40]);
      startPos = operation === '+' ? ten - randInt(2, 6) : ten + randInt(2, 6);
      hops = randInt(5, 9);
    }
    const hopDistance = hopStep * hops;
    const targetPos = operation === '+' ? startPos + hopDistance : startPos - hopDistance;
    const lo = Math.min(startPos, targetPos);
    const hi = Math.max(startPos, targetPos);
    // Keep the rendered track readable: a window of at most ~20 units for
    // single hops; skip-counting tracks show only the landing numbers.
    const minPos = hopStep > 1 ? Math.max(0, lo - hopStep * 2)
      : Math.max(0, Math.min(lo - 2, hi - 18));
    const maxPos = hopStep > 1 ? hi + hopStep * 2 : minPos + Math.max(10, hi - minPos + 2);
    return {
      type, tier,
      title: hopStep > 1 ? `Skip-Counting Hops of ${hopStep}` : 'Number Line Hop',
      instruction: hopStep > 1
        ? `${nouns.friend} starts at ${startPos} and makes ${hops} hops of ${hopStep} ${operation === '+' ? 'forward' : 'backward'} (${operation}${hopDistance}). Where does it land?`
        : `Start at number ${startPos} and hop ${operation === '+' ? 'forward' : 'backward'} ${hopDistance} spaces (${operation}${hopDistance}). Where does the rover land?`,
      startPos, hopDistance, hopStep, operation, targetPos, minPos, maxPos,
      correctAnswer: targetPos,
      hintMetaphor: `Imagine ${contextMemory.getThemedMetaphor('numberline')}.`,
      visualHint: `Point at ${startPos} first — the starting number is not a hop.`,
      stepHint: `Count each landing spot out loud: ${startPos} ${operation} ${hopStep} is ${startPos + (operation === '+' ? hopStep : -hopStep)}, then keep going.`
    };
  }

  static _localReadingChallenge(tier) {
    const banks = [
      [ // CVC
        { word: 'SUN', phonemes: ['S', 'U', 'N'], emoji: '☀️', hint: 'The bright warm star of the day', metaphor: 'Starts with /s/, like a snake!' },
        { word: 'CAT', phonemes: ['C', 'A', 'T'], emoji: '🐱', hint: 'A fluffy purring companion', metaphor: 'Rhymes with hat!' },
        { word: 'FOX', phonemes: ['F', 'O', 'X'], emoji: '🦊', hint: 'A clever animal with a bushy tail', metaphor: 'Ends with the /ks/ sound!' },
        { word: 'BUG', phonemes: ['B', 'U', 'G'], emoji: '🐞', hint: 'A tiny spotted crawler on a leaf', metaphor: 'Middle vowel is short /u/!' },
        { word: 'MAP', phonemes: ['M', 'A', 'P'], emoji: '🗺️', hint: 'Shows the secret mountain trails', metaphor: 'Begins with /m/!' },
        { word: 'GEM', phonemes: ['G', 'E', 'M'], emoji: '💎', hint: 'A sparkling subterranean crystal', metaphor: 'Glows with short /e/!' },
        { word: 'PIG', phonemes: ['P', 'I', 'G'], emoji: '🐷', hint: 'A cheerful pink farm friend', metaphor: 'Rhymes with wig!' },
        { word: 'EGG', phonemes: ['E', 'GG'], emoji: '🥚', hint: 'A baby bird sleeps inside', metaphor: 'Two G runes, one /g/ sound!' }
      ],
      [ // blends & digraphs
        { word: 'STAR', phonemes: ['ST', 'A', 'R'], emoji: '⭐', hint: 'A diamond twinkling in space', metaphor: 'Blend /st/ at the start!' },
        { word: 'SHIP', phonemes: ['SH', 'I', 'P'], emoji: '⛵', hint: 'Sails across rolling waves', metaphor: 'Digraph /sh/ makes one quiet sound!' },
        { word: 'FROG', phonemes: ['FR', 'O', 'G'], emoji: '🐸', hint: 'Hops from lily pad to lily pad', metaphor: 'Blend /fr/ like fresh!' },
        { word: 'DRUM', phonemes: ['DR', 'U', 'M'], emoji: '🥁', hint: 'Plays the royal heartbeat rhythm', metaphor: 'Blend /dr/ like dream!' },
        { word: 'MOON', phonemes: ['M', 'OO', 'N'], emoji: '🌙', hint: 'The silver guardian of the night', metaphor: 'Double /oo/ sounds like hoot!' },
        { word: 'FISH', phonemes: ['F', 'I', 'SH'], emoji: '🐠', hint: 'Swims in the coral gardens', metaphor: 'Ends with the quiet /sh/!' },
        { word: 'TREE', phonemes: ['TR', 'EE'], emoji: '🌳', hint: 'Tall and leafy in the forest', metaphor: 'Double /ee/ sings its name!' }
      ],
      [ // magic e & vowel teams
        { word: 'CAKE', phonemes: ['C', 'A_E', 'K'], emoji: '🎂', hint: 'A sweet treat for celebrations', metaphor: 'Magic E makes the A say its name!' },
        { word: 'KITE', phonemes: ['K', 'I_E', 'T'], emoji: '🪁', hint: 'Soars high dancing on the wind', metaphor: 'Magic E makes the I say its name!' },
        { word: 'BOAT', phonemes: ['B', 'OA', 'T'], emoji: '🚤', hint: 'Floats across the silver lake', metaphor: 'OA together says /oh/!' },
        { word: 'RAIN', phonemes: ['R', 'AI', 'N'], emoji: '🌧️', hint: 'Falls softly from grey clouds', metaphor: 'AI together says /ay/!' },
        { word: 'NIGHT', phonemes: ['N', 'IGH', 'T'], emoji: '🌌', hint: 'When the stars come out to play', metaphor: 'IGH says /eye/ — the GH is silent!' }
      ],
      [ // two syllables
        { word: 'DRAGON', phonemes: ['DR', 'A', 'G', 'O', 'N'], emoji: '🐉', hint: 'A majestic winged guardian', metaphor: '2 syllables: DRA-GON!' },
        { word: 'ROCKET', phonemes: ['R', 'O', 'CK', 'E', 'T'], emoji: '🚀', hint: 'Blasts off into the deep cosmos', metaphor: '2 syllables: ROCK-ET!' },
        { word: 'CASTLE', phonemes: ['C', 'A', 'S', 'T', 'L', 'E'], emoji: '🏰', hint: 'A towering stone fortress of kings', metaphor: 'Silent T in castle!' },
        { word: 'RAINBOW', phonemes: ['R', 'AI', 'N', 'B', 'OW'], emoji: '🌈', hint: 'A bridge of colours after rain', metaphor: 'Two words joined: RAIN + BOW!' },
        { word: 'PENGUIN', phonemes: ['P', 'E', 'N', 'G', 'U', 'I', 'N'], emoji: '🐧', hint: 'A tuxedo bird that waddles on ice', metaphor: '2 syllables: PEN-GUIN!' }
      ]
    ];
    const labels = ['Foundational CVC', 'Elemental Blends & Digraphs', 'Magic E & Vowel Teams', 'Master Scribe Phonics'];
    const chosen = pick(banks[tier - 1]);
    return { ...chosen, levelLabel: `Adaptive ${labels[tier - 1]}` };
  }

  static _localWritingChallenge(tier) {
    const profile = contextMemory.profile;
    const nouns = THEME_NOUNS[profile.currentTheme] || THEME_NOUNS.dragons;
    const starters = [
      `Deep inside the ${nouns.place}, ${profile.name} discovered a glowing scroll...`,
      `One morning, ${nouns.friend} knocked three times and whispered a secret...`,
      `The map showed a door that only appears when you tell a story...`,
      `Under the silver moonlight, a tiny key began to sing...`
    ];
    return {
      runeChar: pick(['A', 'B', 'S', 'W', 'M', 'R', '8']),
      hint: 'Follow the glowing starlight guides, one stroke at a time!',
      storyStarter: pick(starters),
      storyQuestion: 'What happens next in your story?',
      suggestedWords: shuffle(['dragon wings', 'star map', 'singing crystal', 'golden crown', 'secret door', 'brave friend']).slice(0, 4),
      tier
    };
  }

  /**
   * Local Socratic hint: asks a guiding question about the child's actual
   * attempt instead of revealing the answer or repeating a generic line.
   */
  static generateLocalHint(challengeContext, mistakeAttempt) {
    const profile = contextMemory.profile;
    const name = profile.name;
    const context = String(challengeContext ?? '');
    const attempt = String(mistakeAttempt ?? '');
    const attemptNumbers = attempt.match(/-?\d+/g)?.map(Number) || [];
    const contextNumbers = context.match(/-?\d+/g)?.map(Number) || [];

    // Math attempt, e.g. "Placed 5" / "Attempted 6" / "Landed at 7"
    if (attemptNumbers.length) {
      const tried = attemptNumbers[attemptNumbers.length - 1];
      const lines = [
        `You tried ${tried}, ${name}. Is that more or fewer than we need? Count slowly and check which way to move.`,
        `Interesting — ${tried} is close to a clue. What happens if you count one by one from the very beginning?`,
        `Let's test ${tried} together: does it make both sides / the total exactly right, or is it a little over or under?`
      ];
      if (contextNumbers.length >= 2) {
        lines.push(`Look at the numbers in the question — ${contextNumbers.join(', ')}. Which two belong together first?`);
      }
      return pick(lines);
    }

    // Word attempt, e.g. a phonics spelling try
    if (/^[A-Za-z_]+$/.test(attempt.trim()) && attempt.trim().length >= 2) {
      const tried = attempt.trim().toUpperCase();
      return pick([
        `You built "${tried}", ${name}. Say it slowly — which sound comes first, and does your first rune match it?`,
        `Stretch "${tried}" out like a robot: each sound, one at a time. Which sound feels different from the target word?`,
        `Good trying with "${tried}"! Listen to the middle sound of the word — is that the rune you placed in the middle?`
      ]);
    }

    const metaphor = contextMemory.getThemedMetaphor(
      /fraction|slice|pie/i.test(context) ? 'fractions'
        : /balance|pan|weight/i.test(context) ? 'balance'
        : /hop|land|number/i.test(context) ? 'numberline'
        : 'addition'
    );
    return pick([
      `Imagine ${metaphor}, ${name}. What is the very first small step?`,
      `Take a slow breath, ${name}. Which part of this puzzle do you already understand? Start there.`,
      `What an interesting thought, ${name}! What happens if we break this into two smaller, friendly parts?`
    ]);
  }
}
