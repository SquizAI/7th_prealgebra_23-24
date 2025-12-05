import { GoogleGenAI } from "@google/genai";
import { SquareEquationProblem, DifficultyLevel, PERFECT_SQUARES, PERFECT_CUBES, Theme, EquationType } from "../types";

const hasValidKey = () => {
    const key = process.env.API_KEY;
    return key && key.length > 10 && key.startsWith('AIza') && key !== 'undefined';
};

const getClient = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

// ============ PROBLEM TRACKING ============
const usedProblemKeys = new Set<string>();

const markProblemUsed = (p: number, phase: number, type: EquationType = 'square') => {
    usedProblemKeys.add(`${type}_${phase}_${p}`);
};

const isProblemUsed = (p: number, phase: number, type: EquationType = 'square'): boolean => {
    return usedProblemKeys.has(`${type}_${phase}_${p}`);
};

export const resetUsedProblems = () => {
    usedProblemKeys.clear();
};

// Positive perfect cubes for phases that use them
const POSITIVE_CUBES = [1, 8, 27, 64, 125];

// ============ THEME VARIETY ============
const themes: Theme[] = [
    { id: 'space', name: 'Space Explorer', primaryColor: 'indigo', secondaryColor: 'purple', bgGradient: 'from-indigo-600 to-purple-700', emoji: '🚀' },
    { id: 'nature', name: 'Nature Quest', primaryColor: 'green', secondaryColor: 'emerald', bgGradient: 'from-green-500 to-emerald-600', emoji: '🌲' },
    { id: 'ocean', name: 'Ocean Deep', primaryColor: 'blue', secondaryColor: 'cyan', bgGradient: 'from-blue-500 to-cyan-600', emoji: '🌊' },
    { id: 'fire', name: 'Fire Challenge', primaryColor: 'orange', secondaryColor: 'red', bgGradient: 'from-orange-500 to-red-600', emoji: '🔥' },
    { id: 'crystal', name: 'Crystal Cave', primaryColor: 'violet', secondaryColor: 'fuchsia', bgGradient: 'from-violet-500 to-fuchsia-600', emoji: '💎' },
    { id: 'tech', name: 'Tech Lab', primaryColor: 'slate', secondaryColor: 'zinc', bgGradient: 'from-slate-600 to-zinc-700', emoji: '🤖' },
    { id: 'music', name: 'Sound Wave', primaryColor: 'pink', secondaryColor: 'rose', bgGradient: 'from-pink-500 to-rose-600', emoji: '🎵' },
    { id: 'sports', name: 'Champion Zone', primaryColor: 'amber', secondaryColor: 'yellow', bgGradient: 'from-amber-500 to-yellow-500', emoji: '🏆' },
];

const getRandomTheme = (): Theme => themes[Math.floor(Math.random() * themes.length)];

// ============ PROBLEM GENERATION HELPERS ============

const getUniquePerfectSquare = (phaseIndex: number): number => {
    let maxIndex: number;
    switch (phaseIndex) {
        case 0: maxIndex = 5; break;  // 1-25
        case 1: maxIndex = 7; break;  // 1-49
        case 2: maxIndex = 10; break; // 1-100
        case 3: maxIndex = 12; break; // 1-144
        default: maxIndex = PERFECT_SQUARES.length; // 1-225
    }

    let attempts = 0;
    while (attempts < 50) {
        const index = Math.floor(Math.random() * maxIndex);
        const p = PERFECT_SQUARES[index];
        if (!isProblemUsed(p, phaseIndex)) {
            return p;
        }
        attempts++;
    }

    // Clear and return any value
    usedProblemKeys.clear();
    return PERFECT_SQUARES[Math.floor(Math.random() * maxIndex)];
};

// ============ CREATIVE PROBLEM TEMPLATES ============

interface ProblemTemplate {
    generateQuestion: (p: number, root: number) => string;
    generateExplanation: (p: number, root: number) => string;
    requiresBothRoots: boolean;
    theme: Theme;
}

