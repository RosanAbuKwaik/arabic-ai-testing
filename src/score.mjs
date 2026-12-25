// Compares one AI answer with what a person expects.

// أ إ آ → ا, ة → ه, ى → ي, and no short vowels, so spelling style is not counted as a mistake.
export const plain = (text) =>
  String(text ?? "")
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0640]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي");

export function score(expected, answer) {
  const time = answer?.dueTime || null;
  const title = plain(answer?.title);
  return {
    time: time === expected.time,
    priority: expected.priority.includes(answer?.priority),
    title: expected.has.some((word) => title.includes(plain(word))),
  };
}

export const allRight = (result) => result.time && result.priority && result.title;

export function summarize(cases, answers) {
  const rows = cases.map((item) => {
    const tries = answers.filter((a) => a.id === item.id && a.answer);
    const results = tries.map((t) => score(item, t.answer));
    return { item, tries, results, passed: results.filter(allRight).length };
  });
  const rate = (list, check) => {
    const results = list.flatMap((row) => row.results);
    return { right: results.filter(check).length, total: results.length };
  };
  const groups = [...new Set(cases.map((c) => c.group))].map((name) => {
    const list = rows.filter((row) => row.item.group === name);
    return {
      name,
      cases: list.length,
      time: rate(list, (r) => r.time),
      priority: rate(list, (r) => r.priority),
      title: rate(list, (r) => r.title),
      all: rate(list, allRight),
    };
  });
  return {
    rows,
    groups,
    all: rate(rows, allRight),
    unstable: rows.filter((row) => row.passed > 0 && row.passed < row.tries.length),
    unanswered: answers.filter((a) => !a.answer).length,
  };
}
