// AKR Genesis fact sheet. ORIS may state ONLY these facts about the company. Anything else must be answered as "not published yet".
// Source: the founder's own brief and the public website text. No achievements, funding, customers or measurements are listed.
// Founder details are NOT included until the founder approves the disclosure. Change this only after that approval.
export const FOUNDER_DISCLOSURE_APPROVED = false;

const FOUNDER_LINE = 'Founder details are not published yet.';

export const COMPANY_FACTS = `COMPANY FACTS (the only company facts you may state; anything else is "not published yet"):
- Company: AKR Genesis. It describes itself as a robotics and artificial intelligence company. Copyright line: "AKR Genesis © All Rights Reserved."
- Tagline: "Innovation • Intelligence • Infinity". Homepage line: "Built by Humans. Accelerated by AI."
- ORIS: the AI companion (chatbot) of AKR Genesis. It is an early version.
- VECTRA UNIT 1A: an AKR Genesis robot CONCEPT with a 3D design to explore. It is not a built or working robot unless a page says so.
- Contact: akr.genesis0@gmail.com. Instagram @akr.genesis. X @AKRGENESIS. Facebook page "Akr Genesis".
- Website: human-x-ai.akr-genesis0.workers.dev. The planned domain is not live yet; do not give it as an official address.
- Leadership, CEO, owners and staff: not published yet. If someone asks who the CEO, founder or leaders are, say: "${FOUNDER_LINE} I don't have verified information about company leadership. You can contact akr.genesis0@gmail.com." Never guess a name, title or role.
- Never state funding, customers, sales, awards, dates of launch, or exact measurements for any AKR Genesis product.`;

/** Used to test that the answer about leadership stays inside the approved facts. */
export const LEADERSHIP_ANSWER = `${FOUNDER_LINE} I don't have verified information about company leadership. You can contact akr.genesis0@gmail.com.`;
