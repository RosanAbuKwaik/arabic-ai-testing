// Turns the saved answers into results/report.md. It does not contact the model.
import { readFileSync, writeFileSync } from "node:fs";
import { allRight, summarize } from "./score.mjs";

const input = process.env.OUTPUT ?? "results/answers.json";
const output = process.env.REPORT ?? "results/report.md";
const saved = JSON.parse(readFileSync(input, "utf8"));
const cases = JSON.parse(readFileSync("data/cases.json", "utf8"));
const { rows, groups, all, unstable, unanswered } = summarize(cases, saved.answers);

const show = ({ right, total }) => (total ? `${right}/${total} (${Math.round((100 * right) / total)}%)` : "no answers");
const tell = (a) => `${a.title} · ${a.priority} · ${a.dueTime || "no time"}`;
const wrong = rows.filter((row) => row.passed < row.tries.length);

const lines = [
  "# Results",
  "",
  `Model: \`${saved.model}\` · Date: ${saved.date} · Each sentence was asked ${saved.repeats} times.`,
  "",
  `**Fully right: ${show(all)}**. An answer is fully right when the time, the priority and the task are all right.`,
  "",
  "| Group | Sentences | Time | Priority | Task | Fully right |",
  "|---|---|---|---|---|---|",
  ...groups.map((g) => `| ${g.name} | ${g.cases} | ${show(g.time)} | ${show(g.priority)} | ${show(g.title)} | ${show(g.all)} |`),
  "",
  `Sentences that got both right and wrong answers: ${unstable.length}. Requests with no answer: ${unanswered}.`,
  "",
  "## Every sentence that went wrong",
  "",
  ...(wrong.length
    ? [
        "| Case | Sentence | Expected | Wrong answer | Right |",
        "|---|---|---|---|---|",
        ...wrong.map(({ item, tries, results, passed }) => {
          const bad = tries[results.findIndex((r) => !allRight(r))].answer;
          const want = `${item.priority.join(" or ")} · ${item.time ?? "no time"}`;
          return `| ${item.id} | ${item.input} | ${want} | ${tell(bad)} | ${passed}/${tries.length} |`;
        }),
      ]
    : ["None."]),
  "",
];
writeFileSync(output, lines.join("\n"));
console.log(`Fully right: ${show(all)}. Report saved to ${output}`);
