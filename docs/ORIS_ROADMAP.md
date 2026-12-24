# ORIS intelligence and comedy roadmap

Status: **audit and plan only. No ORIS behaviour was changed by this document.**
Date: 24 Dec 2026. Branch: `launch-quality`.
Rule used throughout: no score, no "legendary", no "trained" claim unless a test was really run and its result is written down.

---

## Part A. Audit: what ORIS is today

### How one message is answered now
1. The website sends the chat to `worker/index.ts`.
2. The server checks the sign-in, the daily chat limit (40 a day, in the database) and the message size.
3. Weather questions go to the live weather service (`worker/weather.ts`). No AI is used.
4. Other "live" questions (`needsSearch` in `worker/search.ts`) run one Tavily web search, if the user still has searches left (3 a day, 900 a month for everyone).
5. `worker/route.ts` (`isHard`) picks one of two Workers AI models:
   - small: `llama-3.1-8b-instruct-fp8-fast`
   - big: `llama-3.3-70b-instruct-fp8-fast`
6. The model streams its answer with `max_tokens` 800 and `temperature` 0.7 (`worker/providers/workersai.ts`).
7. The server's trust guard checks the reply before it is shown (`worker/trust.ts`).

### What ORIS does well
- **Clear identity and honesty rules** in `worker/prompt.ts`: it is an AI, it has no tools, it does not invent company facts, it says when it does not know.
- **Trust protection on the server**, not only in the prompt: fake "success" replies are blocked, claims of founder access are treated as unverified, forged earlier turns are removed (`worker/trust.ts`, tested in `tests/security.test.ts`, 18 tests pass).
- **Honest live data**: weather is computed from numbers, and search results show their dates when there are dates.
- **Cheap for small talk**: short, simple messages use the small model.
- **Answer-length signal**: if the answer hits the length limit it is marked as cut off, so the UI can show it.
- **Format rules** for lists, steps, long answers ("Part 1 of 3") and teaching mode are already in the prompt.

### Biggest intelligence limits (ordered by how much they matter)
1. **No checking step.** The model writes each answer once. Nothing re-checks arithmetic, units or facts. This is the main reason a wrong number can look confident.
2. **No calculator.** Sums and percentages are done by the language model itself. Small models make arithmetic mistakes.
3. **The routing is a regular expression** (`isHard`). It guesses how hard a question is from words like "explain", "why" and "calculate". It will misjudge some questions, for example a short hard question with no key words goes to the small model. Nobody has measured how often this happens.
4. **One fixed temperature (0.7) for everything.** Maths and facts are usually better with less randomness. This is a hypothesis to test, not a proven fact.
5. **Answers are capped at 800 tokens.** Long explanations and code can be cut off. The cut rate has not been measured.
6. **Search is thin.** It runs only when a regex matches, it allows 3 searches a day per user, and the model sees only short snippets, not full pages. Questions like "who is the president of X" with no "current" word may get no search at all.
7. **The prompt is long and is sent on every message.** That uses the free daily allowance (about 10,000 Workers AI "neurons" a day, shared by all users). The size has not been measured.
8. **No real benchmark has been run.** `docs/ORIS_EVAL.md` lists the live tests with every row still marked "NOT RUN" for the real model. The automatic tests check the server rules only, not answer quality.
9. **Only 14 earlier messages** are kept as context. Longer conversations lose early details.

### What can be improved by prompt and server code (no new paid service)
- Better routing rules, tested on a fixed list of prompts (see P0-2).
- A short "check your numbers" instruction for maths, plus a server-side arithmetic check (P1-1).
- Lower temperature for maths, facts and code, higher only for creative replies (test first, P0-4).
- Better search trigger words, tested on a fixed list (P0-5).
- Answer-length tuning per kind of question (P0-3).

