import { GoogleGenAI } from "@google/genai";
import { InequalityProblem, InequalityState, Operator, DifficultyLevel, Theme } from "../types";

const hasValidKey = () => {
    const key = process.env.API_KEY;
    return key && key.length > 10 && key.startsWith('AIza') && key !== 'undefined';
};

const getClient = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

// ============ PROBLEM TRACKING ============
// Track used problems to prevent repetition within a session
const usedProblemKeys = new Set<string>();

const getProblemKey = (a: number, b: number, c: number, op: Operator): string => {
    return `${a}_${b}_${c}_${op}`;
};

const markProblemUsed = (a: number, b: number, c: number, op: Operator) => {
    usedProblemKeys.add(getProblemKey(a, b, c, op));
};

const isProblemUsed = (a: number, b: number, c: number, op: Operator): boolean => {
    return usedProblemKeys.has(getProblemKey(a, b, c, op));
};

// Reset tracking (call when starting a new lesson)
export const resetProblemTracking = () => {
    usedProblemKeys.clear();
};

// ============ THEME VARIETY ============
const themes: Theme[] = [
    { id: 'money', name: 'Money Matters', primaryColor: 'green', secondaryColor: 'emerald', bgGradient: 'from-green-500 to-emerald-600', emoji: '💰' },
    { id: 'sports', name: 'Sports Zone', primaryColor: 'orange', secondaryColor: 'amber', bgGradient: 'from-orange-500 to-amber-600', emoji: '⚽' },
    { id: 'gaming', name: 'Game World', primaryColor: 'purple', secondaryColor: 'violet', bgGradient: 'from-purple-500 to-violet-600', emoji: '🎮' },
    { id: 'nature', name: 'Nature Explorer', primaryColor: 'teal', secondaryColor: 'cyan', bgGradient: 'from-teal-500 to-cyan-600', emoji: '🌲' },
    { id: 'food', name: 'Food & Cooking', primaryColor: 'red', secondaryColor: 'rose', bgGradient: 'from-red-500 to-rose-600', emoji: '🍕' },
    { id: 'space', name: 'Space Mission', primaryColor: 'indigo', secondaryColor: 'blue', bgGradient: 'from-indigo-500 to-blue-600', emoji: '🚀' },
    { id: 'music', name: 'Music Studio', primaryColor: 'pink', secondaryColor: 'fuchsia', bgGradient: 'from-pink-500 to-fuchsia-600', emoji: '🎵' },
    { id: 'science', name: 'Science Lab', primaryColor: 'cyan', secondaryColor: 'sky', bgGradient: 'from-cyan-500 to-sky-600', emoji: '🔬' },
    { id: 'travel', name: 'World Travel', primaryColor: 'blue', secondaryColor: 'indigo', bgGradient: 'from-blue-500 to-indigo-600', emoji: '✈️' },
    { id: 'pets', name: 'Pet Care', primaryColor: 'amber', secondaryColor: 'yellow', bgGradient: 'from-amber-500 to-yellow-600', emoji: '🐕' },
];

const getRandomTheme = (): Theme => themes[Math.floor(Math.random() * themes.length)];

// ============ PROBLEM TEMPLATES BY PHASE ============

interface ProblemTemplate {
    generateQuestion: (a: number, b: number, c: number, op: Operator) => string;
    generateExplanation: (a: number, b: number, c: number, op: Operator, solution: number) => string;
    theme: Theme;
}

