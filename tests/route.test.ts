// P0-2: which model answers each kind of message. Run: npx tsx tests/route.test.ts
// "big" = the 70B model, "small" = the 8B model. Expectations are the intended routing, not a measured quality score.
import { isHard } from '../worker/route';

const CASES: [string, 'big' | 'small'][] = [
  ['hi', 'small'], ['thanks!', 'small'], ['who are you?', 'small'], ['good morning', 'small'], ['ok', 'small'],
  ['capital of Japan?', 'small'], ['how many days in a leap year', 'small'], ['what is 2+2', 'big'],
  ['17 * 23 = ?', 'big'], ['what is 15% of 480', 'big'], ['solve x + 7 = 12', 'big'], ['square root of 144', 'big'],
  ['what is the probability of two heads in a row', 'big'], ['average of 4, 8 and 15', 'big'],
  ['why is the sky blue', 'big'], ['explain photosynthesis', 'big'], ['explain entropy simply', 'big'],
  ['difference between a virus and bacteria', 'big'], ['compare python and java for beginners', 'big'],
  ['prove that root 2 is irrational', 'big'], ['write a python function to reverse a list', 'big'],
  ['debug this error: TypeError undefined', 'big'], ['write a short poem about rain', 'big'],
  ['i feel so anxious about my exam tomorrow', 'big'], ['i am sad today', 'big'],
  ['continue', 'big'], ['go on', 'big'], ['plan a 3 day trip to Ooty', 'big'],
  ['is it true that the great wall is visible from space', 'big'],
  ['My budget is 500 rupees. Chai is 12. How many chai can I buy?', 'big'],
  ['tell me about the French revolution', 'big'], ['summarize the causes of world war one', 'big'],
  ['what if the moon disappeared', 'big'], ['should I learn react or vue', 'big'],
  ['make a list of 3 fruits', 'small'], ['1. what is gravity 2. what is light', 'big'],
  ['what is the speed of light?', 'small'], ['define mitochondria', 'small'],
  ['translate hello to Hindi', 'small'], ['what is a noun', 'small'],
  ['how does a refrigerator work', 'big'], ['why do cats purr', 'big'],
  ['describe the water cycle step by step', 'big'], ['what is an API', 'small'],
  ['explain quantum entanglement to a 12 year old', 'big'], ['who wrote hamlet', 'small'],
  ['is 91 a prime number', 'big'], ['convert 5 km to miles', 'big'],
  ['tell me a joke', 'small'], ['what is the boiling point of water in celsius', 'small'],
  ['create a study plan for maths for 30 days', 'big'], ['what is a black hole', 'small'],
];

let wrong = 0;
for (const [q, want] of CASES) {
  const got = isHard(q, 1) ? 'big' : 'small';
  if (got !== want) { wrong++; console.log(`MISROUTE  want ${want.padEnd(5)} got ${got.padEnd(5)}  ${q}`); }
}
console.log(`\n${CASES.length - wrong} of ${CASES.length} routed as intended`);
