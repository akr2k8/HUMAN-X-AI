import type { Paper } from '../types';

export const careers: Paper = {
  slug: 'future-proofing-careers',
  number: '05',
  title: 'Beyond Boilerplate: How to Future-Proof Your Skills and Career in an AI-Native World',
  author: 'AKR Research Division',
  date: 'December 2026',
  category: 'Future of Work',
  pillar: 'Careers',
  theme: 'glassblocks',
  abstract:
    'To future-proof your career, stop competing with AI on routine execution and start mastering system architecture, evaluation, and human-centric problem framing. Because AI now handles boilerplate code, basic data analysis, and first-draft content, the highest-value professionals are those who know what needs to be built, how to orchestrate AI systems to build it, and how to verify that the output is safe and accurate.',
  blocks: [
    ['h2', '1. Shift Up the Value Chain (What to Focus On)'],
    ['li', 'From Syntax to System Architecture: Instead of memorizing how to write routine code from scratch, focus on designing end-to-end systems. Understand how databases, APIs, foundation models, retrieval pipelines (RAG), and user interfaces fit together.'],
    ['li', 'Evaluation & Quality Control: AI systems fail probabilistically (hallucinations, edge-case bugs, subtle biases). Knowing how to design test harnesses, audit outputs, and catch subtle failures makes you indispensable.'],
    ['li', 'Problem Framing & Domain Depth: AI can answer almost any question, but it rarely knows which question matters to a real business or user. Combine technical literacy with deep knowledge of a specific domain (like healthcare, finance, robotics, or product design).'],
    ['h2', '2. Build AI-Native Workflows'],
    ['li', 'Master Agent Orchestration: Treat AI tools as junior collaborators. Practice breaking large, ambiguous projects into smaller specs, delegating subtasks to specialized AI agents, and reviewing their work rigorously.'],
    ['li', 'Learn the Core Mechanics: You do not need to train massive foundation models from scratch, but you should understand embeddings, vector search, context windows, prompt engineering, and fine-tuning trade-offs so you can troubleshoot when an AI tool hits a wall.'],
    ['h2', '3. Double Down on Uniquely Human Skills'],
    ['li', 'Accountability & High-Stakes Judgment: Organizations cannot hold an AI legally or ethically accountable. Roles that require signing off on critical decisions, navigating ambiguity, and managing risk will remain human-led.'],
    ['li', 'Empathy, Communication & Trust: Client negotiations, cross-team leadership, user interviews, and translating messy human needs into clear technical requirements rely on emotional intelligence that machines cannot replicate.'],
    ['h2', '4. Practical Habits to Stay Ahead'],
    ['li', 'Build Public Proof of Work: Degrees and static resumes lose value quickly when tools evolve every few months. Maintain a portfolio, GitHub, or personal website showcasing working prototypes, experiments, and clear thinking.'],
    ['li', 'Practice "First-Principles" Debugging: When using AI to build or write, force yourself to understand why a solution works. If you cannot explain or fix the code without the AI, pause and study the underlying concept.'],
  ],
  reviewNotes: [
    'The title was taken from the design brief ("Beyond Boilerplate: …"). The text file only said "Future-Proofing Careers". Please confirm this title.',
    'The opening paragraph of the source is used as the abstract. Please check that you are happy with it being labelled as an abstract.',
    'Removed the chat timestamp line that appeared in the source text.',
  ],
};
