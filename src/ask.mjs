// Sends every sentence to the model with the app's own instructions and saves the raw answers.
// Needs GEMINI_API_KEY. The key is never saved or printed.
// Run it again after a rate limit: it keeps the answers it has and asks only for the rest.
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const base = process.env.AI_BASE_URL ?? "https://generativelanguage.googleapis.com/v1beta/openai";
const key = process.env.GEMINI_API_KEY;
const repeats = Number(process.env.REPEATS ?? 3);
const output = process.env.OUTPUT ?? "results/answers.json";
if (!key) throw new Error("Set GEMINI_API_KEY first.");

const prompt = JSON.parse(readFileSync("prompt/zakirni.json", "utf8"));
const model = process.env.MODEL ?? prompt.model.replace("google/", "");
const cases = JSON.parse(readFileSync("data/cases.json", "utf8"));
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

async function ask(input) {
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(`${base}/chat/completions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(60_000),
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: prompt.system },
          { role: "user", content: prompt.user.replace("{input}", () => input) },
        ],
        tools: prompt.tools,
        tool_choice: { type: "function", function: { name: "extract_task" } },
      }),
    });
    if (response.ok) {
      const data = await response.json();
      const call = data.choices?.[0]?.message?.tool_calls?.[0];
      // The app does the same when the model does not use the tool.
      return call ? JSON.parse(call.function.arguments) : { title: input.trim(), priority: "important" };
    }
    const busy = response.status === 429 || response.status >= 500;
    if (!busy || attempt === 4) throw new Error(`HTTP ${response.status}`);
    await wait(attempt * 10_000);
  }
}

const before = existsSync(output) ? JSON.parse(readFileSync(output, "utf8")) : null;
const kept = before?.model === model ? before.answers.filter((a) => a.answer) : [];

// One full round of every sentence first, then the repeats.
const answers = Array.from({ length: repeats }, (_, i) => cases.map(({ id }) => ({ id, run: i + 1 })))
  .flat()
  .map((job) => kept.find((k) => k.id === job.id && k.run === job.run) ?? job);

const save = () =>
  writeFileSync(output, JSON.stringify({ model, date: new Date().toISOString().slice(0, 10), repeats, answers }, null, 1) + "\n");

const queue = answers.filter((a) => !a.answer);
async function worker() {
  for (let job; (job = queue.shift()); ) {
    try {
      job.answer = await ask(cases.find((c) => c.id === job.id).input);
    } catch (error) {
      job.error = error.message;
      if (error.message === "HTTP 429") queue.length = 0; // The limit is reached. Stop asking.
    }
    save();
  }
}
await Promise.all([worker(), worker()]);
save();

const failed = answers.filter((a) => !a.answer);
console.log(`Saved ${answers.length} answers from ${model}. No answer: ${failed.length}`);
if (failed.length) {
  console.log([...new Set(failed.map((f) => f.error ?? "not asked yet"))].join(", "));
  process.exitCode = 1;
}
