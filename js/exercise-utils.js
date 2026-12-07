'use strict';

const exerciseUtils = (() => {
  const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
  const choice = items => items[rand(0, items.length - 1)];
  const range = (start, end) => Array.from({ length: end - start + 1 }, (_, index) => start + index);

  function shuffle(items) {
    const result = [...items];
    for (let index = result.length - 1; index > 0; index--) {
      const other = rand(0, index);
      [result[index], result[other]] = [result[other], result[index]];
    }
    return result;
  }

  return { rand, choice, range, shuffle };
})();
