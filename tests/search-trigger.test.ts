// P0-5: which messages start a live web search. Run: npx tsx tests/search-trigger.test.ts
import { needsSearch } from '../worker/search';

const LIVE = [
  'latest news about ISRO', 'who is the current prime minister of India', 'stock price of TCS today',
  'bitcoin price now', 'who won the match last night', 'what is the gold rate today', 'headlines today',
  'what is the exchange rate of dollar to rupee', 'is it raining in Kochi', 'release date of the next iPhone',
  'who is the president of France', 'who is the CEO of Tesla', 'current chief minister of Kerala',
  'news in 2027', 'latest version of python', 'what is the score of the india match', 'petrol price in Kerala',
  'trending topics on the internet', 'breaking news', 'live score of the cricket match', 'weather in Ooty',
  'temperature in Chennai now', 'who is the current champion of wimbledon', 'latest election results',
  'share price of Reliance', 'who is the new governor of RBI', 'what is the price of gold',
  'search for climate change news', 'look up the latest NASA discovery', 'check online for flight status',
  'who is the current US president', 'what happened in the news today', 'most recent Mars mission',
  'who is the prime minister of Japan now', 'newest Android update', 'diesel price today',
  'who is the current head of ISRO', 'what is the present situation in Ukraine',
];
const NOT_LIVE = [
  'what is a temple', 'make me a template for a letter', 'a temporary file in python', 'explain photosynthesis',
  'who wrote hamlet', 'what is the capital of France', 'history of the Roman empire', 'how do vaccines work',
  'what is 2 + 2', 'write a poem about the sea', 'what is machine learning', 'define entropy',
  'how do I center a div', 'tell me a joke', 'what is the boiling point of water', 'what is a black hole',
  'explain the french revolution', 'the newest version of my code has a bug', 'my current project is a game',
  'what is the speed of light', 'who was the first prime minister of India', 'the price of my bike was high',
  'what is the chemical formula of water', 'translate hello to Hindi', 'how do planes fly',
];

let miss = 0;
for (const q of LIVE) if (!needsSearch(q)) { miss++; console.log('MISSED live question:', q); }
let extra = 0;
for (const q of NOT_LIVE) if (needsSearch(q)) { extra++; console.log('wrongly searched:   ', q); }
console.log(`\nlive questions caught: ${LIVE.length - miss} of ${LIVE.length}`);
console.log(`ordinary questions left alone: ${NOT_LIVE.length - extra} of ${NOT_LIVE.length}`);
