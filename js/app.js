'use strict';

(() => {
  const get = id => document.getElementById(id);
  const elements = Object.fromEntries([
    'group', 'mode', 'level', 'tip', 'stats-topic', 'score', 'streak', 'best', 'accuracy',
    'bar', 'progress', 'history', 'number', 'type', 'prompt', 'equation', 'context', 'form',
    'answer', 'choices', 'format', 'check', 'entry-error', 'feedback', 'hintButton', 'hint', 'next', 'reset',
    'tree-diagram', 'geometry-sketch',
  ].map(id => [id, get(id)]));
  const { group, mode, level, prompt, context, equation, form, answer, choices, format, check,
    feedback, hintButton, hint, next } = elements;
  const entryError = elements['entry-error'];
  const questionCard = prompt.closest('.question');

  const groups = {
    arithmetic: { label: 'Potenzen & Wurzeln', modes: ['mixed', 'powers', 'roots'], aggregate: 'mixed' },
    probability: { label: 'Wahrscheinlichkeit', modes: ['sets', 'laplace', 'trees', 'path-rule', 'sum-rule'] },
    geometry: { label: 'Kreisgeometrie', modes: ['composite-areas', 'thales'] },
  };
  const practicePowers = difficulty => arithmetic.makeQuestion('powers', difficulty);
  const practiceRoots = difficulty => arithmetic.makeQuestion('roots', difficulty);
  const powerTip = difficulty => difficulty === 'hard'
    ? 'Potenzgesetze: aᵐ · aⁿ = aᵐ⁺ⁿ und aᵐ : aⁿ = aᵐ⁻ⁿ (für a ≠ 0).'
    : 'Eine Potenz ist eine wiederholte Multiplikation. Beispiel: 3² = 3 · 3 = 9.';
  const modes = {
    mixed: {
      label: '🔀 Gemischt',
      statsLabel: 'Potenzen & Wurzeln zusammen',
      makeQuestion: difficulty => exerciseUtils.choice([practicePowers, practiceRoots])(difficulty),
      tip: powerTip,
    },
    powers: { label: 'Potenzen', makeQuestion: practicePowers, tip: powerTip },
    roots: {
      label: '√ Quadratwurzeln',
      statsLabel: 'Quadratwurzeln',
      makeQuestion: practiceRoots,
      tip: () => 'Die Quadratwurzel √a ist die nichtnegative Zahl, deren Quadrat a ergibt. Beispiel: √49 = 7.',
    },
    sets: {
      label: 'Ereignismengen',
      makeQuestion: probability.makeSetsQuestion,
      tip: () => 'Ω enthält alle möglichen Ergebnisse. E enthält die Ergebnisse, bei denen E eintritt. Das Gegenereignis Ē enthält alle übrigen Ergebnisse aus Ω.',
    },
    laplace: {
      label: 'Laplace-Experimente',
      makeQuestion: probability.makeLaplaceQuestion,
      tip: () => 'Bei einem Laplace-Experiment sind alle Ergebnisse gleich wahrscheinlich. Dann gilt P(E) = Anzahl der günstigen Ergebnisse / Anzahl aller möglichen Ergebnisse.',
    },
    trees: {
      label: 'Baumdiagramme',
      makeQuestion: probabilityTree.makeBranchQuestion,
      tip: () => 'Die Wahrscheinlichkeiten aller Äste, die am selben Knoten beginnen, ergeben zusammen 1.',
    },
    'path-rule': {
      label: 'Pfadregel',
      makeQuestion: probabilityTree.makePathQuestion,
      tip: () => 'Entlang eines Pfads multiplizierst du die Wahrscheinlichkeiten der Äste.',
    },
    'sum-rule': {
      label: 'Summenregel',
      makeQuestion: probabilityTree.makeSumQuestion,
      tip: () => 'Wenn mehrere Pfade zu einem Ereignis führen, addierst du ihre Pfadwahrscheinlichkeiten.',
    },
    'composite-areas': {
      label: 'Zusammengesetzte Flächen',
      typeLabel: 'Flächen',
      makeQuestion: geometry.makeAreaQuestion,
      tip: () => 'Zerlege die Figur in bekannte Formen. Addiere Teilflächen und ziehe Ausschnitte ab. Die Kreisfläche ist A = π · r².',
    },
    thales: {
      label: 'Thaleskreis',
      makeQuestion: geometry.makeThalesQuestion,
      tip: () => 'Liegt C auf dem Halbkreis mit Durchmesser AB, dann ist der Winkel ∠ACB ein rechter Winkel.',
    },
  };
  const state = learningProgress.load({
    groups: Object.fromEntries(Object.entries(groups).map(([id, config]) => [id, config.modes])),
    levels: [...level.querySelectorAll('button')].map(button => button.dataset.value),
    legacyGroup: 'arithmetic',
    legacyAggregate: 'mixed',
  });
  const selectedMode = () => state.modes[state.group];
  const statsLabel = id => modes[id].statsLabel ?? modes[id].label;
  const emptySet = '∅';
  let current;
  let done;

  function setButtons(container, ids, config) {
    container.replaceChildren(...ids.map(id => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.value = id;
      button.textContent = config[id].label;
      return button;
    }));
  }

  function setPressed(container, value) {
    for (const button of container.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button.dataset.value === value));
    }
  }

  function renderStats() {
    const id = selectedMode();
    const { total, correct, streak, best, history } = state.stats[id];
    const percentage = total ? Math.round(100 * correct / total) : 0;
    elements['stats-topic'].textContent = statsLabel(id);
    elements.number.textContent = `AUFGABE ${total + Number(!done)}`;
    elements.score.textContent = `${correct}/${total}`;
    elements.streak.textContent = streak;
    elements.best.textContent = best;
    elements.accuracy.textContent = `${percentage} %`;
    elements.bar.style.width = `${percentage}%`;
    elements.progress.setAttribute('aria-valuenow', String(percentage));
    elements.history.replaceChildren(...history.map(correctAnswer => {
      const dot = document.createElement('span');
      dot.className = `dot ${correctAnswer ? 'good' : 'bad'}`;
      dot.title = correctAnswer ? 'Richtig' : 'Falsch';
      dot.textContent = correctAnswer ? '✓' : '×';
      return dot;
    }));
  }

  function renderChoices() {
    choices.disabled = false;
    const isSet = current.kind === 'set';
    const options = isSet ? [...current.options, emptySet] : current.options ?? [];
    choices.hidden = options.length === 0;
    choices.replaceChildren(...options.map(option => {
      const label = document.createElement('label');
      const control = document.createElement('input');
      const text = document.createElement('span');
      control.type = isSet ? 'checkbox' : 'radio';
      control.name = 'option';
      control.value = option;
      text.textContent = option === emptySet ? '∅ (leere Menge)' : option;
      label.append(control, text);
      return label;
    }));
  }

  function setHint(visible) {
    hint.hidden = !visible;
    hintButton.setAttribute('aria-expanded', String(visible));
    hintButton.textContent = visible ? 'Tipp ausblenden' : '💡 Tipp anzeigen';
  }

  function newQuestion() {
    const id = selectedMode();
    const exercise = modes[id].makeQuestion(state.level);
    const symbolic = Boolean(exercise.display);
    current = symbolic ? {
      ...exercise,
      kind: 'arithmetic',
      prompt: 'Berechne das Ergebnis',
      answer: exercise.result,
      solution: exercise.work,
    } : { ...exercise, topic: id };
    done = false;

    elements.type.textContent = (modes[current.topic].typeLabel ?? statsLabel(current.topic)).toUpperCase();
    prompt.textContent = current.prompt;
    context.textContent = current.context ?? '';
    context.hidden = symbolic;
    treeDiagram.render(elements['tree-diagram'], current.diagram);
    geometrySketch.render(elements['geometry-sketch'], current.sketch);
    equation.hidden = !symbolic;
    equation.innerHTML = symbolic ? current.display + ' <span aria-hidden="true">= ?</span>' : '';
    questionCard.classList.toggle('interactive', !symbolic);
    form.classList.toggle('interactive', !symbolic);
    renderChoices();
    answer.hidden = !choices.hidden;
    answer.disabled = !choices.hidden;
    answer.value = '';
    answer.removeAttribute('aria-invalid');
    const isProbability = current.kind === 'probability';
    const isArea = current.unit === 'cm²';
    const answerFormat = isProbability
      ? 'Bruch, Dezimalzahl oder Prozent. Bei periodischen Dezimalzahlen gib einen Bruch ein.'
      : current.answerFormat;
    answer.inputMode = isProbability ? 'text' : symbolic || isArea ? 'decimal' : 'numeric';
    answer.placeholder = isProbability ? 'z. B. 1/2' : isArea ? 'z. B. 12,34' : 'Deine Antwort';
    answer.setAttribute('aria-describedby', answerFormat ? 'context format entry-error' : 'context entry-error');
    format.textContent = answerFormat ?? '';
    format.hidden = !answerFormat;
    check.hidden = false;
    entryError.hidden = true;
    feedback.hidden = true;
    feedback.textContent = '';
    hint.textContent = current.hint;
    hintButton.hidden = false;
    setHint(false);
    next.hidden = true;
    elements.tip.textContent = modes[id].tip(state.level);
    mode.dataset.group = state.group;
    setPressed(group, state.group);
    setPressed(mode, id);
    setPressed(level, state.level);
    renderStats();
  }

  function checkAnswer() {
    const selected = [...choices.querySelectorAll('input:checked')].map(input => input.value);
    switch (current.kind) {
      case 'set': {
        if (!selected.length) return { error: 'Wähle die passenden Ergebnisse oder ∅ für die leere Menge.' };
        const values = selected.filter(value => value !== emptySet);
        return { correct: values.length === current.answer.length && values.every(value => current.answer.includes(value)) };
      }
      case 'choice':
        return selected.length ? { correct: selected[0] === current.answer } : { error: 'Wähle Ja oder Nein.' };
      case 'probability': {
        const correct = probability.matchesProbability(answer.value, current.answer);
        return correct === null
          ? { error: 'Gib einen Bruch mit einem Nenner größer als 0, eine Dezimalzahl oder eine Prozentzahl ein.' }
          : { correct };
      }
      case 'measurement': {
        const correct = geometry.matchesMeasurement(answer.value, current.answer, current.unit);
        return correct === null
          ? { error: `Gib die Zahl mit oder ohne Einheit (${current.unit}) ein.` }
          : { correct };
      }
      case 'number': {
        const value = answer.value.trim();
        return /^\d+$/.test(value) ? { correct: Number(value) === current.answer } : { error: 'Gib eine ganze Zahl ab 0 ein.' };
      }
      case 'arithmetic': {
        const value = answer.value.trim().replace(/\s/g, '').replace(',', '.').replace('−', '-');
        return /^[+-]?\d+(?:\.\d+)?$/.test(value) && Number.isFinite(Number(value))
          ? { correct: Number(value) === current.answer }
          : { error: 'Bitte gib eine Zahl ein.' };
      }
    }
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    if (done) return;

    const { correct, error } = checkAnswer();
    if (error) {
      entryError.textContent = error;
      entryError.hidden = false;
      if (!answer.hidden) {
        answer.setAttribute('aria-invalid', 'true');
        answer.focus();
      }
      return;
    }

    done = true;
    learningProgress.record(state.stats[current.topic], correct);
    const { aggregate } = groups[state.group];
    if (aggregate) learningProgress.record(state.stats[aggregate], correct);
    learningProgress.save(state);

    entryError.hidden = true;
    answer.disabled = true;
    choices.disabled = true;
    check.hidden = true;
    hintButton.hidden = true;
    setHint(false);
    next.hidden = false;
    if (current.solutionDiagram) treeDiagram.render(elements['tree-diagram'], current.solutionDiagram);
    if (current.solutionSketch) geometrySketch.render(elements['geometry-sketch'], current.solutionSketch);
    const correction = current.kind === 'arithmetic' ? ` Richtig ist ${String(current.answer).replace('.', ',')}.` : '';
    feedback.hidden = false;
    feedback.className = `feedback ${correct ? 'good' : 'bad'}`;
    feedback.textContent = `${correct ? '✓ Richtig! Stark gemacht.' : 'Nicht ganz.' + correction} ${current.kind === 'arithmetic' ? 'Rechenweg' : 'Lösung'}: ${current.solution}`;
    renderStats();
  });

  answer.addEventListener('input', () => {
    entryError.hidden = true;
    answer.removeAttribute('aria-invalid');
  });
  choices.addEventListener('change', event => {
    entryError.hidden = true;
    if (current.kind !== 'set' || !event.target.checked) return;
    const pickedEmptySet = event.target.value === emptySet;
    for (const input of choices.querySelectorAll('input:checked')) {
      if ((input.value === emptySet) !== pickedEmptySet) input.checked = false;
    }
  });
  next.addEventListener('click', () => {
    newQuestion();
    (current.kind === 'arithmetic' ? answer : prompt).focus();
  });
  hintButton.addEventListener('click', () => setHint(hint.hidden));

  group.addEventListener('click', event => {
    const id = event.target.closest('button')?.dataset.value;
    if (!id || id === state.group) return;
    state.group = id;
    setButtons(mode, groups[id].modes, modes);
    learningProgress.save(state);
    newQuestion();
  });
  mode.addEventListener('click', event => {
    const id = event.target.closest('button')?.dataset.value;
    if (!id || id === selectedMode()) return;
    state.modes[state.group] = id;
    learningProgress.save(state);
    newQuestion();
  });
  level.addEventListener('click', event => {
    const value = event.target.closest('button')?.dataset.value;
    if (!value || value === state.level) return;
    state.level = value;
    learningProgress.save(state);
    newQuestion();
  });
  elements.reset.addEventListener('click', () => {
    const id = selectedMode();
    const activeGroup = groups[state.group];
    const targets = id === activeGroup.aggregate ? activeGroup.modes : [id];
    const label = id === activeGroup.aggregate ? activeGroup.label : statsLabel(id);
    if (!confirm(`Möchtest du die Statistik für „${label}“ zurücksetzen?`)) return;
    learningProgress.reset(state, targets);
    learningProgress.save(state);
    newQuestion();
  });

  setButtons(group, Object.keys(groups), groups);
  setButtons(mode, groups[state.group].modes, modes);
  newQuestion();
})();
