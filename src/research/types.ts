// Shared types for the AKR Genesis research section.
export type Block = ['h2' | 'h3' | 'p' | 'li' | 'quote', string];

export type Theme = 'nebula' | 'orbit' | 'ascend' | 'topo' | 'glassblocks' | 'orbitals' | 'manifesto';

export interface Paper {
  slug: string;
  number: string;
  title: string;
  subtitle?: string;
  author: string;
  date: string;
  category: string;
  pillar: string; // used by the filter bar
  theme: Theme;
  flagship?: boolean;
  abstract?: string;
  blocks: Block[];
  references?: string[];
  // Notes for the reviewer: what was changed from the supplied text (never the meaning).
  reviewNotes?: string[];
}
