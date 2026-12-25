import type { Paper } from './types';
import { manifesto } from './content/manifesto';
import { symbiotic } from './content/symbiotic';
import { embodied } from './content/embodied';
import { education } from './content/education';
import { disruption } from './content/disruption';
import { careers } from './content/careers';
import { coexistence } from './content/coexistence';

// Flagship first, then the six research papers in their published order.
export const PAPERS: Paper[] = [manifesto, symbiotic, embodied, education, disruption, careers, coexistence];

export const PILLARS = ['All', 'Symbiotic AI', 'Robotics', 'AI Education', 'Ethics & Society', 'Careers', 'Coexistence'];

export function getPaper(slug: string): Paper | undefined {
  return PAPERS.find((p) => p.slug === slug);
}

export function slugId(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
