'use strict';

const geometry = (() => {
  const { rand, choice } = exerciseUtils;
  const areaFormat = 'Gib die Fläche in cm² an. Rechne mit der π-Taste und runde erst am Ende auf zwei Nachkommastellen.';
  const angleFormat = 'Gib den Winkel in Grad an.';
  const decimal = value => String(value).replace('.', ',');
  const angle = letter => ({ A: '∠BAC', B: '∠ABC', C: '∠ACB' })[letter];

  function area(context, sketch, { whole = 0, piFactor, work, hint }) {
    const rounded = (whole + piFactor * Math.PI).toFixed(2);
    return {
      kind: 'measurement',
      unit: 'cm²',
      prompt: 'Wie groß ist die markierte Fläche?',
      context,
      sketch: { ...sketch, label: context },
      answerFormat: areaFormat,
      answer: Number(rounded),
      hint,
      solution: `${work} Das ergibt gerundet ${decimal(rounded)} cm².`,
    };
  }

  function attachedSemicircle() {
    const r = rand(2, 5);
    const h = 2 * r;
    const w = rand(h + 1, h + 6);
    return area(
      `Ein Rechteck ist ${w} cm lang und ${h} cm breit. An einer der ${h} cm langen Seiten sitzt außen ein Halbkreis. Die Seite ist sein Durchmesser.`,
      { shape: 'semicircle', w, h, r },
      {
        whole: w * h, piFactor: r * r / 2,
        work: `Der Radius ist ${h} : 2 = ${r} cm. Rechteck und Halbkreis zusammen ergeben (${w} · ${h} + π · ${r}² : 2) cm².`,
        hint: 'Berechne zuerst den Radius. Addiere dann die Rechtecksfläche und die Hälfte der Kreisfläche.',
      },
    );
  }

  function quarterCutout() {
    const s = rand(5, 10);
    const r = rand(2, s - 2);
    return area(
      `Aus einem Quadrat mit Seitenlänge ${s} cm wird an einer Ecke ein Viertelkreis mit Radius ${r} cm ausgeschnitten. Gesucht ist die Restfläche.`,
      { shape: 'quarter-cutout', w: s, h: s, r },
      {
        whole: s * s, piFactor: -r * r / 4,
        work: `Ziehe ein Viertel der Kreisfläche vom Quadrat ab. A = (${s}² − π · ${r}² : 4) cm².`,
        hint: 'Die ausgeschnittene Fläche ist ein Viertel von π · r².',
      },
    );
  }

  function circularCutout() {
    const r = rand(2, 5);
    const h = rand(2 * r + 2, 2 * r + 5);
    const w = rand(h + 2, h + 7);
    return area(
      `Aus einem ${w} cm langen und ${h} cm breiten Rechteck wird mittig ein Kreis mit Radius ${r} cm ausgeschnitten. Gesucht ist die Restfläche.`,
      { shape: 'circular-cutout', w, h, r },
      {
        whole: w * h, piFactor: -r * r,
        work: `Ziehe die Kreisfläche von der Rechtecksfläche ab. A = (${w} · ${h} − π · ${r}²) cm².`,
        hint: 'Berechne die gesamte Rechtecksfläche und ziehe π · r² ab.',
      },
    );
  }

  function ring(fromDiameter) {
    const inner = rand(2, 6);
    const width = rand(2, 4);
    const outer = inner + width;
    const context = fromDiameter
      ? `Ein Kreisring hat außen einen Durchmesser von ${2 * outer} cm. Der Ring ist überall ${width} cm breit.`
      : `Ein Kreisring hat den Außenradius ${outer} cm und den Innenradius ${inner} cm.`;
    const work = fromDiameter
      ? `Der Außenradius ist ${2 * outer} : 2 = ${outer} cm. Der Innenradius ist ${outer} − ${width} = ${inner} cm. `
      : '';
    return area(context, { shape: 'ring', outer, inner, fromDiameter }, {
      piFactor: outer * outer - inner * inner,
      work: `${work}Ziehe die Fläche des inneren Kreises von der des äußeren Kreises ab. A = π · (${outer}² − ${inner}²) cm².`,
      hint: fromDiameter
        ? 'Halbiere den Außendurchmesser. Ziehe die Ringbreite vom Außenradius ab, um den Innenradius zu erhalten.'
        : 'Berechne beide Kreisflächen. Ziehe die kleinere von der größeren ab.',
    });
  }

  function stadium() {
    const r = rand(2, 5);
    const h = 2 * r;
    const w = rand(h + 2, h + 9);
    const length = w + h;
    return area(
      `Die Figur besteht aus einem Rechteck mit je einem Halbkreis an den beiden kurzen Seiten. Von ganz links bis ganz rechts ist sie ${length} cm lang. Sie ist ${h} cm breit, und die geraden Seiten der Halbkreise sind jeweils ${h} cm lang.`,
      { shape: 'stadium', w, h, r },
      {
        whole: w * h, piFactor: r * r,
        work: `Der Radius ist ${h} : 2 = ${r} cm. Die Halbkreise verlängern das Rechteck zusammen um ${h} cm. Das Rechteck ist also ${length} − ${h} = ${w} cm lang. Die Halbkreise bilden zusammen einen ganzen Kreis. A = (${w} · ${h} + π · ${r}²) cm².`,
        hint: 'An jedem Ende kommt ein Radius zur Rechteckslänge hinzu. Die beiden Halbkreise haben zusammen die Fläche eines ganzen Kreises.',
      },
    );
  }

  const areaExercises = {
    easy: [attachedSemicircle, quarterCutout],
    medium: [circularCutout, () => ring(false)],
    hard: [stadium, () => ring(true)],
  };

  function makeAreaQuestion(level) {
    return choice(areaExercises[level])();
  }

  function makeThalesQuestion(level) {
    const alpha = rand(25, 65);
    const beta = 90 - alpha;
    const sketch = { shape: 'triangle', alpha, beta, arc: true, marks: {} };
    const onCircle = 'A und B sind die Endpunkte des Durchmessers. C liegt auf dem Halbkreis über AB.';
    const thales = 'Nach dem Satz des Thales ist der Winkel bei C ein rechter Winkel, also 90°.';
    const hint = 'Welche Größe hat der Winkel bei C, wenn C auf dem Halbkreis über dem Durchmesser AB liegt?';

    if (level === 'easy') {
      return {
        kind: 'measurement', unit: '°',
        prompt: 'Wie groß ist ∠ACB?',
        context: onCircle,
        sketch: { ...sketch, label: onCircle, target: 'C' },
        solutionSketch: { ...sketch, label: `${onCircle} Der Winkel bei C beträgt 90°.`, marks: { C: 90 } },
        answerFormat: angleFormat, answer: 90,
        hint,
        solution: thales,
      };
    }

    if (level === 'medium') {
      const known = choice(['A', 'B']);
      const sought = known === 'A' ? 'B' : 'A';
      const given = known === 'A' ? alpha : beta;
      const answer = 90 - given;
      const context = `${onCircle} Es gilt ${angle(known)} = ${given}°.`;
      return {
        kind: 'measurement', unit: '°',
        prompt: `Wie groß ist ${angle(sought)}?`,
        context,
        sketch: { ...sketch, label: context, target: sought, marks: { [known]: given } },
        solutionSketch: { ...sketch, label: `${context} ${angle(sought)} = ${answer}°.`, marks: { A: alpha, B: beta, C: 90 } },
        answerFormat: angleFormat, answer,
        hint: 'Nutze den Satz des Thales für den Winkel bei C. Die Innenwinkel eines Dreiecks ergeben zusammen 180°.',
        solution: `${thales} Die beiden anderen Winkel ergeben zusammen 90°. ${angle(sought)} = 180° − 90° − ${given}° = ${answer}°.`,
      };
    }

    const offset = choice([0, 0, -10, -5, 5, 10]);
    const givenBeta = beta + offset;
    const gamma = 180 - alpha - givenBeta;
    const isRight = gamma === 90;
    const context = `Im Dreieck ABC gilt ∠BAC = ${alpha}° und ∠ABC = ${givenBeta}°. C liegt oberhalb von AB.`;
    const marked = { ...sketch, label: context, beta: givenBeta, arc: false, marks: { A: alpha, B: givenBeta } };
    return {
      kind: 'choice',
      prompt: 'Liegt C auf dem Halbkreis über AB?',
      context,
      sketch: marked,
      solutionSketch: { ...marked, arc: isRight, label: `${context} Der Winkel bei C beträgt ${gamma}°.`, marks: { ...marked.marks, C: gamma } },
      options: ['Ja', 'Nein'],
      answer: isRight ? 'Ja' : 'Nein',
      hint: 'Berechne zuerst ∠ACB mit der Winkelsumme. Prüfe dann, ob die Umkehrung des Satzes des Thales gilt.',
      solution: `∠ACB = 180° − ${alpha}° − ${givenBeta}° = ${gamma}°. ${isRight
        ? 'Ja. Nach der Umkehrung des Satzes des Thales liegt C bei einem rechten Winkel auf dem Halbkreis über AB.'
        : 'Nein. Wenn C auf dem Halbkreis über AB läge, wäre ∠ACB nach dem Satz des Thales genau 90°.'}`,
    };
  }

  function matchesMeasurement(input, answer, unit) {
    const pattern = unit === 'cm²'
      ? /^(\d+(?:[,.]\d+)?)\s*(?:cm(?:²|\^2))?$/i
      : /^(\d+(?:[,.]\d+)?)\s*°?$/;
    const match = input.trim().match(pattern);
    return match ? Number(match[1].replace(',', '.')) === answer : null;
  }

  return { makeAreaQuestion, makeThalesQuestion, matchesMeasurement };
})();