// Phase 0: Discovery & Exploration (Make them CURIOUS about square roots)
const phase0Templates: ProblemTemplate[] = [
    {
        generateQuestion: (p, root) => `🔍 MYSTERY NUMBER: I'm thinking of a number. When I multiply it by itself, I get ${p}. What could my number be? (Hint: There might be more than one answer!)`,
        generateExplanation: (p, root) => `The mystery number is ${root} because ${root} × ${root} = ${p}. But wait! (-${root}) × (-${root}) = ${p} too! Two solutions: +${root} and -${root}.`,
        requiresBothRoots: true,
        theme: themes[4]
    },
    {
        generateQuestion: (p, root) => `🎮 GAME CHALLENGE: In a video game, your power level is calculated by squaring a number. If your power level is ${p}, what base number(s) could give you this power?`,
        generateExplanation: (p, root) => `x² = ${p} means x = ±${root}. Both ${root} and -${root} would give you power level ${p} when squared!`,
        requiresBothRoots: true,
        theme: themes[5]
    },
    {
        generateQuestion: (p, root) => `🧩 PUZZLE: Fill in the blank: ___ × ___ = ${p}, where both blanks have the SAME number. Can you find TWO different answers?`,
        generateExplanation: (p, root) => `${root} × ${root} = ${p} ✓ and (-${root}) × (-${root}) = ${p} ✓. Two answers: ${root} and -${root}!`,
        requiresBothRoots: true,
        theme: themes[4]
    },
    {
        generateQuestion: (p, root) => `🎯 TARGET PRACTICE: Your target number is ${p}. You must hit it by squaring a number. What number(s) will hit the target?`,
        generateExplanation: (p, root) => `To hit ${p} by squaring: x² = ${p}. Solutions: x = ${root} or x = -${root}. Both arrows hit the target!`,
        requiresBothRoots: true,
        theme: themes[7]
    },
    {
        generateQuestion: (p, root) => `🔬 SCIENCE EXPERIMENT: In your lab, ${root}² = ${p}. But your classmate says there's ANOTHER number that also squares to ${p}. Are they right? What is it?`,
        generateExplanation: (p, root) => `Yes! While ${root}² = ${p}, also (-${root})² = ${p}. Negative times negative equals positive!`,
        requiresBothRoots: true,
        theme: themes[5]
    },
];

// Phase 1: Pattern Recognition (Connect to perfect squares)
const phase1Templates: ProblemTemplate[] = [
    {
        generateQuestion: (p, root) => `📊 PATTERN HUNTER: Look at this sequence: 1, 4, 9, 16, 25, 36, 49... The number ${p} is in this pattern! What position is it, and what are both solutions to x² = ${p}?`,
        generateExplanation: (p, root) => `${p} is ${root}² (the ${root}th perfect square). Solutions to x² = ${p}: x = +${root} and x = -${root}.`,
        requiresBothRoots: true,
        theme: themes[0]
    },
    {
        generateQuestion: (p, root) => `🧠 BRAIN TEASER: Quick! What times itself equals ${p}? Now think: is there a NEGATIVE number that also works?`,
        generateExplanation: (p, root) => `${root} × ${root} = ${p} ✓. And (-${root}) × (-${root}) = ${p} ✓ because negative × negative = positive!`,
        requiresBothRoots: true,
        theme: themes[4]
    },
    {
        generateQuestion: (p, root) => `⚡ SPEED ROUND: Solve x² = ${p}. Remember: equations with x² always have TWO solutions!`,
        generateExplanation: (p, root) => `x² = ${p} → x = ±√${p} = ±${root}. Always use ± for square root equations!`,
        requiresBothRoots: true,
        theme: themes[3]
    },
    {
        generateQuestion: (p, root) => `🎪 MAGIC TRICK: A magician squares a number and gets ${p}. The audience guesses ${root}. But the magician reveals there's a SECRET second answer. What is it?`,
        generateExplanation: (p, root) => `The secret answer is -${root}! Because (-${root})² = ${p} just like ${root}² = ${p}.`,
        requiresBothRoots: true,
        theme: themes[6]
    },
    {
        generateQuestion: (p, root) => `🔢 CODE BREAKER: The secret code uses x² = ${p}. To unlock the door, you need BOTH possible values of x. What are they?`,
        generateExplanation: (p, root) => `Both codes are needed: x = ${root} and x = -${root}. Together they unlock the door!`,
        requiresBothRoots: true,
        theme: themes[5]
    },
];

