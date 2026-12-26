import { useState } from 'react';
import { Link } from '../site/router';

// ORIS User Guide. Only what ORIS does today. Future plans are marked as not available yet.
const SECTIONS: { id: string; title: string; body: string[]; prompts?: string[] }[] = [
  { id: 'what', title: 'What is ORIS?', body: [
    'ORIS is the AI assistant of AKR Genesis. It can explain topics, help with maths and science, help you write and learn, help with programming, and answer everyday questions.',
    'ORIS aims to explain its reasoning, not only give answers. It should say when it is not sure.',
  ] },
  { id: 'talk', title: 'How to talk to ORIS', body: [
    'Write in ordinary language. You do not need a special format.',
    'A clear question works best: what you want to know, what you are trying to do, and how you want the answer.',
  ], prompts: ['Explain black holes.', 'Teach me calculus from the beginning.', 'Why does the sky appear blue?', 'Help me debug this Python code.'] },
  { id: 'prompts', title: 'How to write a better question', body: [
    'Be specific. "Explain how neutron stars form" works better than "Tell me about space."',
    'Say your level: beginner, school, university, or researcher.',
    'Ask for steps when you are learning, and for examples when an idea is hard.',
    'For important facts, ask ORIS to check its answer or to name where the information comes from.',
  ], prompts: ['Explain Newton\'s three laws for a beginner, with simple examples.', 'Explain entropy with one practical example.'] },
  { id: 'math', title: 'Maths and science', body: [
    'ORIS can solve equations, explain algebra, geometry, calculus, probability and statistics, and show each step.',
    'For learning, ask for the steps, not only the final answer. For hard calculations, ask ORIS to check its result.',
    'ORIS separates established science from theories that are still debated and from speculation.',
  ], prompts: ['Solve x² − 5x + 6 = 0 and explain each step.', 'Compare Newtonian mechanics and Einstein\'s relativity.'] },
  { id: 'research', title: 'Research and current information', body: [
    'ORIS can explain topics, compare theories, summarise, outline a research question, and help with academic writing.',
    'Live web search is limited. Each person can run a few searches per day. When live search is not available, ORIS tells you so instead of guessing.',
    'ORIS should not invent citations. Check any source before you rely on it.',
  ] },
  { id: 'code', title: 'Programming', body: [
    'ORIS can help with Python, JavaScript, TypeScript, HTML, CSS, React, databases, APIs, debugging and simple architecture.',
    'When you report a problem, include the language, the code, the exact error message, what you expected, and what happened.',
    'Never share passwords, API keys or private credentials in a chat.',
  ] },
  { id: 'weather', title: 'Weather and everyday help', body: [
    'Weather answers come from a live weather source (MET Norway) and show where the data comes from.',
    'Name the city for the best result, for example "Weather in Kochi, Kerala today."',
  ] },
  { id: 'spelling', title: 'Spelling and typing', body: [
    'ORIS usually understands spelling mistakes and informal language, but clear words still give better answers.',
    'Scientific words are kept as written, so check the spelling of names and technical terms.',
  ] },
  { id: 'images', title: 'Pictures', body: [
    'Each person gets 20 free image credits once. One picture uses 4 credits.',
    'Pictures are not saved yet. Download a picture before you leave the page.',
    'Video is not available yet. It will be a Premium feature later.',
  ] },
  { id: 'limits', title: 'Limits and responsible use', body: [
    'Each person can send 40 messages per day. The limit resets at midnight, India time.',
    'ORIS can make mistakes. Check important facts, especially medical, legal and financial ones.',
    'ORIS does not replace a doctor, lawyer or financial adviser.',
  ] },
  { id: 'faq', title: 'Frequently asked questions', body: [
    'Does ORIS remember my earlier chats? Your chats are saved in your history. Open one to continue it.',
    'Can I use ORIS without signing in? Sign in to chat, so your history and limits are kept for you.',
    'Is anything coming later? Premium plans, video and more tools are planned but not available yet. They will be marked clearly when they are.',
  ] },
  { id: 'contact', title: 'Contact and support', body: [
    'For help, email akr.genesis0@gmail.com with the subject "Help & Support - ORIS".',
  ] },
];

export default function OrisHelp() {
  const [open, setOpen] = useState<string>('what');
  return (
    <main className="oh">
      <header className="oh-head">
        <div className="oh-backs">
          <a href="/oris" className="oh-btn oh-btn-main">← Back to ORIS</a>
          <Link to="/" className="oh-btn">← Back to home</Link>
        </div>
        <p className="oh-kicker">ORIS USER GUIDE</p>
        <h1>How to use ORIS</h1>
        <p className="oh-lead">Ask in your own words. ORIS explains its reasoning, and says when it is not sure.</p>
        <nav className="oh-nav" aria-label="Guide sections">
          {SECTIONS.map((s) => (
            <a key={s.id} href={`#${s.id}`} onClick={() => setOpen(s.id)}>{s.title}</a>
          ))}
        </nav>
      </header>
      {SECTIONS.map((s) => (
        <section key={s.id} id={s.id} className={`oh-sec ${open === s.id ? 'on' : ''}`} onFocus={() => setOpen(s.id)}>
          <h2>{s.title}</h2>
          {s.body.map((p) => <p key={p}>{p}</p>)}
          {s.prompts && (
            <ul className="oh-prompts" aria-label="Example questions you can copy">
              {s.prompts.map((p) => <li key={p}><code>{p}</code></li>)}
            </ul>
          )}
        </section>
      ))}
      <footer className="oh-foot">AKR Genesis © All Rights Reserved. · Innovation • Intelligence • Infinity</footer>
    </main>
  );
}
