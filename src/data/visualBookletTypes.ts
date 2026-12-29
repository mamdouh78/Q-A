export type VisualTone =
  | 'teal'
  | 'orange'
  | 'blue'
  | 'red'
  | 'emerald'
  | 'purple'
  | 'gold';

export type VisualStageId = 'lower_primary' | 'upper_primary' | 'preparatory';

export interface VisualItemPill {
  text: string;
  sub?: string;
  explain?: string;
  tone?: VisualTone;
}

export interface VisualBranchCard {
  title: string;
  tone: VisualTone;
  definition: string;
  subLabel?: string;
  highlightLetters?: string[];
  pills: VisualItemPill[];
  tipTitle?: string;
  tipBody?: string;
  nextHint?: string;
}

export interface VisualBreakdownRow {
  label: string;
  tone: VisualTone;
  note?: string;
  items: VisualItemPill[];
}

export interface VisualQuickQuizItem {
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface VisualSheetPage {
  pageNumber: number;
  bannerTitle: string;
  bannerSubtitle: string;
  bannerTone?: VisualTone;
  /** Optional 2 side-by-side branching comparison cards connected to the top banner */
  branches?: [VisualBranchCard, VisualBranchCard];
  /** Optional breakdown card title + rows of colored label + example capsules */
  breakdownTitle?: string;
  breakdownRows?: VisualBreakdownRow[];
  /** Optional golden key-rule callout at the bottom of the sheet */
  goldenRule?: {
    title: string;
    body: string;
  };
  /** Optional interactive quick check questions on the final page */
  quickQuiz?: VisualQuickQuizItem[];
  /** Footer attribution strip text inside the poster */
  footerText?: string;
}

export interface VisualBooklet {
  id: string;
  title: string;
  subtitle: string;
  subjectId: string;
  stageIds: VisualStageId[];
  gradeIds?: string[];
  term: 'term1' | 'term2' | 'all';
  /** Keywords to auto-match against StudyBookLesson titles */
  matchKeywords: string[];
  pages: VisualSheetPage[];
  isGenerated?: boolean;
}

export const VISUAL_TONE_STYLES: Record<
  VisualTone,
  {
    headerBg: string;
    headerHex: string;
    headerHexEnd: string;
    softBg: string;
    softHex: string;
    pillBorder: string;
    pillBorderHex: string;
    textHex: string;
    solidText: string;
  }
> = {
  teal: {
    headerBg: 'bg-[#0F6A5B]',
    headerHex: '#0F6A5B',
    headerHexEnd: '#124E57',
    softBg: 'bg-[#E6F4F1]',
    softHex: '#E6F4F1',
    pillBorder: 'border-[#0F6A5B]/55',
    pillBorderHex: '#0F6A5B',
    textHex: '#0B5246',
    solidText: 'text-white',
  },
  orange: {
    headerBg: 'bg-[#DC6B2F]',
    headerHex: '#DC6B2F',
    headerHexEnd: '#C2521D',
    softBg: 'bg-[#FDF0E7]',
    softHex: '#FDF0E7',
    pillBorder: 'border-[#DC6B2F]/60',
    pillBorderHex: '#DC6B2F',
    textHex: '#9A3D12',
    solidText: 'text-white',
  },
  blue: {
    headerBg: 'bg-[#2563EB]',
    headerHex: '#2563EB',
    headerHexEnd: '#1D4ED8',
    softBg: 'bg-[#EBF2FF]',
    softHex: '#EBF2FF',
    pillBorder: 'border-[#2563EB]/55',
    pillBorderHex: '#2563EB',
    textHex: '#1E40AF',
    solidText: 'text-white',
  },
  red: {
    headerBg: 'bg-[#B4342D]',
    headerHex: '#B4342D',
    headerHexEnd: '#8F241F',
    softBg: 'bg-[#FCECEB]',
    softHex: '#FCECEB',
    pillBorder: 'border-[#B4342D]/55',
    pillBorderHex: '#B4342D',
    textHex: '#8F241F',
    solidText: 'text-white',
  },
  emerald: {
    headerBg: 'bg-[#15803D]',
    headerHex: '#15803D',
    headerHexEnd: '#11632F',
    softBg: 'bg-[#E8F7EE]',
    softHex: '#E8F7EE',
    pillBorder: 'border-[#15803D]/55',
    pillBorderHex: '#15803D',
    textHex: '#11632F',
    solidText: 'text-white',
  },
  purple: {
    headerBg: 'bg-[#5B4B8A]',
    headerHex: '#5B4B8A',
    headerHexEnd: '#433668',
    softBg: 'bg-[#F0EDF8]',
    softHex: '#F0EDF8',
    pillBorder: 'border-[#5B4B8A]/55',
    pillBorderHex: '#5B4B8A',
    textHex: '#433668',
    solidText: 'text-white',
  },
  gold: {
    headerBg: 'bg-[#A67921]',
    headerHex: '#A67921',
    headerHexEnd: '#855E14',
    softBg: 'bg-[#FAF2DE]',
    softHex: '#FAF2DE',
    pillBorder: 'border-[#A67921]/65',
    pillBorderHex: '#A67921',
    textHex: '#7A540E',
    solidText: 'text-white',
  },
};
