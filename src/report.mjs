// Turns the saved answers into results/report.md. It does not contact the model.
import { readFileSync, writeFileSync } from "node:fs";
import { allRight, score, summarize } from "./score.mjs";

const input = process.env.OUTPUT ?? "results/answers.json";
const output = process.env.REPORT ?? "results/report.md";
const saved = JSON.parse(readFileSync(input, "utf8"));
const cases = JSON.parse(readFileSync("data/cases.json", "utf8"));
// The score uses the first answer to each sentence. Repeats only show if the result changes.
const first = saved.answers.filter((a) => a.run === 1);
const { rows, groups, all } = summarize(cases, first);
const missing = rows.filter((row) => !row.tries.length).length;
const right = (a) => allRight(score(cases.find((c) => c.id === a.id), a.answer));
const repeats = saved.answers.filter((a) => a.run > 1 && a.answer && first.some((f) => f.id === a.id && f.answer));
const changed = repeats.filter((a) => right(a) !== right(first.find((f) => f.id === a.id)));

const show = ({ right, total }) => (total ? `${right}/${total} (${Math.round((100 * right) / total)}%)` : "no answers");
const tell = (a) => `${a.title} · ${a.priority} · ${a.dueTime || "no time"}`;
const wrong = rows.filter((row) => row.passed < row.tries.length);

const lines = [
  "# Results",
  "",
  `Model: \`${saved.model}\` · Last asked: ${saved.date} · Score from the first answer to each sentence.`,
  "",
  `**Fully right: ${show(all)}**. An answer is fully right when the time, the priority and the task are all right.`,
  "",
  "| Group | Sentences | Time | Priority | Task | Fully right |",
  "|---|---|---|---|---|---|",
  ...groups.map((g) => `| ${g.name} | ${g.cases} | ${show(g.time)} | ${show(g.priority)} | ${show(g.title)} | ${show(g.all)} |`),
  "",
  `Sentences with no answer: ${missing}. Repeated questions: ${repeats.length}. Repeats with a different result: ${changed.length}.`,
  "",
  "## Every sentence that went wrong",
  "",
  ...(wrong.length
    ? [
        "| Case | Sentence | Expected | Model's answer |",
        "|---|---|---|---|",
        ...wrong.map(({ item, tries, results }) => {
          const bad = tries[results.findIndex((r) => !allRight(r))].answer;
          const want = `${item.priority.join(" or ")} · ${item.time ?? "no time"}`;
          return `| ${item.id} | ${item.input} | ${want} | ${tell(bad)} |`;
        }),
      ]
    : ["None."]),
  "",
];
writeFileSync(output, lines.join("\n"));
console.log(`Fully right: ${show(all)}. Report saved to ${output}`);
