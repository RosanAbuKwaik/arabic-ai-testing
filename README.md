# Does the AI understand Palestinian Arabic?

[![Checks](https://github.com/RosanAbuKwaik/arabic-ai-testing/actions/workflows/check.yml/badge.svg)](https://github.com/RosanAbuKwaik/arabic-ai-testing/actions/workflows/check.yml)

[Zakirni](https://github.com/RosanAbuKwaik/zakirni) is an Arabic task app. You type a sentence, and an AI model takes out the task, its priority and its time. The model's instructions are written in standard Arabic, but people type the way they speak. So I tested both.

## Results

| Model | Fully right | Standard Arabic | Everything else |
|---|---|---|---|
| `gemini-3-flash-preview` (named in the app's code) | **37 of 38** | 8 of 8 | 29 of 30 |
| `gemini-3.5-flash-lite` (for comparison) | **35 of 38** | 8 of 8 | 27 of 30 |

I expected dialect to cause more trouble than it did. The app's model understood `خمسة إلا تلت` as 16:40, and it did not mistake the 3 in `أشتري 3 كيلو بندورة` for a time.

What went wrong:

- **Lunch or tomorrow?** `غدا عند دار سيدي الساعة تنتين الضهر` was meant as lunch. Both models read the first word as "tomorrow", marked the task "later" and dropped the word from the title. Without vowel marks a person could read it both ways, so the app could ask.
- **Half past plus five.** `الساعة سبعة ونص وخمسة المسا` is 7:35 in the evening. The smaller model answered 19:25, both times it was asked.
- **When I'm free.** `لما أفضى برتب الخزانة` should wait. The smaller model did not mark it "later".

Every answer: [app's model](results/report.md), [smaller model](results/report-gemini-3.5-flash-lite.md). Asked on 25 and 27 December 2026.

## What is tested

38 invented sentences, each with the answer a person would expect.

| Group | Sentences | Example | Expected |
|---|---|---|---|
| Standard Arabic | 8 | موعد الطبيب الساعة 9 صباحاً | 09:00 |
| Time in dialect | 12 | بدي أبعت الإيميل الساعة خمسة إلا تلت | 16:40 |
| Priority in dialect | 8 | أصلح الحنفية مش مستعجل | not urgent |
| Numbers that are not a time | 6 | أشتري 3 كيلو بندورة | no time |
| Arabic with English | 4 | أعمل review للكود asap | urgent |

An answer is right only when the time, the priority and the task are all right.

## How it works

- The test sends the same instructions, model and settings as [the app's code](https://github.com/RosanAbuKwaik/zakirni/blob/d1cf3db/supabase/functions/parse-task-input/index.ts).
- The expected answers were written before the model was asked. I corrected one afterwards: for AI-20 the check accepted only `أدرس`, and the model wrote `دراسة`, which is also right. Without that fix the app's model scores 36.
- Spelling style is not a mistake: أ and ا count as the same letter.
- If the model does not reply, the sentence is reported as unanswered, not as wrong.
- The raw answers are saved in [`results/answers.json`](results/answers.json), so anyone can check the score.

## Run it

You need Node.js 22.9 or newer. There is nothing to install.

```bash
npm test
npm run report
```

`npm test` checks the scoring with a pretend model. `npm run report` scores the saved answers again. Neither needs a key.

To ask the model yourself, put `GEMINI_API_KEY=your-key` in a file called `.env`, then run `npm run ask`. The free plan allows 20 requests a day for this model. Run it again the next day and it continues where it stopped.

## What it does not cover

- Whether the answers stay the same. The score uses one answer per sentence. The few repeats I had (4 and 30) gave the same result.
- A large sample. 38 sentences show where to look, not an exact success rate.
- The live app. The test calls the model directly, not through the app's server or the service it uses.
- Speech. The sentences are typed, so mistakes in voice recognition are not included.
- Other dialects.
- The day. The app asks the model for a time but not a date, so `بكرا الساعة 3` keeps the hour and loses "tomorrow".

I used Claude Code to help write the sentences and the code.
