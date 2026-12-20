/**
 * THE PRIMER — CONTEXT MEMORY & PERSONALIZATION ENGINE
 * Customizes every learning prompt, metaphor, and companion greeting to the child's interests.
 *
 * Persistence: the learner profile is saved to localStorage on load and on
 * every update, so name/age/theme/avatar survive a reload. Loading is
 * defensive: corrupt JSON or partial/older saves are merged with defaults
 * and each field is validated (age clamped to the 4–11 audience, theme
 * checked against the known themes, etc.).
 */

const THEMES = ['dragons', 'space', 'ocean', 'forest'];

function safeStorage() {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch (e) {
    return null;
  }
}

const cleanString = (value, fallback, maxLength = 60) => {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim().slice(0, maxLength);
  return trimmed || fallback;
};

export class ContextMemory {
  constructor() {
    this.storageKey = 'the_primer_learner_context_v1';
    const { profile, isReturning } = this.loadProfile();
    this.profile = profile;
    if (isReturning) this.profile.totalSessions += 1;
    this.profile.lastSeenAt = Date.now();
    // Persist right away so a first visit (or a repaired save) is not lost
    // if the child closes the tab before changing any setting.
    this.saveProfile();
  }

  getDefaultProfile() {
    return {
      name: 'Nell',
      age: 6,
      avatar: '🦉',
      companionName: 'Aether',
      currentTheme: 'dragons',
      interests: ['Space Rockets', 'Magic Dragons', 'Ocean Whales', 'Forest Secrets'],
      favoriteColor: '#4deeea',
      learningStyle: 'visual_story',
      totalSessions: 1,
      lastSeenAt: null
    };
  }

  /** Merge an untrusted parsed save over the defaults, field by field. */
  sanitizeProfile(raw) {
    const defaults = this.getDefaultProfile();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return defaults;

    const age = Number(raw.age);
    const interests = Array.isArray(raw.interests)
      ? raw.interests.filter(i => typeof i === 'string' && i.trim()).map(i => i.trim().slice(0, 40)).slice(0, 8)
      : [];

    return {
      name: cleanString(raw.name, defaults.name, 30),
      age: Number.isFinite(age) ? Math.min(11, Math.max(4, Math.round(age))) : defaults.age,
      avatar: cleanString(raw.avatar, defaults.avatar, 8),
      companionName: cleanString(raw.companionName, defaults.companionName, 30),
      currentTheme: THEMES.includes(raw.currentTheme) ? raw.currentTheme : defaults.currentTheme,
      interests: interests.length ? interests : defaults.interests,
      favoriteColor: /^#[0-9a-fA-F]{3,8}$/.test(raw.favoriteColor || '')
        ? raw.favoriteColor : defaults.favoriteColor,
      learningStyle: cleanString(raw.learningStyle, defaults.learningStyle, 40),
      totalSessions: Math.max(1, Math.floor(Number(raw.totalSessions)) || 1),
      lastSeenAt: Number.isFinite(Number(raw.lastSeenAt)) ? Number(raw.lastSeenAt) : null
    };
  }

  loadProfile() {
    try {
      const saved = safeStorage()?.getItem(this.storageKey);
      if (saved) return { profile: this.sanitizeProfile(JSON.parse(saved)), isReturning: true };
    } catch (e) {
      console.warn('Could not load learner profile, starting from defaults:', e);
    }
    return { profile: this.getDefaultProfile(), isReturning: false };
  }

  saveProfile() {
    try {
      safeStorage()?.setItem(this.storageKey, JSON.stringify(this.profile));
    } catch (e) {
      console.warn('Could not save learner profile:', e);
    }
  }

  updateProfile(updates) {
    if (updates && typeof updates === 'object') {
      // Re-sanitize the merged profile so a bad value from a form (empty
      // name, age 99, unknown theme) can never be persisted.
      this.profile = this.sanitizeProfile({ ...this.profile, ...updates });
      this.saveProfile();
    }
    return this.profile;
  }

  resetProfile() {
    this.profile = { ...this.getDefaultProfile(), lastSeenAt: Date.now() };
    this.saveProfile();
    return this.profile;
  }