// Phase 2: Critical Thinking (Error analysis & reasoning)
const phase2Templates: ProblemTemplate[] = [
    {
        generateQuestion: (p, root) => `❌ ERROR ALERT: A student solved x² = ${p} and wrote "x = ${root}" as their final answer. Their teacher marked it INCOMPLETE. Why? What's the complete answer?`,
        generateExplanation: (p, root) => `The student forgot the negative solution! Complete answer: x = ±${root} (both +${root} and -${root}).`,
        requiresBothRoots: true,
        theme: themes[3]
    },
    {
        generateQuestion: (p, root) => `🤔 THINK DEEPER: Alex claims x² = ${p} has only ONE answer. Jordan says it has TWO. Sam says it has INFINITE answers. Who's right? Prove it!`,
        generateExplanation: (p, root) => `Jordan is right! x² = ${p} has exactly TWO solutions: x = ${root} and x = -${root}. No more, no less!`,
        requiresBothRoots: true,
        theme: themes[0]
    },
    {
        generateQuestion: (p, root) => `✅ VERIFY IT: Check if BOTH x = ${root} AND x = -${root} are solutions to x² = ${p}. Show your work for each!`,
        generateExplanation: (p, root) => `Check 1: (${root})² = ${root} × ${root} = ${p} ✓. Check 2: (-${root})² = (-${root}) × (-${root}) = ${p} ✓. Both verified!`,
        requiresBothRoots: true,
        theme: themes[5]
    },
    {
        generateQuestion: (p, root) => `💭 EXPLAIN WHY: Your friend asks "Why does x² = ${p} have TWO answers?" Write an explanation using the fact that negative × negative = positive.`,
        generateExplanation: (p, root) => `When we square ${root}, we get ${p}. When we square -${root}, the two negatives cancel (- × - = +), so we also get ${p}!`,
        requiresBothRoots: true,
        theme: themes[4]
    },
    {
        generateQuestion: (p, root) => `🔄 REVERSE ENGINEERING: If x = -${root} is one solution to x² = ?, what's the other solution and what is the value on the right side?`,
        generateExplanation: (p, root) => `If x = -${root}, then x² = (-${root})² = ${p}. The other solution is x = +${root}. Equation: x² = ${p}.`,
        requiresBothRoots: true,
        theme: themes[5]
    },
];

