'use strict';

const probability = (() => {
  const { rand, choice, range, shuffle } = exerciseUtils;
  const set = values => values.length ? `{ ${values.join(', ')} }` : '∅';

  function dice(level) {
    if (level === 'hard') {
      const outcomes = range(1, 6).flatMap(n => [`${n}K`, `${n}Z`]);
      const limit = rand(2, 5);
      const side = choice(['K', 'Z']);
      return {
        context: 'Du wirfst einen fairen Würfel und eine faire Münze unabhängig voneinander. 1K bedeutet „1 und Kopf“, 1Z bedeutet „1 und Zahl“.',
        outcomes,
        outside: ['0K', '7Z'],
        event: `Augenzahl mindestens ${limit} und ${side === 'K' ? 'Kopf' : 'Zahl'}`,
        favourable: outcomes.filter(value => Number(value[0]) >= limit && value[1] === side),
      };
    }

    const outcomes = range(1, 6).map(String);
    if (level === 'easy') {
      const parity = rand(0, 1);
      return {
        context: 'Du wirfst einen fairen Würfel mit den Augenzahlen 1 bis 6.',
        outcomes,
        outside: ['0', '7'],
        event: parity ? 'ungerade Augenzahl' : 'gerade Augenzahl',
        favourable: outcomes.filter(value => Number(value) % 2 === parity),
      };
    }

    const limit = rand(2, 5);
    return {
      context: 'Du wirfst einen fairen Würfel mit den Augenzahlen 1 bis 6.',
      outcomes,
      outside: ['0', '7'],
      event: `Augenzahl größer als ${limit}`,
      favourable: outcomes.filter(value => Number(value) > limit),
    };
  }

  function coins(level) {
    if (level === 'easy') {
      const side = choice(['Kopf', 'Zahl']);
      return {
        context: 'Du wirfst einmal eine faire Münze.',
        outcomes: ['Kopf', 'Zahl'],
        outside: ['Beide Seiten', 'Keine Seite'],
        event: side,
        favourable: [side],
      };
    }

    const throws = level === 'hard' ? 3 : 2;
    const outcomes = Array.from({ length: throws }).reduce(
      sequences => sequences.flatMap(sequence => [sequence + 'K', sequence + 'Z']),
      [''],
    );
    const count = rand(1, throws);
    const atLeast = level === 'hard' && rand(0, 1) === 1;
    return {
      context: `Du wirfst eine faire Münze ${throws}-mal unabhängig. K steht für Kopf, Z für Zahl. Die Buchstaben stehen in der Reihenfolge der Würfe.`,
      outcomes,
      outside: ['K'.repeat(throws + 1), 'Z'.repeat(throws - 1)],
      event: `${atLeast ? 'mindestens' : 'genau'} ${count}-mal Kopf`,
      favourable: outcomes.filter(sequence => {
        const heads = [...sequence].filter(side => side === 'K').length;
        return atLeast ? heads >= count : heads === count;
      }),
    };
  }

  function urn(level) {
    const size = choice({ easy: [4, 5, 6], medium: [6, 8, 10], hard: [8, 10, 12] }[level]);
    const outcomes = range(1, size).map(String);
    const red = shuffle(outcomes).slice(0, rand(2, size - 2)).sort((a, b) => Number(a) - Number(b));
    const blue = outcomes.filter(value => !red.includes(value));
    const colour = choice(['rot', 'blau']);
    const matchingColour = colour === 'rot' ? red : blue;
    const even = level === 'hard';
    return {
      context: `Du ziehst blind eine von ${size} gleich großen, nummerierten Kugeln. Rot: ${red.join(', ')}. Blau: ${blue.join(', ')}. Als Ergebnis zählt die Nummer.`,
      outcomes,
      outside: ['0', String(size + 1)],
      event: `${colour}e Kugel${even ? ' mit gerader Nummer' : ''}`,
      favourable: matchingColour.filter(value => !even || Number(value) % 2 === 0),
    };
  }

  const experiment = level => choice([dice, coins, urn])(level);

  function makeSetsQuestion(level) {
    const { context, outcomes, outside, event, favourable } = experiment(level);
    const target = choice(['sample', 'event', 'complement']);
    const eventDefinition = `E: „${event}“.`;
    const common = { kind: 'set', context };

    if (target === 'sample') {
      return {
        ...common,
        prompt: 'Wähle alle Ergebnisse der Ergebnismenge Ω.',
        options: shuffle([...outcomes, ...outside]),
        answer: outcomes,
        hint: 'Ω enthält jedes Ergebnis, das bei diesem Experiment tatsächlich auftreten kann.',
        solution: `Ω = ${set(outcomes)}. Nur diese Ergebnisse sind beim beschriebenen Experiment möglich.`,
      };
    }

    const complement = target === 'complement';
    const answer = complement ? outcomes.filter(value => !favourable.includes(value)) : favourable;
    return {
      ...common,
      prompt: complement ? 'Wähle die Ergebnisse des Gegenereignisses Ē.' : 'Wähle die Ergebnisse des Ereignisses E.',
      context: `${context} ${eventDefinition}`,
      options: outcomes,
      answer,
      hint: complement
        ? 'Zu Ē gehören alle Ergebnisse aus Ω, bei denen E nicht eintritt.'
        : 'Prüfe für jedes Ergebnis, ob es die Bedingung für E erfüllt.',
      solution: complement
        ? `Ω = ${set(outcomes)}, E = ${set(favourable)}. Streiche E aus Ω. Übrig bleibt Ē = ${set(answer)}.`
        : `E = ${set(answer)}. Genau diese Ergebnisse erfüllen „${event}“.`,
    };
  }

  function recogniseLaplace(level) {
    const equal = rand(0, 1) === 1;
    const type = choice(['dice', 'coins', 'urn']);
    let context, explanation;

    if (type === 'dice') {
      if (equal) {
        context = level === 'easy'
          ? 'Du wirfst einen fairen Würfel. Ergebnis ist die Augenzahl.'
          : 'Du wirfst einen fairen Würfel. Ergebnis ist „gerade“ oder „ungerade“.';
        explanation = level === 'easy'
          ? 'Jede der sechs Augenzahlen hat die Wahrscheinlichkeit 1/6.'
          : 'Je drei der sechs Augenzahlen sind gerade bzw. ungerade. Beide Ergebnisse haben die Wahrscheinlichkeit 3/6.';
      } else {
        const threshold = choice([2, 4, 5]);
        context = `Du wirfst einen fairen Würfel. Ergebnis ist „höchstens ${threshold}“ oder „größer als ${threshold}“.`;
        explanation = `Die beiden Ergebnisse haben die Wahrscheinlichkeiten ${threshold}/6 und ${6 - threshold}/6.`;
      }
    } else if (type === 'coins') {
      if (equal) {
        context = level === 'easy'
          ? 'Du wirfst eine faire Münze. Ergebnis ist Kopf oder Zahl.'
          : 'Du wirfst eine faire Münze zweimal unabhängig. Ergebnis ist die geordnete Folge KK, KZ, ZK oder ZZ (K = Kopf, Z = Zahl).';
        explanation = level === 'easy'
          ? 'Kopf und Zahl haben jeweils die Wahrscheinlichkeit 1/2.'
          : 'Alle vier Folgen aus den beiden Würfen haben die Wahrscheinlichkeit 1/4.';
      } else if (level === 'easy') {
        context = 'Bei einer gezinkten Münze beträgt die Wahrscheinlichkeit für Kopf 75 %, für Zahl 25 %. Ergebnis ist die gezeigte Seite.';
        explanation = 'Kopf und Zahl sind unterschiedlich wahrscheinlich (75 % und 25 %).';
      } else {
        context = 'Du wirfst eine faire Münze zweimal unabhängig. Ergebnis ist die Anzahl der Kopfwürfe: 0, 1 oder 2.';
        explanation = 'Einmal Kopf kann in zwei Wurffolgen auftreten (KZ oder ZK). Nullmal Kopf (ZZ) und zweimal Kopf (KK) treten in je einer Folge auf.';
      }
    } else {
      const red = rand(2, 5);
      const blue = equal ? red : red + rand(1, 4);
      context = `Du ziehst blind aus einer Urne mit ${red} roten und ${blue} blauen, gleich großen Kugeln. Ergebnis ist die Farbe.`;
      explanation = `Rot hat die Wahrscheinlichkeit ${red}/${red + blue}, Blau die Wahrscheinlichkeit ${blue}/${red + blue}.`;
    }

    return {
      kind: 'choice',
      prompt: 'Ist das ein Laplace-Experiment?',
      context,
      options: ['Ja', 'Nein'],
      answer: equal ? 'Ja' : 'Nein',
      hint: 'Vergleiche die Wahrscheinlichkeiten der Ergebnisse, die im Text genannt werden.',
      solution: `${equal ? 'Ja' : 'Nein'}. ${explanation}`,
    };
  }

  function fractionForms(numerator, denominator) {
    let divisor = denominator;
    while (numerator % divisor || denominator % divisor) divisor--;
    const reduced = numerator / divisor;
    let rest = denominator / divisor;
    const forms = [`${numerator}/${denominator}`, `${reduced}/${rest}`];
    while (rest % 2 === 0) rest /= 2;
    while (rest % 5 === 0) rest /= 5;
    if (rest === 1) {
      const format = value => String(value).replace('.', ',');
      forms.push(format(numerator / denominator), `${format(numerator * 100 / denominator)} %`);
    }
    return [...new Set(forms)].join(' = ');
  }

  function makeLaplaceQuestion(level) {
    const task = choice(['recognise', 'favourable', 'possible', 'probability']);
    if (task === 'recognise') return recogniseLaplace(level);

    const { context, outcomes, event, favourable } = experiment(level);
    const possible = outcomes.length;
    const count = favourable.length;
    const withEvent = `${context} E: „${event}“.`;

    if (task === 'possible') {
      return {
        kind: 'number',
        prompt: 'Wie viele mögliche Ergebnisse gibt es?',
        context,
        answer: possible,
        hint: 'Zähle alle Ergebnisse, die zur Ergebnismenge Ω gehören.',
        solution: `Ω = ${set(outcomes)}. Die Ergebnismenge enthält ${possible} Ergebnisse.`,
      };
    }

    if (task === 'favourable') {
      return {
        kind: 'number',
        prompt: 'Wie viele Ergebnisse sind für E günstig?',
        context: withEvent,
        answer: count,
        hint: 'Zähle nur die Ergebnisse, bei denen E eintritt.',
        solution: `E = ${set(favourable)}. Für E sind ${count} von ${possible} Ergebnissen günstig.`,
      };
    }

    return {
      kind: 'probability',
      prompt: 'Berechne die Wahrscheinlichkeit P(E).',
      context: withEvent,
      answer: [count, possible],
      hint: 'Teile die Anzahl der für E günstigen Ergebnisse durch die Anzahl aller möglichen Ergebnisse.',
      solution: `E = ${set(favourable)}. Alle ${possible} Ergebnisse sind gleich wahrscheinlich. P(E) = ${fractionForms(count, possible)}.`,
    };
  }

  function parseProbability(input) {
    if (input.length > 64) return null;
    const value = input.trim();
    const fraction = /^(\d+)\s*\/\s*(\d+)$/.exec(value);
    if (fraction) {
      const denominator = BigInt(fraction[2]);
      return denominator > 0n ? [BigInt(fraction[1]), denominator] : null;
    }

    const decimal = /^(\d+)(?:[,.](\d+))?\s*(%)?$/.exec(value);
    if (!decimal) return null;
    const [, whole, digits = '', percent] = decimal;
    const denominator = 10n ** BigInt(digits.length) * (percent ? 100n : 1n);
    return [BigInt(whole + digits), denominator];
  }

  function matchesProbability(input, [favourable, possible]) {
    const parsed = parseProbability(input);
    if (!parsed) return null;
    const [numerator, denominator] = parsed;
    return numerator * BigInt(possible) === denominator * BigInt(favourable);
  }

  return { makeSetsQuestion, makeLaplaceQuestion, matchesProbability, fractionForms };
})();
