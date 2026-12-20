/**
 * THE PRIMER — COGNITIVE MASTERY GRAPH & ZPD ENGINE
 * Tracks student understanding across multiple granular dimensions.
 *
 * Persistence: stars / XP / level / per-skill mastery / history are saved to
 * localStorage on every attempt (and once on load, so a first visit or a
 * repaired save survives a reload). Loading is defensive: corrupt JSON,
 * missing fields, wrong types and out-of-range numbers are merged with /
 * clamped to safe defaults instead of crashing the app.
 */

const clamp = (value, min, max, fallback) => {
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};

const toCount = (value, fallback = 0) => Math.max(0, Math.floor(clamp(value, 0, 1e9, fallback)));

function safeStorage() {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch (e) {
    return null; // e.g. storage blocked by the browser
  }
}

export class MasteryGraph {
  constructor() {
    this.storageKey = 'the_primer_mastery_v1';
    this.state = this.loadState();
    // Persist the sanitized state immediately: first-visit defaults and any
    // repairs to an older/partial save now survive a reload.
    this.saveState();
  }

  getDefaultState() {
    return {
      xp: 120,
      level: 2, // derived from xp below: floor(120 / 100) + 1
      stars: 5,
      skills: {
        phonics: { score: 75, attempts: 6, successes: 5, label: 'Phonemic Blending' },
        readingFluency: { score: 70, attempts: 4, successes: 3, label: 'Story Fluency' },
        handwriting: { score: 65, attempts: 5, successes: 4, label: 'Rune Penmanship' },
        creativeWriting: { score: 80, attempts: 3, successes: 3, label: 'Creative Storytelling' },
        numberSense: { score: 85, attempts: 8, successes: 7, label: 'Ten-Frames & Counting' },
        algebraicBalance: { score: 60, attempts: 4, successes: 3, label: 'Balance Scale Logic' },
        fractions: { score: 55, attempts: 3, successes: 2, label: 'Visual Fractions' },
        resilience: { score: 90, attempts: 10, successes: 9, label: 'Emotional Resilience & Focus' }
      },
      history: [
        { timestamp: Date.now() - 3600000 * 2, realm: 'reading', item: 'SUN (CVC word)', result: 'success' },
        { timestamp: Date.now() - 3600000 * 1, realm: 'math', item: '10-Frame (6 + 4)', result: 'success' }
      ]
    };
  }

  /** Merge an untrusted parsed save over the defaults, field by field. */
  sanitizeState(raw) {
    const defaults = this.getDefaultState();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return defaults;

    const skills = {};
    const rawSkills = (raw.skills && typeof raw.skills === 'object' && !Array.isArray(raw.skills))
      ? raw.skills : {};
    // Every default skill always exists (parent portal reads e.g.
    // skills.resilience.score directly); extra saved skills are kept too.
    for (const key of new Set([...Object.keys(defaults.skills), ...Object.keys(rawSkills)])) {
      const base = defaults.skills[key] || { score: 50, attempts: 0, successes: 0, label: key };
      const saved = (rawSkills[key] && typeof rawSkills[key] === 'object') ? rawSkills[key] : {};
      const attempts = toCount(saved.attempts, base.attempts);
      skills[key] = {
        score: Math.round(clamp(saved.score, 0, 100, base.score)),
        attempts,
        successes: Math.min(attempts, toCount(saved.successes, base.successes)),
        label: (typeof saved.label === 'string' && saved.label.trim()) ? saved.label : base.label
      };
    }

    const history = Array.isArray(raw.history)
      ? raw.history
          .filter(h => h && typeof h === 'object')
          .map(h => ({
            timestamp: Number.isFinite(Number(h.timestamp)) ? Number(h.timestamp) : Date.now(),
            realm: typeof h.realm === 'string' ? h.realm : '',
            item: typeof h.item === 'string' ? h.item : '',
            result: h.result === 'success' ? 'success' : 'scaffold'
          }))
          .slice(0, 50)
      : defaults.history;

    const xp = toCount(raw.xp, defaults.xp);
    return {
      xp,
      // Level is always derived from XP, never trusted from storage, so the
      // header can never disagree with the XP total.
      level: Math.floor(xp / 100) + 1,
      stars: toCount(raw.stars, defaults.stars),
      skills,
      history
    };
  }

  loadState() {
    try {
      const saved = safeStorage()?.getItem(this.storageKey);
      if (saved) return this.sanitizeState(JSON.parse(saved));
    } catch (e) {
      console.warn('Could not read saved mastery, starting from defaults:', e);
    }
    return this.getDefaultState();
  }

  saveState() {
    try {
      safeStorage()?.setItem(this.storageKey, JSON.stringify(this.state));
    } catch (e) {
      console.warn('Could not save mastery to localStorage:', e);
    }
  }

  recordAttempt(skillKey, isSuccess, realm, itemDescription = '') {
    const key = (typeof skillKey === 'string' && skillKey.trim()) ? skillKey.trim() : 'resilience';
    if (!this.state.skills[key]) {
      this.state.skills[key] = { score: 50, attempts: 0, successes: 0, label: key };
    }

    const skill = this.state.skills[key];
    skill.attempts += 1;
    if (isSuccess) {
      skill.successes += 1;
      skill.score = Math.min(100, Math.round(skill.score + (100 - skill.score) * 0.15));
      this.state.xp += 25;
      this.state.stars += 1;
    } else {
      skill.score = Math.max(20, Math.round(skill.score - 8));
      this.state.xp += 5; // Growth mindset XP for trying!
    }

    // Check level progression
    this.state.level = Math.floor(this.state.xp / 100) + 1;

    // Log history
    this.state.history.unshift({
      timestamp: Date.now(),
      realm: typeof realm === 'string' ? realm : '',
      item: String(itemDescription ?? '').slice(0, 200),
      result: isSuccess ? 'success' : 'scaffold'
    });
    if (this.state.history.length > 50) this.state.history.length = 50;

    this.saveState();
    return skill;
  }

  getSkill(skillKey) {
    return this.state.skills[skillKey] || null;
  }

  getOverallMastery() {
    const skills = Object.values(this.state.skills || {});
    if (!skills.length) return 0;
    const sum = skills.reduce((acc, curr) => acc + clamp(curr?.score, 0, 100, 0), 0);
    return Math.round(sum / skills.length);
  }

  getRadarData() {
    return Object.entries(this.state.skills || {}).map(([key, data]) => ({
      key,
      label: data?.label || key,
      score: Math.round(clamp(data?.score, 0, 100, 0))
    }));
  }

  /** Clear saved progress back to the starter defaults (parent-initiated). */
  resetProgress() {
    this.state = this.getDefaultState();
    this.saveState();
    return this.state;
  }
}

export const mastery = new MasteryGraph();
