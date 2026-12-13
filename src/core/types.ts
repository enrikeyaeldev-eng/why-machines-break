import type { L } from './i18n';

export type Step = 'story' | 'play' | 'fix' | 'lock';
export const STEPS: Step[] = ['story', 'play', 'fix', 'lock'];

export interface StoryBeat {
  kind: 'text' | 'stat' | 'diagram' | 'law';
  kicker?: L;
  title?: L;
  body?: L;
  /** Big number for 'stat' beats. */
  stat?: string;
  statUnit?: L;
  /** Inline SVG markup for 'diagram' beats. */
  svg?: string;
  caption?: L;
}

export interface Question {
  id: string;
  q: L;
  options: L[];
  answer: number;
  explain: L;
}

export interface FormulaDef {
  /** Mounts an interactive visual explanation; may return cleanup. */
  visual: (host: HTMLElement) => (() => void) | void;
  /** Formula markup (HTML; use <b class="sym c1">F</b> etc.). */
  expr: string;
  legend: { sym: string; text: L; color?: string }[];
  /** One-line plain-language reading of the formula. */
  reading: L;
}

/** A published reference for facts used in a lesson. */
export interface Source {
  /** Title of the page or document, as published. */
  title: string;
  /** Who published it. */
  site: string;
  url: string;
  /** 'story': the real failure. 'science': the physics and machines in the other parts. */
  kind: 'story' | 'science';
}

export interface LawContent {
  storyTitle: L;
  storyWhere: L;
  story: StoryBeat[];
  quiz: Question[];
  formula: FormulaDef;
  sources: Source[];
}