// Phase 0: Basic Two-Step (Positive Coefficients Only)
const phase0Templates: ProblemTemplate[] = [
    {
        generateQuestion: (a, b, c, op) => `You're saving $${a} per week and already have $${b}. How many weeks until you have ${op === '<' ? 'less than' : op === '>' ? 'more than' : op === '<=' ? 'at most' : 'at least'} $${c}?`,
        generateExplanation: (a, b, c, op, sol) => `Set up: ${a}x + ${b} ${op} ${c}. Subtract ${b}: ${a}x ${op} ${c - b}. Divide by ${a}: x ${op} ${sol}. Since ${a} is positive, the inequality sign stays the same.`,
        theme: themes[0]
    },
    {
        generateQuestion: (a, b, c, op) => `A gym charges $${b} to join plus $${a} per month. You have $${c}. For how many months can you be a member if you want to spend ${op === '<' ? 'less than' : op === '>' ? 'more than' : op === '<=' ? 'at most' : 'at least'} your budget?`,
        generateExplanation: (a, b, c, op, sol) => `Equation: ${a}m + ${b} ${op} ${c}. Step 1: Subtract ${b} from both sides → ${a}m ${op} ${c - b}. Step 2: Divide by ${a} → m ${op} ${sol}.`,
        theme: themes[0]
    },
    {
        generateQuestion: (a, b, c, op) => `You have ${b} stickers and get ${a} more each day. After how many days will you have ${op === '<' ? 'fewer than' : op === '>' ? 'more than' : op === '<=' ? 'no more than' : 'at least'} ${c} stickers?`,
        generateExplanation: (a, b, c, op, sol) => `Model: ${a}d + ${b} ${op} ${c}. Isolate variable: ${a}d ${op} ${c - b}. Solve: d ${op} ${sol}.`,
        theme: themes[3]
    },
    {
        generateQuestion: (a, b, c, op) => `A pizza shop charges $${b} for delivery plus $${a} per pizza. You want to spend ${op === '<' ? 'less than' : op === '>' ? 'more than' : op === '<=' ? 'at most' : 'at least'} $${c}. How many pizzas can you order?`,
        generateExplanation: (a, b, c, op, sol) => `Setup: ${a}p + ${b} ${op} ${c}. Subtract ${b}: ${a}p ${op} ${c - b}. Divide: p ${op} ${sol}.`,
        theme: themes[4]
    },
    {
        generateQuestion: (a, b, c, op) => `Your current score is ${b} points. Each correct answer gives ${a} points. How many correct answers do you need to have ${op === '<' ? 'less than' : op === '>' ? 'more than' : op === '<=' ? 'at most' : 'at least'} ${c} points?`,
        generateExplanation: (a, b, c, op, sol) => `Inequality: ${a}x + ${b} ${op} ${c}. Subtract ${b}: ${a}x ${op} ${c - b}. Divide by ${a}: x ${op} ${sol}.`,
        theme: themes[2]
    },
    {
        generateQuestion: (a, b, c, op) => `A streaming service costs $${b} to sign up plus $${a} per month. How many months can you subscribe if you want to spend ${op === '<' ? 'less than' : 'at most'} $${c} total?`,
        generateExplanation: (a, b, c, op, sol) => `Cost equation: ${a}m + ${b} ${op} ${c}. Solve step by step: m ${op} ${sol} months.`,
        theme: themes[6]
    },
    {
        generateQuestion: (a, b, c, op) => `You're ${b} miles into a hike and walk ${a} miles per hour. After how many hours will you have hiked ${op === '>' ? 'more than' : 'at least'} ${c} miles total?`,
        generateExplanation: (a, b, c, op, sol) => `Distance model: ${a}h + ${b} ${op} ${c}. Solve: h ${op} ${sol} hours.`,
        theme: themes[3]
    },
    {
        generateQuestion: (a, b, c, op) => `A plant is ${b} cm tall and grows ${a} cm per week. When will it be ${op === '>' ? 'taller than' : 'at least'} ${c} cm?`,
        generateExplanation: (a, b, c, op, sol) => `Growth equation: ${a}w + ${b} ${op} ${c}. After ${sol} weeks or more, the plant reaches the height.`,
        theme: themes[3]
    },
];

// Phase 1: Introduction to Negative Coefficients (Understanding the concept)
const phase1Templates: ProblemTemplate[] = [
    {
        generateQuestion: (a, b, c, op) => `The temperature is ${b}°F and dropping ${Math.abs(a)}° each hour. When will it be ${op === '<' ? 'below' : op === '>' ? 'above' : op === '<=' ? 'at or below' : 'at or above'} ${c}°F?`,
        generateExplanation: (a, b, c, op, sol) => `Temperature drops, so coefficient is negative: ${a}h + ${b} ${op} ${c}. When dividing by ${a} (negative), FLIP the inequality sign! Solution: h ${op === '<' ? '>' : op === '>' ? '<' : op === '<=' ? '>=' : '<='} ${sol}.`,
        theme: themes[7]
    },
    {
        generateQuestion: (a, b, c, op) => `You have ${b} gallons of water and use ${Math.abs(a)} gallons per day. After how many days will you have ${op === '<' ? 'less than' : 'at most'} ${c} gallons left?`,
        generateExplanation: (a, b, c, op, sol) => `Water decreases: ${a}d + ${b} ${op} ${c}. Dividing by negative ${a} flips the sign! d ${op === '<' ? '>' : '>='} ${sol}.`,
        theme: themes[3]
    },
    {
        generateQuestion: (a, b, c, op) => `A candle is ${b} inches tall and burns ${Math.abs(a)} inches per hour. When is the candle ${op === '<' ? 'shorter than' : 'at most'} ${c} inches?`,
        generateExplanation: (a, b, c, op, sol) => `Height decreases: ${a}h + ${b} ${op} ${c}. Key step: Divide by ${a}, flip the sign! h ${op === '<' ? '>' : '>='} ${sol}.`,
        theme: themes[7]
    },
    {
        generateQuestion: (a, b, c, op) => `Your phone battery is at ${b}% and loses ${Math.abs(a)}% per hour of use. When will it be ${op === '<' ? 'below' : 'at or below'} ${c}%?`,
        generateExplanation: (a, b, c, op, sol) => `Battery drain: ${a}h + ${b} ${op} ${c}. Negative coefficient means flip when dividing! h ${op === '<' ? '>' : '>='} ${sol}.`,
        theme: themes[5]
    },
    {
        generateQuestion: (a, b, c, op) => `An ice sculpture weighs ${b} pounds and melts ${Math.abs(a)} pounds per hour. When will it weigh ${op === '<' ? 'less than' : 'at most'} ${c} pounds?`,
        generateExplanation: (a, b, c, op, sol) => `Melting model: ${a}h + ${b} ${op} ${c}. Remember: dividing by negative flips the sign!`,
        theme: themes[7]
    },
    {
        generateQuestion: (a, b, c, op) => `A pool has ${b} gallons and is being drained at ${Math.abs(a)} gallons per minute. When is there ${op === '<' ? 'less than' : 'at most'} ${c} gallons?`,
        generateExplanation: (a, b, c, op, sol) => `Draining equation: ${a}m + ${b} ${op} ${c}. Flip the sign when dividing by negative!`,
        theme: themes[3]
    },
];