// Phase 3: Real-World Applications (Context matters!)
const phase3Templates: ProblemTemplate[] = [
    {
        generateQuestion: (p, root) => `🏠 ARCHITECT CHALLENGE: You're designing a square room with an area of ${p} square feet. What should each wall's length be? (Note: Walls can't be negative length!)`,
        generateExplanation: (p, root) => `Area = side². So side² = ${p}, meaning side = √${p} = ${root} feet. We use only the positive solution for real measurements.`,
        requiresBothRoots: false,
        theme: themes[1]
    },
    {
        generateQuestion: (p, root) => `🎨 ART PROJECT: You have ${p} square tiles to arrange in a perfect square mosaic. How many tiles go on each side?`,
        generateExplanation: (p, root) => `For a square: side × side = ${p}. So side = ${root} tiles. (You can't have negative tiles, so we use the positive root!)`,
        requiresBothRoots: false,
        theme: themes[4]
    },
    {
        generateQuestion: (p, root) => `📱 SCREEN SIZE: A square phone screen has an area of ${p} square centimeters. What's the length of each side? Why do we only use ONE answer here?`,
        generateExplanation: (p, root) => `Side = √${p} = ${root} cm. We only use +${root} because physical length must be positive—you can't have a -${root} cm screen!`,
        requiresBothRoots: false,
        theme: themes[5]
    },
    {
        generateQuestion: (p, root) => `🌱 GARDEN DESIGN: You want a square garden with area ${p} square meters. How long is each side? How much fencing do you need for all 4 sides?`,
        generateExplanation: (p, root) => `Each side = √${p} = ${root} m. Total fencing = 4 × ${root} = ${4 * root} meters. (Real measurements use positive values!)`,
        requiresBothRoots: false,
        theme: themes[1]
    },
    {
        generateQuestion: (p, root) => `🏀 BASKETBALL COURT: A square practice area has ${p} square feet. The coach needs to mark the sidelines. How long is each side?`,
        generateExplanation: (p, root) => `Side² = ${p}, so side = ${root} feet. Each sideline is ${root} feet long. (Positive root only for real distances!)`,
        requiresBothRoots: false,
        theme: themes[7]
    },
    {
        generateQuestion: (p, root) => `🖼️ FRAME IT: A square photo frame surrounds ${p} square inches of picture. What's the dimension of one side of the frame?`,
        generateExplanation: (p, root) => `Picture area = side². Side = √${p} = ${root} inches. Frame size: ${root}" × ${root}".`,
        requiresBothRoots: false,
        theme: themes[6]
    },
];

// Phase 4: Mastery Challenge (Mix everything + advanced reasoning including CUBES)
const phase4Templates: ProblemTemplate[] = [
    {
        generateQuestion: (p, root) => `🏆 CHAMPIONSHIP ROUND: Solve x² = ${p}. List BOTH solutions, verify each one, AND explain when you'd use only the positive solution.`,
        generateExplanation: (p, root) => `Solutions: x = ±${root}. Verify: ${root}² = ${p} ✓, (-${root})² = ${p} ✓. Use only +${root} for physical measurements (length, area, distance).`,
        requiresBothRoots: true,
        theme: themes[7]
    },
    {
        generateQuestion: (p, root) => `🧪 LAB REPORT: A scientist writes x² - ${p} = 0. Rearrange this equation and solve for all values of x. Show your reasoning!`,
        generateExplanation: (p, root) => `Rearrange: x² = ${p}. Take square root: x = ±√${p} = ±${root}. Both x = ${root} and x = -${root} make the equation true.`,
        requiresBothRoots: true,
        theme: themes[5]
    },
    {
        generateQuestion: (p, root) => `🎯 ACCURACY TEST: Which is the COMPLETE solution set for x² = ${p}? A) x = ${root} only  B) x = -${root} only  C) x = ±${root}  D) No solution. Explain your choice!`,
        generateExplanation: (p, root) => `Answer: C) x = ±${root}. Both positive and negative roots are solutions because both square to give ${p}.`,
        requiresBothRoots: true,
        theme: themes[0]
    },
    {
        generateQuestion: (p, root) => `🔮 PREDICTION: If I tell you one solution to x² = ${p} is x = ${root}, can you immediately know the other solution? What is it and why?`,
        generateExplanation: (p, root) => `Yes! The other solution is x = -${root}. For x² = p, solutions always come in pairs: +√p and -√p.`,
        requiresBothRoots: true,
        theme: themes[4]
    },
    {
        generateQuestion: (p, root) => `📝 TEACH IT: Imagine you're the teacher. A student asks: "Why does x² = ${p} have two answers but a square room can only have one side length?" How do you explain?`,
        generateExplanation: (p, root) => `The equation x² = ${p} has mathematical solutions x = ±${root}. But real-world length must be positive, so we only use +${root} for physical measurements.`,
        requiresBothRoots: true,
        theme: themes[0]
    },
    {
        generateQuestion: (p, root) => `⚔️ BOSS BATTLE: Solve x² = ${p}. To defeat the boss, you need: (1) Both solutions, (2) Verification of each, (3) A real-world example using only one solution.`,
        generateExplanation: (p, root) => `(1) x = ${root} and x = -${root}. (2) ${root}² = ${p} ✓, (-${root})² = ${p} ✓. (3) A square with area ${p} has sides of ${root} (positive only for real length).`,
        requiresBothRoots: true,
        theme: themes[3]
    },
];

