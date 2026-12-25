# Does the AI understand Palestinian Arabic?

[Zakirni](https://github.com/RosanAbuKwaik/zakirni) is an Arabic task app. You type a sentence, and an AI model takes out the task, its priority and its time. The model's instructions are written in standard Arabic, but people type the way they speak. So I tested both.

<!-- RESULTS: fill in after a complete round. Do not publish before that. -->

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
- The expected answers were written before the model was asked.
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

- The live app. The test calls the model directly, not through the app's server.
- Speech. The sentences are typed, so mistakes in voice recognition are not included.
- Other dialects.
- The day. The app asks the model for a time but not a date, so «بكرا الساعة 3» keeps the hour and loses "tomorrow".

I used Claude Code to help write the sentences and the code.