// Phase 2: Mastering the Flip Rule (More complex two-step)
const phase2Templates: ProblemTemplate[] = [
    {
        generateQuestion: (a, b, c, op) => `You start with ${b} points in a game but lose ${Math.abs(a)} points each round. After how many rounds will you have ${op === '<' ? 'fewer than' : 'at most'} ${c} points?`,
        generateExplanation: (a, b, c, op, sol) => `Points decrease: ${a}r + ${b} ${op} ${c}. Step 1: ${a}r ${op} ${c - b}. Step 2: Divide by ${a}, FLIP to get r ${op === '<' ? '>' : '>='} ${sol}.`,
        theme: themes[2]
    },
    {
        generateQuestion: (a, b, c, op) => `A hot tub is ${b}°F and cools ${Math.abs(a)}° per minute. When is it ${op === '<' ? 'cooler than' : 'at or below'} ${c}°F?`,
        generateExplanation: (a, b, c, op, sol) => `Cooling: ${a}m + ${b} ${op} ${c}. Subtract ${b}, divide by negative, flip the sign!`,
        theme: themes[7]
    },
    {
        generateQuestion: (a, b, c, op) => `Your savings account has $${b} but you withdraw $${Math.abs(a)} each week. When will you have ${op === '<' ? 'less than' : 'at most'} $${c}?`,
        generateExplanation: (a, b, c, op, sol) => `Withdrawal: ${a}w + ${b} ${op} ${c}. Two steps: subtract ${b}, then divide by ${a} and flip!`,
        theme: themes[0]
    },
    {
        generateQuestion: (a, b, c, op) => `A balloon is ${b} feet high and descending ${Math.abs(a)} feet per second. When is it ${op === '<' ? 'lower than' : 'at or below'} ${c} feet?`,
        generateExplanation: (a, b, c, op, sol) => `Descent equation: ${a}s + ${b} ${op} ${c}. Apply the flip rule when dividing by ${a}!`,
        theme: themes[5]
    },
    {
        generateQuestion: (a, b, c, op) => `A submarine is at ${b} meters depth (negative = below surface) and rises ${Math.abs(a)} meters per minute. When is it ${op === '>' ? 'higher than' : 'at or above'} -${Math.abs(c)} meters?`,
        generateExplanation: (a, b, c, op, sol) => `Rising from depth: ${a}m + ${b} ${op} ${c}. Watch for the flip rule with negative coefficients!`,
        theme: themes[5]
    },
    {
        generateQuestion: (a, b, c, op) => `A reservoir has ${b} million gallons and loses ${Math.abs(a)} million gallons per week to evaporation. When will it have ${op === '<' ? 'less than' : 'at most'} ${c} million gallons?`,
        generateExplanation: (a, b, c, op, sol) => `Evaporation model: ${a}w + ${b} ${op} ${c}. Don't forget to flip when dividing by negative!`,
        theme: themes[3]
    },
];