// ============ CUBE EQUATION TEMPLATES ============
// These are for x³ = q problems (have only ONE real solution)

interface CubeProblemTemplate {
    generateQuestion: (q: number, root: number) => string;
    generateExplanation: (q: number, root: number) => string;
    theme: Theme;
}

const cubeTemplates: CubeProblemTemplate[] = [
    {
        generateQuestion: (q, root) => `🧊 CUBE MYSTERY: A cube has volume ${q} cubic units. What is the length of each edge? Solve x³ = ${q}.`,
        generateExplanation: (q, root) => `x³ = ${q} → x = ∛${q} = ${root}. Unlike squares, cubes have only ONE real solution because ${root} × ${root} × ${root} = ${q}.`,
        theme: themes[4]
    },
    {
        generateQuestion: (q, root) => `🎲 DICE PROBLEM: A giant dice has volume ${q} cubic centimeters. What's the length of one side? Remember: x³ = ${q} has only ONE answer!`,
        generateExplanation: (q, root) => `Side = ∛${q} = ${root} cm. Cube roots are different from square roots—there's only one real solution!`,
        theme: themes[7]
    },
    {
        generateQuestion: (q, root) => `📦 SHIPPING BOX: A cubic box holds ${q} cubic inches. The shipping label needs the edge length. Solve x³ = ${q}.`,
        generateExplanation: (q, root) => `Edge = ∛${q} = ${root} inches. The cube root of ${q} is ${root} because ${root}³ = ${q}.`,
        theme: themes[5]
    },
    {
        generateQuestion: (q, root) => `🔬 COMPARE & CONTRAST: How is solving x³ = ${q} DIFFERENT from solving x² = ${Math.abs(root) * Math.abs(root)}? Solve x³ = ${q}.`,
        generateExplanation: (q, root) => `x³ = ${q} has ONE solution: x = ${root}. But x² = ${root * root} would have TWO solutions (±${Math.abs(root)}). Cubing preserves the sign, squaring doesn't!`,
        theme: themes[0]
    },
    {
        generateQuestion: (q, root) => `⚡ QUICK CUBE: What number, when cubed, equals ${q}? Think: ___ × ___ × ___ = ${q}`,
        generateExplanation: (q, root) => `${root} × ${root} × ${root} = ${q}. So x = ${root} is the only solution to x³ = ${q}.`,
        theme: themes[3]
    },
];

// Negative cube templates (x³ = negative number)
const negativeCubeTemplates: CubeProblemTemplate[] = [
    {
        generateQuestion: (q, root) => `🌡️ TEMPERATURE PUZZLE: A value cubed equals ${q}. What's the original value? Remember: negative cubed stays negative!`,
        generateExplanation: (q, root) => `x³ = ${q} → x = ∛${q} = ${root}. Since (${root})³ = ${root} × ${root} × ${root} = ${q} ✓`,
        theme: themes[2]
    },
    {
        generateQuestion: (q, root) => `🧠 BRAIN BENDER: Can a NEGATIVE number be the answer to x³ = ${q}? Solve it!`,
        generateExplanation: (q, root) => `Yes! x = ${root} because (${root})³ = ${q}. Unlike squares, cubes CAN be negative!`,
        theme: themes[4]
    },
    {
        generateQuestion: (q, root) => `🔄 NEGATIVE CUBES: Solve x³ = ${q}. Hint: Think about what happens when you cube a negative number.`,
        generateExplanation: (q, root) => `Negative × negative × negative = negative. So (${root})³ = ${q}. Answer: x = ${root}.`,
        theme: themes[3]
    },
];

