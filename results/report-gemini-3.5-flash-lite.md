# Results

Model: `gemini-3.5-flash-lite` · Last asked: 2026-12-25 · Score from the first answer to each sentence.

**Fully right: 35/38 (92%)**. An answer is fully right when the time, the priority and the task are all right.

| Group | Sentences | Time | Priority | Task | Fully right |
|---|---|---|---|---|---|
| standard | 8 | 8/8 (100%) | 8/8 (100%) | 8/8 (100%) | 8/8 (100%) |
| dialect time | 12 | 11/12 (92%) | 11/12 (92%) | 12/12 (100%) | 10/12 (83%) |
| dialect priority | 8 | 8/8 (100%) | 7/8 (88%) | 8/8 (100%) | 7/8 (88%) |
| not a time | 6 | 6/6 (100%) | 6/6 (100%) | 6/6 (100%) | 6/6 (100%) |
| mixed language | 4 | 4/4 (100%) | 4/4 (100%) | 4/4 (100%) | 4/4 (100%) |

Sentences with no answer: 0. Repeated questions: 30. Repeats with a different result: 0.

## Every sentence that went wrong

| Case | Sentence | Expected | Model's answer |
|---|---|---|---|
| AI-18 | غدا عند دار سيدي الساعة تنتين الضهر | important · 14:00 | عند دار سيدي · later · 14:00 |
| AI-19 | آخد الدوا الساعة سبعة ونص وخمسة المسا | important · 19:35 | آخد الدوا · important · 19:25 |
| AI-25 | لما أفضى برتب الخزانة | later · no time | ترتيب الخزانة · important · no time |
