'use strict';

const probabilityTree = (() => {
  const { rand, choice } = exerciseUtils;
  const { fractionForms } = probability;
  const fraction = ([numerator, denominator]) => `${numerator}/${denominator}`;

  function makeExperiment(level) {
    if (level === 'easy' && rand(0, 1) === 0) {
      return {
        context: 'Du wirfst eine faire Münze zweimal. K steht für Kopf, Z für Zahl.',
        labels: ['K', 'Z'],
        names: ['Kopf', 'Zahl'],
        counts: [1, 1],
        replace: true,
      };
    }

    const names = choice([['Rot', 'Blau'], ['Grün', 'Weiß']]);
    const counts = level === 'easy' ? [2, rand(2, 4)] : [rand(2, 6), rand(2, 6)];
    const replace = level === 'easy' || (level === 'medium' && rand(0, 1) === 0);
    const [first, second] = names.map(name => name.toLowerCase());
    return {
      context: `In einer Urne liegen ${counts[0]} ${first}e und ${counts[1]} ${second}e, gleich große Kugeln. Du ziehst zweimal blind ${replace ? 'mit' : 'ohne'} Zurücklegen. ${names[0][0]} steht für ${names[0]}, ${names[1][0]} für ${names[1]}.`,
      labels: names.map(name => name[0]),
      names,
      counts,
      replace,
    };
  }

  function buildTree({ labels, names, counts, replace }) {
    const total = counts[0] + counts[1];
    const secondTotal = replace ? total : total - 1;
    const branches = counts.map((count, outcome) => ({
      ratio: [count, total],
      description: `Erster Schritt: ${names[outcome]}`,
    }));
    const paths = [];

    for (const [first, firstBranch] of branches.entries()) {
      for (const [second, count] of counts.entries()) {
        const remaining = count - Number(!replace && first === second);
        const ratio = [remaining, secondTotal];
        paths.push({
          first,
          second,
          firstRatio: firstBranch.ratio,
          secondRatio: ratio,
          ratio: [firstBranch.ratio[0] * remaining, total * secondTotal],
          label: labels[first] + labels[second],
          description: `Nach ${names[first]} im ersten Schritt folgt ${names[second]}`,
        });
      }
    }

    return { labels, branches, paths };
  }

  function diagram({ labels, branches, paths }, { marked = [], hiddenEdge } = {}) {
    const edges = [...branches, ...paths.map(path => ({ ratio: path.secondRatio, description: path.description }))];
    return {
      labels,
      edges: edges.map(({ ratio, description }, index) => ({
        text: index === hiddenEdge ? '?' : fraction(ratio),
        description,
        marked: marked.includes(index) || index === hiddenEdge,
      })),
    };
  }

  function makeBranchQuestion(level) {
    const experiment = makeExperiment(level);
    const tree = buildTree(experiment);
    const { names, replace } = experiment;
    const edge = level === 'easy' ? rand(0, 1) : rand(level === 'hard' ? 2 : 0, 5);
    const firstStep = edge < 2;
    const path = firstStep ? null : tree.paths[edge - 2];
    const ratio = firstStep ? tree.branches[edge].ratio : path.secondRatio;
    const description = firstStep ? tree.branches[edge].description : path.description;
    const [matching, total] = ratio;
    const hint = !firstStep && !replace
      ? 'Nach dem ersten Zug ist eine Kugel weniger in der Urne. Prüfe, von welcher Farbe eine Kugel fehlt.'
      : 'Teile die Anzahl der passenden Ergebnisse durch die Anzahl aller möglichen Ergebnisse bei diesem Schritt.';
    const explanation = !firstStep && !replace
      ? `Nach dem ersten Zug (${names[path.first]}) sind noch ${total} Kugeln in der Urne. ${matching} davon haben die gesuchte Farbe (${names[path.second]}).`
      : `In diesem Schritt passen ${matching} von ${total} gleich wahrscheinlichen Möglichkeiten.`;

    return {
      kind: 'probability',
      prompt: 'Welche Wahrscheinlichkeit gehört an den markierten Ast?',
      context: `${experiment.context} Gesucht ist dieser Ast: ${description}.`,
      diagram: diagram(tree, { hiddenEdge: edge }),
      solutionDiagram: diagram(tree, { marked: [edge] }),
      answer: ratio,
      hint,
      solution: `${explanation} Die Wahrscheinlichkeit am Ast ist ${fractionForms(...ratio)}.`,
    };
  }

  const factors = path => `${fraction(path.firstRatio)} · ${fraction(path.secondRatio)}`;

  function makePathQuestion(level) {
    const experiment = makeExperiment(level);
    const tree = buildTree(experiment);
    const index = rand(0, tree.paths.length - 1);
    const path = tree.paths[index];
    const { first, second } = path;
    const { names } = experiment;
    return {
      kind: 'probability',
      prompt: `Wie groß ist die Wahrscheinlichkeit für den Pfad ${path.label}?`,
      context: `${experiment.context} Gesucht ist zuerst ${names[first]}, dann ${names[second]}.`,
      diagram: diagram(tree, { marked: [first, index + 2] }),
      answer: path.ratio,
      hint: 'Multipliziere die beiden Wahrscheinlichkeiten entlang des markierten Pfads.',
      solution: `Nach der Pfadregel gilt P(${path.label}) = ${factors(path)} = ${fractionForms(...path.ratio)}.`,
    };
  }

  function makeSumQuestion(level) {
    const experiment = makeExperiment(level);
    const tree = buildTree(experiment);
    const outcome = rand(0, 1);
    const name = experiment.names[outcome];
    const events = [
      { name: `genau einmal ${name}`, includes: path => path.first !== path.second },
      { name: 'zweimal das gleiche Ergebnis', includes: path => path.first === path.second },
    ];
    if (level !== 'easy') {
      events.push({ name: `mindestens einmal ${name}`, includes: path => path.first === outcome || path.second === outcome });
    }
    if (level === 'hard') {
      events.push({ name: `höchstens einmal ${name}`, includes: path => path.first !== outcome || path.second !== outcome });
    }

    const event = choice(events);
    const paths = tree.paths.filter(event.includes);
    const numerator = paths.reduce((sum, path) => sum + path.ratio[0], 0);
    const ratio = [numerator, paths[0].ratio[1]];
    const products = paths.map(path => `P(${path.label}) = ${factors(path)} = ${fraction(path.ratio)}.`).join(' ');
    const marked = paths.flatMap(path => [path.first, 2 + path.first * 2 + path.second]);
    return {
      kind: 'probability',
      prompt: 'Wie groß ist die Wahrscheinlichkeit für E?',
      context: `${experiment.context} E: „${event.name}“.`,
      diagram: diagram(tree),
      solutionDiagram: diagram(tree, { marked }),
      answer: ratio,
      hint: 'Suche alle Pfade, auf denen E eintritt. Multipliziere entlang jedes Pfads und addiere die Pfadwahrscheinlichkeiten.',
      solution: `${products} Nach der Summenregel gilt P(E) = ${paths.map(path => fraction(path.ratio)).join(' + ')} = ${fractionForms(...ratio)}.`,
    };
  }

  return { makeBranchQuestion, makePathQuestion, makeSumQuestion };
})();
