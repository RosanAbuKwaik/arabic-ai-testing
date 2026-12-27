import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { promisify } from "node:util";
import { score, summarize } from "../src/score.mjs";

const cases = JSON.parse(readFileSync("data/cases.json", "utf8"));
const wanted = { time: "15:00", priority: ["important"], has: ["أسنان"] };
const good = { title: "دكتور اسنان", priority: "important", dueTime: "15:00" };

test("a correct answer is right even when أ is written as ا", () => {
  assert.deepEqual(score(wanted, good), { time: true, priority: true, title: true });
});

test("each mistake is caught on its own", () => {
  assert.equal(score(wanted, { ...good, dueTime: "03:00" }).time, false);
  assert.equal(score(wanted, { ...good, dueTime: undefined }).time, false);
  assert.equal(score(wanted, { ...good, priority: "urgent" }).priority, false);
  assert.equal(score(wanted, { ...good, title: "موعد" }).title, false);
});

test("an invented time is a mistake, an empty time is not", () => {
  const noTime = { ...wanted, time: null };
  assert.equal(score(noTime, good).time, false);
  assert.equal(score(noTime, { ...good, dueTime: "" }).time, true);
});

test("a request with no answer is reported, not counted as wrong", () => {
  const result = summarize([{ id: "A", group: "g", ...wanted }], [{ id: "A", answer: good }, { id: "A", error: "HTTP 429" }]);
  assert.deepEqual(result.all, { right: 1, total: 1 });
  assert.equal(result.unanswered, 1);
});

test("the sentences are complete and not repeated", () => {
  assert.equal(new Set(cases.map((c) => c.input)).size, cases.length);
  for (const c of cases) {
    assert.ok(c.time === null || /^([01]\d|2[0-3]):[0-5]\d$/.test(c.time), c.id);
    assert.ok(c.priority.length && c.priority.every((p) => ["urgent", "important", "later"].includes(p)), c.id);
    assert.ok(c.has.length, c.id);
  }
});

test("asking and reporting work from start to end with a pretend model", async () => {
  const seen = [];
  const server = createServer(async (request, response) => {
    let body = "";
    for await (const part of request) body += part;
    const { messages, tool_choice } = JSON.parse(body);
    const item = cases.find((c) => messages[1].content.includes(`"${c.input}"`));
    seen.push(tool_choice.function.name);
    // Right for every sentence, except it always forgets the time in dialect.
    const answer = { title: item.has[0], priority: item.priority[0] };
    if (item.time && item.group !== "dialect time") answer.dueTime = item.time;
    response.end(JSON.stringify({ choices: [{ message: { tool_calls: [{ function: { arguments: JSON.stringify(answer) } }] } }] }));
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  const folder = mkdtempSync(join(tmpdir(), "arabic-ai-"));
  const env = {
    ...process.env,
    AI_BASE_URL: `http://127.0.0.1:${server.address().port}`,
    GEMINI_API_KEY: "pretend",
    REPEATS: "2",
    OUTPUT: join(folder, "answers.json"),
    REPORT: join(folder, "report.md"),
  };
  const run = promisify(execFile);
  try {
    await run(process.execPath, ["src/ask.mjs"], { env });
    await run(process.execPath, ["src/report.mjs"], { env });
  } finally {
    server.close();
  }
  assert.equal(seen.length, cases.length * 2);
  const report = readFileSync(env.REPORT, "utf8");
  const forgotten = cases.filter((c) => c.group === "dialect time").length;
  assert.match(report, /\| standard \| 8 \| 8\/8 \(100%\)/);
  assert.match(report, new RegExp(`\\| dialect time \\| ${forgotten} \\| 0/${forgotten} \\(0%\\)`));
  assert.match(report, new RegExp(`Repeated questions: ${cases.length}\\. Repeats with a different result: 0`));
  assert.ok(!readFileSync(env.OUTPUT, "utf8").includes("pretend"), "the key must not be saved");
});