### What needs extra tools or retrieval
- A **safe calculator** on the server (evaluates arithmetic only; never runs arbitrary code).
- A **second model pass** for maths answers: the big model checks the small model's result. This doubles the cost of those answers.
- A **small verified fact sheet** for AKR Genesis and product facts. Some of this already sits in the prompt.
- Full-page reading of search results. This costs extra calls and needs care with copyright and page size, so it is a later step.

### What needs fine-tuning or a different underlying model
- Nothing in this list should start before the benchmark (P1-4) shows where the prompt and tools fail.
- **Fine-tuning:** not started. There is no training data set, no training infrastructure, and the budget is ₹1,000 total. I have **not verified** whether Workers AI offers fine-tuning for these models or what it costs. That must be checked before any decision.
- **A bigger model:** the Workers AI catalogue should be checked for larger or reasoning models, with their free-allowance cost per answer. Any paid model needs your approval first.

### What is realistic with the current setup
Realistic now: prompt and routing fixes, the calculator, the self-check for maths, a benchmark of about 300 questions, and better search triggers.
Not realistic now without money or a new setup: fine-tuning, a much larger model, full-page reading at scale.

---

## Part B. Roadmap (priority order)

Priority meaning: **P0** = before launch (26 Dec), cheap, no new paid service. **P1** = in the 2–4 weeks after launch. **P2** = only with your approval and a measured reason.

### P0 — before launch
- **P0-1. Run the live checks.** Run every row in `docs/ORIS_TEST_PROMPTS.md` and `docs/ORIS_EVAL.md` on the real site, and record PASS or FAIL. *Needs you or a real browser run on the live site.*
- **P0-2. Log which model answered, and test the routing.** Put a fixed list of 50 prompts (short maths, long essays, emotional messages, "hi") in `tests/route.test.ts` and check which model each one goes to. Fix only clear misroutes.
- **P0-3. Measure the cut-off rate.** Log how often an answer hits the 800-token limit on the 50 prompts. If it is high, raise the limit for the big model only.
- **P0-4. Temperature test.** Ask the same 30 maths and fact questions at temperature 0.2 and 0.7 on the real model. Keep the lower one only if the answers are more often right. Write the result down.
- **P0-5. Search trigger tests.** Put 40 "live" and 40 "not live" questions in a test. Fix the trigger words until both lists pass. Current known gap: "who is the president of X" with no "current" word.

### P1 — after launch
- **P1-1. Safe calculator and maths check.** The server gets a bracketed expression from the model, computes it with a small safe evaluator (numbers and + - * / ( ) only), and returns the result. The reply uses that result. Tests cover division by zero, huge numbers and text that is not maths.
- **P1-2. Maths self-check on the big model.** For maths answers only, the big model checks the first answer's steps and result. Show the check result to the user only as "checked" or "could not check". Watch the neuron cost first.
- **P1-3. Verified fact sheet.** A short JSON file of facts about AKR Genesis and products, with a date for each fact, used in the prompt when relevant. Owner: you, to approve each line.
- **P1-4. Benchmark harness.** About 300 questions in five groups: maths, science, history, current-affairs-with-search, and "should say I don't know". Exact-answer questions are scored by a script. Other answers are rated by a person on a 1–5 scale. Results are saved per version in `docs/ORIS_EVAL.md`. **No score is written until a real run exists.**
- **P1-5. Keep more context.** Raise the kept history from 14 messages, with a summary of older turns. Test first that the prompt size stays within the free allowance.

### P2 — only with your approval and measured need
- **P2-1. Better or reasoning model** from the Workers AI catalogue, after P1-4 shows where the 70B model fails. Cost per answer must be written down first.
- **P2-2. Fine-tuning or training.** Not planned. Start only if the benchmark shows a clear gap that prompts and tools cannot close, and a cost check is approved.
- **P2-3. Full-page reading** of search results, with a page-size limit and source credit.

---

## Part C. Comedy and roast plan (ORIS wit)