  getThemedMetaphor(concept) {
    const theme = this.profile.currentTheme;
    const key = String(concept || '').toLowerCase().replace(/[^a-z]/g, '');
    const metaphors = {
      dragons: {
        addition: 'feeding extra golden stars to Pip the hungry dragon',
        subtraction: 'dragons taking flight to explore the cloud peaks',
        multiplication: 'rows of dragon eggs warming in the nest, the same number in every row',
        division: 'sharing treasure gems fairly between baby dragons',
        fractions: 'slicing a moonberry pie so every dragon gets an equal piece',
        balance: 'balancing two treasure chests on dragon wings',
        numberline: 'a dragon hopping from peak to peak along the mountain ridge',
        patterns: 'the repeating colours on a dragon\'s shimmering scales',
        phonics: 'breathing dragon fire on sound runes to forge words'
      },
      space: {
        addition: 'fueling rover rocket thrusters with plasma batteries',
        subtraction: 'launching satellites into orbit',
        multiplication: 'rows of solar panels on the space station, the same number in every row',
        division: 'sharing moon rocks fairly between astronaut friends',
        fractions: 'slicing a cosmic pizza so every astronaut gets an equal piece',
        balance: 'calibrating lunar gravity stabilizers',
        numberline: 'a rover hopping from crater to crater across the moon',
        patterns: 'the blinking lights repeating on the rocket control panel',
        phonics: 'aligning radio beacon frequencies to decode alien messages'
      },
      ocean: {
        addition: 'pearl oysters gathering in the coral reef',
        subtraction: 'dolphins leaping over the ocean crest',
        multiplication: 'rows of shells on the sandy shore, the same number in every row',
        division: 'sharing shiny pearls fairly between friendly crabs',
        fractions: 'slicing a seaweed cake so every dolphin gets an equal piece',
        balance: 'balancing the submarine ballast tanks',
        numberline: 'a frog hopping from lily pad to lily pad across the pond',
        patterns: 'the repeating stripes on a tropical fish',
        phonics: 'translating whale song melodies into words'
      },
      forest: {
        addition: 'squirrels storing acorns in the hollow tree',
        subtraction: 'butterflies fluttering across the meadow',
        multiplication: 'rows of pinecones under the great oak, the same number in every row',
        division: 'sharing berries fairly between forest friends',
        fractions: 'slicing a berry pie so every squirrel gets an equal piece',
        balance: 'balancing pinecones on the forest scale',
        numberline: 'a bunny hopping from stone to stone across the stream',
        patterns: 'the repeating spots on a ladybird\'s wings',
        phonics: 'listening to the whispering wind through the ancient pines'
      }
    };

    const aliases = {
      add: 'addition', plus: 'addition', tenframe: 'addition', numbersense: 'addition',
      subtract: 'subtraction', minus: 'subtraction', takeaway: 'subtraction',
      multiply: 'multiplication', times: 'multiplication', groups: 'multiplication',
      divide: 'division', sharing: 'division',
      fraction: 'fractions', halves: 'fractions', quarters: 'fractions',
      scale: 'balance', algebraicbalance: 'balance', equals: 'balance',
      counting: 'numberline', hopping: 'numberline',
      pattern: 'patterns', sequence: 'patterns',
      reading: 'phonics', spelling: 'phonics', sounds: 'phonics'
    };
    const resolved = aliases[key] || key;
    return metaphors[theme]?.[resolved]
      || `exploring the magical realm of ${concept || 'wonder'} together`;
  }

  getGreeting() {
    const hour = new Date().getHours();
    let timeGreeting = 'Good morning';
    if (hour >= 12 && hour < 17) timeGreeting = 'Good afternoon';
    if (hour >= 17) timeGreeting = 'Good evening';

    const { name, companionName, totalSessions } = this.profile;
    if (totalSessions > 1) {
      return `${timeGreeting}, brave ${name}! ${companionName} kept your place in the Primer — shall we continue our adventure?`;
    }
    return `${timeGreeting}, brave ${name}! What wonders shall we discover in the Primer today?`;
  }
}

export const contextMemory = new ContextMemory();