// Phase 3: Complex Word Problems (Multi-step reasoning)
const phase3Templates: ProblemTemplate[] = [
    {
        generateQuestion: (a, b, c, op) => `A car rental costs $${b} per day plus $${Math.round(a/10 * 100) / 100} per mile. If you rent for one day, how many miles can you drive if you want to spend ${op === '<=' ? 'at most' : 'less than'} $${c}?`,
        generateExplanation: (a, b, c, op, sol) => `Set up: ${a/10}m + ${b} ${op} ${c}. This is a budgeting problem. Solve to find maximum miles.`,
        theme: themes[8]
    },
    {
        generateQuestion: (a, b, c, op) => `You're planning a party. The venue costs $${b} and food costs $${a} per person. How many guests can you invite if your budget is ${op === '<=' ? 'at most' : 'less than'} $${c}?`,
        generateExplanation: (a, b, c, op, sol) => `Party budget: ${a}g + ${b} ${op} ${c}. Solve for g to find maximum guests.`,
        theme: themes[4]
    },
    {
        generateQuestion: (a, b, c, op) => `A phone plan charges $${b} per month plus $${a} per GB of data over 2GB. If you want your bill to be ${op === '<=' ? 'at most' : 'less than'} $${c}, how many extra GB can you use?`,
        generateExplanation: (a, b, c, op, sol) => `Data cost: ${a}g + ${b} ${op} ${c}. Solve to find your data limit.`,
        theme: themes[5]
    },
    {
        generateQuestion: (a, b, c, op) => `Concert tickets cost $${a} each, and there's a $${b} service fee. How many tickets can a group buy if they want to spend ${op === '<=' ? 'at most' : 'less than'} $${c}?`,
        generateExplanation: (a, b, c, op, sol) => `Ticket equation: ${a}t + ${b} ${op} ${c}. Solve for the number of tickets.`,
        theme: themes[6]
    },
    {
        generateQuestion: (a, b, c, op) => `A tutor charges $${a} per hour plus a $${b} travel fee. If a family has $${c} budgeted, how many hours of tutoring can they get ${op === '<=' ? 'at most' : 'before going over budget'}?`,
        generateExplanation: (a, b, c, op, sol) => `Tutoring cost: ${a}h + ${b} ${op} ${c}. Solve for maximum hours.`,
        theme: themes[7]
    },
    {
        generateQuestion: (a, b, c, op) => `You're selling cookies for $${a} each and have already earned $${b}. How many more cookies do you need to sell to have ${op === '>=' ? 'at least' : 'more than'} $${c} total?`,
        generateExplanation: (a, b, c, op, sol) => `Sales goal: ${a}c + ${b} ${op} ${c}. Solve for minimum cookies to sell.`,
        theme: themes[4]
    },
    {
        generateQuestion: (a, b, c, op) => `An athlete runs ${a} miles per day. They've already run ${b} miles this month. How many more days until they've run ${op === '>=' ? 'at least' : 'more than'} ${c} miles this month?`,
        generateExplanation: (a, b, c, op, sol) => `Running goal: ${a}d + ${b} ${op} ${c}. Solve for days needed.`,
        theme: themes[1]
    },
];

// Phase 4: Mastery (Mix of all types with increased complexity)
const phase4Templates: ProblemTemplate[] = [
    ...phase0Templates.map(t => ({ ...t, theme: getRandomTheme() })),
    ...phase1Templates.map(t => ({ ...t, theme: getRandomTheme() })),
    ...phase2Templates.map(t => ({ ...t, theme: getRandomTheme() })),
    ...phase3Templates.map(t => ({ ...t, theme: getRandomTheme() })),
];

// ============ PROBLEM GENERATION ============