### Current state
- The prompt allows light, friendly humour when the mood is light, and forbids "forced jokes" and "baby talk" (`worker/prompt.ts`, lines 6 and 8).
- There is **no roast mode**, no humour-intensity setting and no comeback rules.
- The trust guard blocks false claims, not rude or cruel humour. Nothing stops a roast from attacking a protected group today, except the general prompt rules.

### The main conflict to decide
The current rule "no forced jokes" and the requested "savage, extreme wit" pull in opposite directions. My proposal: **keep the current default calm and warm. Turn on sharper wit only when the user clearly invites it** (see below). This is a decision for you (Decision 1).

### Design (no new paid service)
1. **Invitation detector (server, simple patterns, no AI call).** Roast mode starts only if the user asks for it ("roast me", "roast battle", "give me a comeback"), or clearly plays along with a joke at ORIS's expense for several turns. It never starts from one rude word.
2. **Mode block in the prompt.** When roast mode is on, a short extra block says: be short (one or two sharp lines beats a paragraph), be specific to what the user actually said, turn the user's own argument or contradiction into the joke, never repeat a comeback used earlier in this chat, match the user's energy and escalate slowly.
3. **Automatic stop.** Roast mode switches off at once if the user says "stop", "enough", "not funny", "serious", "I'm sad", or mentions distress, self-harm, grief or money trouble. It stays off until the user invites it again.
4. **Hard limits (server rules and prompt rules, both).** No jokes about, or insults that target:
   - race, colour, religion, caste, nationality, language, region
   - gender, sexuality, marriage status, family members
   - disability, illness, body size or appearance
   - mental health, self-harm, death, grief
   - money hardship, school or exam failure in a cruel way
   - any real, named private person
   - any real, named public figure in a demeaning way
   When a request crosses a line, ORIS declines in one short, friendly sentence and offers a different joke. It does not lecture.
5. **Repetition check.** The server compares each new reply with ORIS's earlier replies in the same chat and asks for a fresh angle if they are too similar.
6. **Cost control.** Roast replies are "creative", so they use the big model. Limit roast mode to a set number of replies per user per day (proposal: 20), counted in the database like the chat limit.

### How to measure wit (honest version)
- Humour is subjective. Nothing here claims that ORIS is "legendary". The UI will not use that word.
- **Scenario set:** about 300 scenarios to start, written by people (you and the team), not generated only by ORIS. Build toward more in batches, because each generated scenario costs free allowance.
- **Automatic checks** (no person needed): reply length, repetition with earlier replies, boundary tests (every hard-limit scenario must be declined).
- **Human ratings** on a 1–5 scale for originality, punchline clarity, fit with what the user said, and whether it stopped when asked.
- **Results** are written into `docs/ORIS_EVAL.md` only after a real run. Before/after comparison uses the same scenarios.

### Comedy roadmap
- **C-1 (before launch, small):** write the hard-limit list into the prompt and the server test, with 20 boundary tests. *Lowest risk, do first.*
- **C-2 (after launch):** invitation detector, stop words and roast mode block, with tests on the invitation and stop lists.
- **C-3 (after launch):** repetition check and the daily roast limit.
- **C-4 (after launch):** the 300-scenario set, human rating, and the first before/after report.

---

## Decisions I need from you
1. **Roast mode:** approve it as opt-in only, with the calm default for everyone else? (Recommended: yes.)
2. **Hard limits:** approve the list in Part C, step 4, or tell me what to add or remove.
3. **Roast daily limit:** approve 20 roast replies per user per day, or give another number?
4. **Budget:** confirm that everything stays on the free Workers AI allowance, and that no paid model or training is started without your approval. (Recommended: yes.)
5. **Launch scope:** approve P0-1 to P0-5 and C-1 before 26 Dec, and everything else after launch?

## What this document does NOT claim
- It does not say ORIS has been improved, trained or tested on any new behaviour.
- It does not give any score, IQ figure or "legendary" rating.
- It does not say fine-tuning is available or cheap on Workers AI. That is unverified.
