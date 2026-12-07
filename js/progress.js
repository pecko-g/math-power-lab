'use strict';

const learningProgress = (() => {
  const legacyKey = 'math-power-lab-v1';
  const key = 'math-power-lab-v2';
  const counters = ['total', 'correct', 'streak', 'best'];

  function read(storageKey) {
    try {
      const value = JSON.parse(localStorage.getItem(storageKey));
      return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
    } catch {
      return null;
    }
  }

  function statsFrom(saved) {
    const stats = {};
    for (const counter of counters) {
      const value = saved?.[counter];
      stats[counter] = Number.isSafeInteger(value) && value >= 0 ? value : 0;
    }
    stats.history = Array.isArray(saved?.history) ? saved.history.filter(value => typeof value === 'boolean').slice(-8) : [];
    return stats;
  }

  function load({ groups, levels, legacyGroup, legacyAggregate }) {
    const saved = read(key);
    const legacy = saved ? null : read(legacyKey);
    const stats = {};
    const modes = {};

    for (const [group, entries] of Object.entries(groups)) {
      const selected = saved?.modes?.[group] ?? (group === legacyGroup ? legacy?.mode : undefined);
      modes[group] = entries.includes(selected) ? selected : entries[0];
      for (const topic of entries) {
        stats[topic] = statsFrom(saved?.stats?.[topic] ?? (topic === legacyAggregate ? legacy : null));
      }
    }

    return {
      group: Object.hasOwn(groups, saved?.group) ? saved.group : legacyGroup,
      level: levels.includes(saved?.level ?? legacy?.level) ? saved?.level ?? legacy.level : levels[0],
      modes,
      stats,
    };
  }

  function save(state) {
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch {
      // Practice remains available if the browser blocks storage.
    }
  }

  function record(stats, correct) {
    stats.total++;
    stats.correct += Number(correct);
    stats.streak = correct ? stats.streak + 1 : 0;
    stats.best = Math.max(stats.best, stats.streak);
    stats.history = [...stats.history, correct].slice(-8);
  }

  function reset(state, topics) {
    for (const topic of topics) state.stats[topic] = statsFrom();
  }

  return { load, save, record, reset };
})();