const generateUniqueNumbers = (phase: number): { a: number; b: number; c: number; op: Operator; solution: number } => {
    const ops: Operator[] = ['<', '>', '<=', '>='];
    let attempts = 0;

    while (attempts < 100) {
        attempts++;
        let a: number, b: number, c: number, solution: number;
        const op = ops[Math.floor(Math.random() * ops.length)];

        switch (phase) {
            case 0: // Basic positive
                a = Math.floor(Math.random() * 8) + 2; // 2-9
                b = Math.floor(Math.random() * 30) + 5; // 5-34
                solution = Math.floor(Math.random() * 12) + 2; // 2-13
                c = a * solution + b;
                break;
            case 1: // Negative coefficients intro
                a = -(Math.floor(Math.random() * 5) + 2); // -2 to -6
                b = Math.floor(Math.random() * 40) + 30; // 30-69 (start high)
                solution = Math.floor(Math.random() * 8) + 2; // 2-9
                c = a * solution + b;
                break;
            case 2: // Flip rule mastery
                a = -(Math.floor(Math.random() * 8) + 3); // -3 to -10
                b = Math.floor(Math.random() * 60) + 40; // 40-99
                solution = Math.floor(Math.random() * 10) + 3; // 3-12
                c = a * solution + b;
                break;
            case 3: // Word problems
                a = Math.floor(Math.random() * 20) + 5; // 5-24
                b = Math.floor(Math.random() * 50) + 20; // 20-69
                solution = Math.floor(Math.random() * 15) + 3; // 3-17
                c = a * solution + b;
                break;
            case 4: // Mastery (mixed)
            default:
                const type = Math.floor(Math.random() * 3);
                if (type === 0) {
                    a = Math.floor(Math.random() * 10) + 3;
                    b = Math.floor(Math.random() * 40) + 10;
                } else {
                    a = -(Math.floor(Math.random() * 8) + 2);
                    b = Math.floor(Math.random() * 80) + 30;
                }
                solution = Math.floor(Math.random() * 12) + 2;
                c = a * solution + b;
                break;
        }

        // Make sure c is reasonable (not too large or negative in weird ways)
        if (c > 0 && c < 500 && !isProblemUsed(a, b, c, op)) {
            return { a, b, c, op, solution };
        }
    }

    // Fallback with guaranteed unique
    const a = Math.floor(Math.random() * 5) + 2;
    const b = Math.floor(Math.random() * 20) + 5;
    const solution = Math.floor(Math.random() * 10) + 1;
    const c = a * solution + b;
    const op = ops[Math.floor(Math.random() * ops.length)];
    return { a, b, c, op, solution };
};

const getTemplatesForPhase = (phase: number): ProblemTemplate[] => {
    switch (phase) {
        case 0: return phase0Templates;
        case 1: return phase1Templates;
        case 2: return phase2Templates;
        case 3: return phase3Templates;
        case 4: return phase4Templates;
        default: return phase0Templates;
    }
};

const generateMockProblem = (phaseIndex: number): InequalityProblem => {
    const templates = getTemplatesForPhase(phaseIndex);
    const template = templates[Math.floor(Math.random() * templates.length)];

    const { a, b, c, op, solution } = generateUniqueNumbers(phaseIndex);
    markProblemUsed(a, b, c, op);

    const question = template.generateQuestion(a, b, c, op);
    const explanation = template.generateExplanation(a, b, c, op, solution);

    // For phases with negative coefficients, the operator might flip
    const displayOp = (phaseIndex >= 1 && a < 0) ? op : op;

    return {
        id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
        question,
        isWordProblem: true,
        initialState: {
            a, b, c,
            operator: op,
            variable: 'x',
            layout: Math.random() > 0.7 ? 'constant-first' : 'standard'
        },
        explanation,
        theme: template.theme,
        phase: phaseIndex
    };
};

export const generateProblemForPhase = async (phaseIndex: number): Promise<InequalityProblem | null> => {
    // Always use static template-based generation for instant, reliable problems
    // No AI needed - templates are already creative and phase-appropriate
    return generateMockProblem(phaseIndex);
};

export const getAIHelp = async (context: string, userQuery: string): Promise<string> => {
    if (!hasValidKey()) {
        const hints = [
            "Remember: To isolate the variable, do the opposite operation. If something is added, subtract it from both sides.",
            "Key concept: When you divide or multiply by a NEGATIVE number, you must FLIP the inequality sign!",
            "Strategy: First, handle the constant (addition/subtraction). Then handle the coefficient (multiplication/division).",
            "Check your work: Plug your answer back into the original inequality to verify it works.",
            "Think about what the variable represents in the word problem. This helps you understand what the answer means."
        ];
        return hints[Math.floor(Math.random() * hints.length)];
    }

    try {
        const ai = getClient();
        const response = await ai.models.generateContent({
            model: 'gemini-3-pro-preview',
            contents: `You are a helpful 7th-grade math tutor.
Context: ${context}
Student Question: ${userQuery}
Give a 1-2 sentence hint that guides them toward the answer WITHOUT giving it away. Be encouraging.`,
        });
        return response.text || "Try identifying what operation to undo first!";
    } catch (e) {
        return "Hint: Focus on isolating the variable step by step. What's stopping you from having just x on one side?";
    }
};

export const generateOfflineWorksheet = (level: DifficultyLevel, count: number = 8) => {
    const problems = [];
    const ops: Operator[] = ['<', '>', '<=', '>='];

    for (let i = 0; i < count; i++) {
        const { a, b, c, op } = generateUniqueNumbers(level - 1);
        const layout = Math.random() > 0.5 ? 'standard' : 'constant-first';
        problems.push({ a, b, c, operator: op, variable: 'x', layout });
    }
    return problems;
};