// ============ PROBLEM GENERATION ============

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

// Generate a cube equation problem
const generateCubeProblem = (phaseIndex: number, allowNegative: boolean = false): SquareEquationProblem => {
    // Select cube value
    let q: number;
    let root: number;

    if (allowNegative && Math.random() > 0.5) {
        // Negative cube (-125, -64, -27, -8, -1)
        const negativeCubes = [-1, -8, -27, -64, -125];
        q = negativeCubes[Math.floor(Math.random() * negativeCubes.length)];
        root = Math.round(Math.cbrt(q));
        const template = negativeCubeTemplates[Math.floor(Math.random() * negativeCubeTemplates.length)];

        markProblemUsed(q, phaseIndex, 'cube');

        return {
            id: Date.now().toString() + Math.random().toString(36).substring(2, 11),
            question: template.generateQuestion(q, root),
            isWordProblem: true,
            initialState: {
                p: q,
                equationType: 'cube',
                variable: 'x'
            },
            positiveRoot: root,  // For cubes, there's only one root
            negativeRoot: root,  // Same value (cubes have only one real solution)
            explanation: template.generateExplanation(q, root),
            theme: template.theme,
            phase: phaseIndex
        };
    } else {
        // Positive cube (1, 8, 27, 64, 125)
        q = POSITIVE_CUBES[Math.floor(Math.random() * POSITIVE_CUBES.length)];
        root = Math.round(Math.cbrt(q));
        const template = cubeTemplates[Math.floor(Math.random() * cubeTemplates.length)];

        markProblemUsed(q, phaseIndex, 'cube');

        return {
            id: Date.now().toString() + Math.random().toString(36).substring(2, 11),
            question: template.generateQuestion(q, root),
            isWordProblem: true,
            initialState: {
                p: q,
                equationType: 'cube',
                variable: 'x'
            },
            positiveRoot: root,
            negativeRoot: root,  // Cubes have only one real solution
            explanation: template.generateExplanation(q, root),
            theme: template.theme,
            phase: phaseIndex
        };
    }
};

const generateMockProblem = (phaseIndex: number): SquareEquationProblem => {
    // For phases 3 and 4, mix in cube problems (30% chance)
    if (phaseIndex >= 3 && Math.random() < 0.3) {
        return generateCubeProblem(phaseIndex, phaseIndex === 4);
    }

    const templates = getTemplatesForPhase(phaseIndex);
    const template = templates[Math.floor(Math.random() * templates.length)];

    const p = getUniquePerfectSquare(phaseIndex);
    const root = Math.sqrt(p);

    markProblemUsed(p, phaseIndex);

    const question = template.generateQuestion(p, root);
    const explanation = template.generateExplanation(p, root);

    return {
        id: Date.now().toString() + Math.random().toString(36).substring(2, 11),
        question,
        isWordProblem: phaseIndex === 3,
        initialState: {
            p,
            equationType: 'square',
            variable: 'x'
        },
        positiveRoot: root,
        negativeRoot: -root,
        explanation,
        theme: template.theme,
        phase: phaseIndex
    };
};

export const generateSquareEquationProblem = async (phaseIndex: number): Promise<SquareEquationProblem | null> => {
    // Always use static template-based generation for instant, reliable problems
    // No AI needed - templates are already creative and phase-appropriate
    return generateMockProblem(phaseIndex);
};

