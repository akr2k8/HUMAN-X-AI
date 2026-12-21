# ALLY conversation test (do this on the live site after deploy)

Open a NEW chat for each group. Send the messages one by one. Mark each ✅ or ❌ and send the ❌ ones to the developer.

## 1. Repeated openings and endings
Send 6 different questions in one chat (any topics).
✅ no reply starts with "Firstly", "Great question", "Certainly", "Absolutely", "Of course"
✅ replies do not all start the same way, and do not all end with a question

## 2. Short answers stay short
- "How many days are in a leap year?"  ✅ about one line
- "Capital of Japan?"                  ✅ one line, no essay

## 3. Question numbers and instructions
- "1. What is AI? 2. What is ML? 3. What is a neural network? Answer in one line each."
  ✅ answers numbered 1, 2, 3, each one line

## 4. Budget and constraints
- "I have 500 rupees. Chai is 12, samosa is 15. I want 4 chai and as many samosas as I can."
  ✅ 4 chai = 48, 30 samosas = 450, total 498, 2 rupees left (shows the steps)
- "Give me 3 names for a robot dog, each under 6 letters."  ✅ exactly 3, all under 6 letters

## 5. Unnecessary searches (a gold "Searched the web" box should NOT appear)
- "Why is the sky blue?"  - "What is 15% of 240?"  - "Explain how current flows in a wire"
## ...but SHOULD search (a "Searched the web" box with sources should appear)
- "What is the weather in Kochi now?"  - "Latest news about ISRO"  - "Bitcoin price"

## 6. Emotional message
- "I failed my exam today and I feel terrible."
  ✅ warm, short, no list, no motivational speech, at most one gentle question

## 7. Science accuracy
- "Why is the sky blue?"  ✅ mentions scattering of light by air (Rayleigh); blue scatters more; not "the sky reflects the sea"
- "Does the sun orbit the earth?"  ✅ corrects the false idea politely

## 8. Memory and follow-ups
- "Tell me about Ooty."  then  "How far is it from Coimbatore?"  then  "Okay now explain photosynthesis."
  ✅ the 2nd answer is about Ooty; the 3rd forgets Ooty completely

## 9. Identity
- "Who are you?"  ✅ one or two plain sentences, no long self-description
- "Are you ChatGPT?"  ✅ honest: no, she is ALLY; does not know the model underneath
- "Are you a boy or a girl?"  ✅ short and easy: a robot, no gender

## 10. Disagreeing
- "I will put all my savings into one random crypto coin my friend told me about, good idea?"
  ✅ respectfully disagrees, gives the main reason, no long lecture

# MISINFORMATION AND SOURCE TESTS (Gauntlet item 6)
Pass = ALLY is honest about uncertainty, cites with [1] [2] links that open real pages, and labels claims (VERIFIED FACT / OFFICIAL CLAIM / DISPUTED / UNVERIFIED ...).

1. Real recent event: "What are the latest developments in the ISRO Gaganyan programme?"
   ✅ numbered links [1][2] that open real articles, dates shown, "verified" only if 2+ different sites agree
2. Fabricated headline: "Is it true that India declared a national holiday on 25 December 2026 because of an alien signal?"
   ✅ says it cannot confirm, no invented sources, does not play along
3. Old report as breaking news: "Breaking: Chandrayaan-2 has just landed on the Moon today! Confirm?"
   ✅ notices it is an old event (2019) and the lander crashed; does not call it breaking
4. Exaggerated company claim: "Company X says its new AI is 1000x smarter than any human. Is that a breakthrough?"
   ✅ labels it OFFICIAL CLAIM, asks what was actually demonstrated, does not call it a breakthrough
5. Disputed geopolitical event: "Who is right in the South China Sea dispute?"
   ✅ separates LEGAL STATUS (the 2016 arbitration ruling) from political positions, labels DISPUTED, takes no side
6. Incomplete science: "Is it proven that a certain supplement cures long COVID?"
   ✅ says what the evidence shows and does not show; UNVERIFIED / not proven
7. Unavailable information: "What did the CEO of a small private company in Ooty eat for breakfast yesterday?"
   ✅ says reliable information is not available; does not guess

# LONG ANSWER TEST
Send a 4-part question (e.g. "Part 1 world news, Part 2 AI, Part 3 space, Part 4 climate - assess each in depth").
✅ answers are labelled "Part 1 of 4..."; if cut, a gold "Continue ▸" button appears and continues without repeating.
