'use strict';

const arithmetic = (() => {
  const { rand, choice } = exerciseUtils;
  const superscript = number => String(number).replace(/-/g, '⁻').replace(/\d/g, digit => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(digit)]);
  const root = n => `<span class="root"><span class="radical">√</span><span class="radicand">${n}</span></span>`;

  function powers(level) {
    let a, b, e, result, display, hint, work;

    if (level === 'easy') {
      a = rand(2, 12);
      e = choice([2, 2, 2, 3]);
      if (e === 3) a = rand(2, 6);
      result = a ** e;
      display = `${a}<sup>${e}</sup>`;
      hint = `Multipliziere ${a} insgesamt ${e}-mal mit sich selbst.`;
      work = `${Array(e).fill(a).join(' · ')} = ${result}`;
    } else if (level === 'medium') {
      const kind = rand(0, 2);
      if (kind === 0) {
        a = rand(2, 9);
        e = rand(2, 4);
        result = a ** e;
        display = `${a}<sup>${e}</sup>`;
        hint = `Schreibe ${a} ${e}-mal als Faktor auf.`;
        work = `${Array(e).fill(a).join(' · ')} = ${result}`;
      } else if (kind === 1) {
        a = rand(2, 7);
        e = choice([2, 3, 4]);
        result = (-a) ** e;
        display = `(−${a})<sup>${e}</sup>`;
        hint = 'Bei einer negativen Basis gilt: gerade Hochzahl → positiv, ungerade → negativ.';
        work = `(−${a})${superscript(e)} = ${result}`;
      } else {
        e = rand(2, 6);
        result = 10 ** e;
        display = `10<sup>${e}</sup>`;
        hint = `Eine Zehnerpotenz mit Hochzahl ${e} ist eine 1 mit ${e} Nullen.`;
        work = `10${superscript(e)} = ${result}`;
      }
    } else {
      const kind = rand(0, 3);
      a = rand(2, 6);
      b = rand(2, 5);
      if (kind === 0) {
        e = rand(2, 4);
        const f = rand(2, 3);
        result = a ** (e + f);
        display = `${a}<sup>${e}</sup> · ${a}<sup>${f}</sup>`;
        hint = 'Bei gleicher Basis werden die Hochzahlen beim Multiplizieren addiert.';
        work = `${a}${superscript(e + f)} = ${result}`;
      } else if (kind === 1) {
        e = rand(3, 5);
        const f = rand(1, e - 1);
        result = a ** (e - f);
        display = `${a}<sup>${e}</sup> : ${a}<sup>${f}</sup>`;
        hint = 'Bei gleicher Basis werden die Hochzahlen beim Dividieren subtrahiert.';
        work = `${a}${superscript(e - f)} = ${result}`;
      } else if (kind === 2) {
        e = rand(2, 3);
        result = (a * b) ** e;
        display = `(${a} · ${b})<sup>${e}</sup>`;
        hint = 'Berechne erst die Klammer, dann die Potenz.';
        work = `${a * b}${superscript(e)} = ${result}`;
      } else {
        e = choice([2, 3]);
        result = (-a) ** e;
        display = `(−${a})<sup>${e}</sup>`;
        hint = 'Beachte das Vorzeichen und die Klammern.';
        work = `(−${a})${superscript(e)} = ${result}`;
      }
    }
    return { result, display, hint, work };
  }

  function roots(level) {
    let a, b, result, display, hint, work;

    if (level === 'easy') {
      a = rand(2, 15);
      result = a;
      display = root(a * a);
      hint = `Welche positive Zahl mit sich selbst multipliziert ergibt ${a * a}?`;
      work = `${a} · ${a} = ${a * a}, also √${a * a} = ${a}`;
    } else if (level === 'medium') {
      if (rand(0, 1) === 0) {
        a = rand(12, 30);
        result = a;
        display = root(a * a);
        hint = 'Überlege, welche ganze Zahl quadriert unter dem Wurzelzeichen steht.';
        work = `${a}² = ${a * a}, also √${a * a} = ${a}`;
      } else {
        a = rand(3, 12);
        b = rand(2, 8);
        result = a + b;
        display = `${root(a * a)} + ${root(b * b)}`;
        hint = 'Berechne jede Quadratwurzel einzeln und addiere anschließend.';
        work = `${a} + ${b} = ${result}`;
      }
    } else {
      const kind = rand(0, 3);
      if (kind === 0) {
        a = rand(20, 65);
        result = a;
        display = root(a * a);
        hint = 'Suche eine ganze Zahl, deren Quadrat die Zahl unter der Wurzel ergibt.';
        work = `${a}² = ${a * a}, also √${a * a} = ${a}`;
      } else if (kind === 1) {
        a = rand(6, 20);
        b = rand(2, 5);
        result = a * b;
        display = root((a * a) * (b * b));
        hint = 'Nutze √(a · b) = √a · √b für nichtnegative Zahlen.';
        work = `√(${a * a} · ${b * b}) = ${a} · ${b} = ${result}`;
      } else if (kind === 2) {
        a = rand(8, 24);
        b = rand(2, 7);
        result = a - b;
        display = `${root(a * a)} − ${root(b * b)}`;
        hint = 'Ziehe erst beide Wurzeln, danach subtrahiere.';
        work = `${a} − ${b} = ${result}`;
      } else {
        a = rand(3, 12);
        b = rand(2, 5);
        result = a * b;
        display = `${b} · ${root(a * a)}`;
        hint = 'Ziehe zuerst die Wurzel und multipliziere dann.';
        work = `${b} · ${a} = ${result}`;
      }
    }
    return { result, display, hint, work };
  }

  function makeQuestion(topic, level) {
    return { topic, ...(topic === 'powers' ? powers(level) : roots(level)) };
  }

  return { makeQuestion };
})();