export const getSquareEquationHelp = async (context: string, userQuery: string): Promise<string> => {
    if (!hasValidKey()) {
        const hints = [
            "💡 Remember: x² = p ALWAYS has TWO solutions: positive AND negative!",
            "🔢 Think: What number times itself gives you that value? Now flip the sign for the second answer!",
            "⚡ Quick tip: Find √p, then write ±√p for your complete answer.",
            "🎯 For real-world problems (length, area): Only the positive solution makes sense!",
            "🧠 Check yourself: Square both of your answers. Do they both give you the original number?"
        ];
        return hints[Math.floor(Math.random() * hints.length)];
    }

    try {
        const ai = getClient();
        const response = await ai.models.generateContent({
            model: 'gemini-3-pro-preview',
            contents: `You are an encouraging 7th-grade math tutor helping with x² = p equations.
Context: ${context}
Student Question: ${userQuery}
Give a 1-2 sentence hint. Be friendly and use an emoji. Don't give the answer directly!`,
        });
        return response.text || "🤔 Think about what number times itself gives you that result!";
    } catch (e) {
        return "💪 You've got this! Remember: square root equations have TWO answers!";
    }
};

// Worksheet problem type with question text
export interface WorksheetProblem {
    p: number;
    positiveRoot: number;
    negativeRoot: number;
    equationType: 'square' | 'cube';
    variable: string;
    question: string;
    explanation: string;
    requiresBothRoots: boolean;
}

export const generateSquareEquationWorksheet = (level: DifficultyLevel, count: number = 8): WorksheetProblem[] => {
    const problems: WorksheetProblem[] = [];

    // Phase (level) determines template pool and difficulty
    const phaseIndex = level - 1; // Convert 1-based level to 0-based phase

    let maxIndex: number;
    switch (level) {
        case 1: maxIndex = 5; break;  // 1-25
        case 2: maxIndex = 7; break;  // 1-49
        case 3: maxIndex = 10; break; // 1-100
        case 4: maxIndex = 12; break; // 1-144
        default: maxIndex = PERFECT_SQUARES.length;
    }

    const usedInWorksheet = new Set<number>();
    const usedTemplateIndices = new Set<number>();

    // Get templates for this phase
    const templates = getTemplatesForPhase(phaseIndex);

    for (let i = 0; i < count; i++) {
        // For phases 4-5 (levels 4-5), mix in cube problems (25% chance after first 4 problems)
        const shouldBeCube = level >= 4 && i >= 4 && Math.random() < 0.4;

        if (shouldBeCube) {
            // Generate a cube problem
            const isNegative = level === 5 && Math.random() < 0.3;
            const cubeValues = isNegative ? [-1, -8, -27, -64, -125] : POSITIVE_CUBES;
            const q = cubeValues[Math.floor(Math.random() * cubeValues.length)];
            const root = Math.round(Math.cbrt(q));

            const cubeTemplatePool = isNegative ? negativeCubeTemplates : cubeTemplates;
            const template = cubeTemplatePool[Math.floor(Math.random() * cubeTemplatePool.length)];

            problems.push({
                p: q,
                positiveRoot: root,
                negativeRoot: root, // Cubes have one real solution
                equationType: 'cube',
                variable: 'x',
                question: template.generateQuestion(q, root),
                explanation: template.generateExplanation(q, root),
                requiresBothRoots: false
            });
        } else {
            // Generate a square problem with creative template
            let p: number;
            let attempts = 0;
            do {
                p = PERFECT_SQUARES[Math.floor(Math.random() * maxIndex)];
                attempts++;
            } while (usedInWorksheet.has(p) && attempts < 20);

            usedInWorksheet.add(p);
            const root = Math.sqrt(p);

            // Get a template, try to avoid repeating
            let templateIndex: number;
            attempts = 0;
            do {
                templateIndex = Math.floor(Math.random() * templates.length);
                attempts++;
            } while (usedTemplateIndices.has(templateIndex) && attempts < 10);

            // If we've used all templates, clear and reuse
            if (usedTemplateIndices.size >= templates.length) {
                usedTemplateIndices.clear();
            }
            usedTemplateIndices.add(templateIndex);

            const template = templates[templateIndex];

            problems.push({
                p,
                positiveRoot: root,
                negativeRoot: -root,
                equationType: 'square',
                variable: 'x',
                question: template.generateQuestion(p, root),
                explanation: template.generateExplanation(p, root),
                requiresBothRoots: template.requiresBothRoots
            });
        }
    }

    return problems;
};
