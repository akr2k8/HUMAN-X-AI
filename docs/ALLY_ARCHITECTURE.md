# ALLY architecture: one intelligence, many bodies

Goal (founder, 20 Dec 2026): the same ALLY identity today in the website avatar, later in real robot hardware.

| Layer | What it is | Where it lives today | Status |
|---|---|---|---|
| 1. ALLY Core | personality, reasoning, safety rules, (later) memory | `worker/prompt.ts`, `worker/trust.ts`, `worker/index.ts` | working (memory = chat history only) |
| 2. Digital Body | 3D avatar, animations, expressions | `src/components/Ally3D.tsx`, `public/models/ally/anim/*.glb` | working (20 clips) |
| 3. Body contract | the ONE list of moves ALLY really has | `shared/body.ts` | NEW in this change |
| 4. Environment awareness | knowing where she is, what is around her | nothing yet | not built |
| 5. Robotics Interface | future motors, sensors, cameras | nothing | not built, no hardware exists |

How a move happens today:
1. User types "kick". `src/chat/commands.ts` recognises it on the phone and plays the clip at once (free, no AI call).
2. ALLY's reply starts with a tag such as `[a:kick]`. `src/chat/anim.ts` hides it and plays the move. A move the user asked for is never replaced by the reply tag, and a reply tag never wakes her while she lies down.
3. `shared/body.ts` feeds both the website and ALLY's instructions, so she cannot promise a move that does not exist. `tests/body.test.ts` fails if a move has no clip file, or if a tag is missing from her instructions.

To add a move later (for example walk): add the clip file, add one line to `shared/body.ts`, add the words in `commands.ts`, move it out of `NOT_YET`. Run the tests.

To connect real hardware later: Layer 5 would receive the same move names from Layer 3 (`kick`, `wave`...) and translate them to motor commands. The AI personality does not change.

Not built and not claimed: environment awareness, walking, sitting, hardware, founder mode (needs the domain, see docs/ALLY_EVAL.md).

## Night and the bed (added 21 Dec 2026)
- Night = 22:00 to 06:00 INDIA time (`src/lib/night.ts`), not the visitor's own clock. `?night=1` / `?night=0` in the address forces night or day (for testing only).
- At night a simple bed (built from shapes in `Ally3D.tsx`) appears and ALLY is already asleep in it. Opening the chat wakes her after about 1.5 s and the greeting says: "Hey! You're here. Give me a moment to wake up... I'm ready now!"
- After about 4 minutes with no message she goes back to bed. At 06:00 she wakes up and the bed disappears.
- She has no walk animation, so she hops up onto the bed and slides back down. When a walk clip exists this can become a real walk.
- Only the 3D ALLY has the bed. The video fallback (phones without WebGL) does not.
