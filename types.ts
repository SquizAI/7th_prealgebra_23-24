
// Inequality Operators
export type Operator = '<' | '>' | '<=' | '>=';

export type DifficultyLevel = 1 | 2 | 3 | 4 | 5;

// Lesson Type - which lesson is currently active
export type LessonType = 'inequalities' | 'square-equations';

// Structure for a Two-Step Inequality: ax + b [op] c
export interface InequalityState {
  a: number;
  b: number;
  c: number;
  operator: Operator;
  variable: string;
  layout?: 'standard' | 'constant-first';
}

export interface Theme {
  id: string;
  name: string;
  primaryColor: string; // Tailwind class like 'indigo'
  secondaryColor: string;
  bgGradient: string;
  emoji: string;
}

export interface InequalityProblem {
  id: string;
  question: string; // Word problem text OR raw equation instruction
  isWordProblem: boolean; // New: distinguishes pure math from context
  initialState: InequalityState;
  explanation: string;
  theme: Theme;
  phase: number; // 0-4
}

// === Square Equations Types (x² = p) ===

export type EquationType = 'square' | 'cube';

// Structure for Square/Cube Root Equations: x²=p or x³=q
export interface EquationState {
  p: number;           // The value (e.g., x²=16, p=16)
  equationType: EquationType;
  variable: string;
  coefficient?: number; // For ax²=p forms
  constant?: number;    // For x²+b=c forms
}

export interface SquareEquationProblem {
  id: string;
  question: string; // Word problem text OR raw equation instruction
  isWordProblem: boolean;
  initialState: EquationState;
  positiveRoot: number;  // The positive solution
  negativeRoot: number;  // The negative solution (for x²=p)
  explanation: string;
  theme: Theme;
  phase: number; // 0-4
}

// Perfect squares up to 225 (as per FL standard MA.8.AR.2.3)
export const PERFECT_SQUARES = [1, 4, 9, 16, 25, 36, 49, 64, 81, 100, 121, 144, 169, 196, 225];

// Perfect cubes from -125 to 125
export const PERFECT_CUBES = [-125, -64, -27, -8, -1, 0, 1, 8, 27, 64, 125];

// === Common Types ===

export enum LessonStage {
  LANDING = 'LANDING',
  LESSON_SELECT = 'LESSON_SELECT',
  PHASE_INTRO = 'PHASE_INTRO',
  VIDEO = 'VIDEO',
  INTERACTIVE_SOLVER = 'INTERACTIVE_SOLVER',
  GRAPHING = 'GRAPHING',
  PHASE_COMPLETE = 'PHASE_COMPLETE',
  EXIT_TICKET = 'EXIT_TICKET'
}

export interface AgendaPhase {
    id: string;
    title: string;
    durationMinutes: number;
    description: string;
    videoTitle: string;
    videoDuration: string;
}

export interface SolveMetrics {
    mistakes: number;
    hintsUsed: number;
    timeTaken: number; // seconds
}
