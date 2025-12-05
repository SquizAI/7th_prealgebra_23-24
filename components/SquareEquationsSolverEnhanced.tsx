
import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { SquareEquationProblem } from '../types';
import { CheckCircle, Lightbulb, Sparkles, ArrowRight, Zap, Target, TrendingUp, X, AlertCircle, Trophy, Star, Flame, Eye, Play } from 'lucide-react';
import { SquareVisualizer } from './SquareVisualizer';
import { CubeVisualizer } from './CubeVisualizer';
import { ParabolaGraph } from './ParabolaGraph';
import { NumberLinePlotter } from './NumberLinePlotter';

interface SquareEquationsSolverEnhancedProps {
    problem: SquareEquationProblem;
    onComplete: (mistakes: number, hintsUsed: number) => void;
    phaseIndex: number;
    onShowVisualization?: () => void;
}

type SolveStep = 'discover' | 'extractEquation' | 'enterAnswer' | 'verify' | 'graph' | 'complete';

// Progressive difficulty settings per phase
const getDifficultySettings = (phase: number) => {
    switch (phase) {
        case 1: // Phase 1: Intro - Show equation, more guidance
            return {
                showDiscoveryMode: true,
                showEquationDirectly: true, // Don't require extraction in phase 1
                showPerfectSquareReminder: true,
                showNegativeReminder: true,
                bonusMultiplier: 1.0,
                requireGraphing: false,
            };
        case 2: // Phase 2: Building skills - Start requiring equation extraction
            return {
                showDiscoveryMode: true,
                showEquationDirectly: false, // Must extract equation from word problem
                showPerfectSquareReminder: true,
                showNegativeReminder: true,
                bonusMultiplier: 1.2,
                requireGraphing: true,
            };
        case 3: // Phase 3: Getting harder
            return {
                showDiscoveryMode: false,
                showEquationDirectly: false, // Must extract equation
                showPerfectSquareReminder: false,
                showNegativeReminder: true,
                bonusMultiplier: 1.5,
                requireGraphing: true,
            };
        case 4: // Phase 4: Challenge mode
            return {
                showDiscoveryMode: false,
                showEquationDirectly: false, // Must extract equation
                showPerfectSquareReminder: false,
                showNegativeReminder: false,
                bonusMultiplier: 2.0,
                requireGraphing: true,
            };
        case 5: // Phase 5: Mastery
            return {
                showDiscoveryMode: false,
                showEquationDirectly: false, // Must extract equation
                showPerfectSquareReminder: false,
                showNegativeReminder: false,
                bonusMultiplier: 2.5,
                requireGraphing: true,
            };
        default:
            return {
                showDiscoveryMode: true,
                showEquationDirectly: true,
                showPerfectSquareReminder: true,
                showNegativeReminder: true,
                bonusMultiplier: 1.0,
                requireGraphing: false,
            };
    }
};

export const SquareEquationsSolverEnhanced: React.FC<SquareEquationsSolverEnhancedProps> = ({
    problem,
    onComplete,
    phaseIndex
}) => {
    const [currentStep, setCurrentStep] = useState<SolveStep>('discover');
    const [mistakes, setMistakes] = useState(0);
    const [hintsUsed, setHintsUsed] = useState(0);
    const [showHint, setShowHint] = useState(false);
    const [showCelebration, setShowCelebration] = useState(false);
    const [shakeWrong, setShakeWrong] = useState(false);
    const [startTime] = useState(Date.now());
    const [showVisualization, setShowVisualization] = useState(false);
    const [visualizationType, setVisualizationType] = useState<'square' | 'parabola' | null>(null);

    // Typed answer inputs
    const [positiveAnswer, setPositiveAnswer] = useState('');
    const [negativeAnswer, setNegativeAnswer] = useState('');
    const [cubeAnswer, setCubeAnswer] = useState('');
    const [showAnswerFeedback, setShowAnswerFeedback] = useState<'correct' | 'incorrect' | null>(null);
    const [feedbackMessage, setFeedbackMessage] = useState('');

    // Verification inputs
    const [verifyPositive, setVerifyPositive] = useState('');
    const [verifyNegative, setVerifyNegative] = useState('');
    const [verifyCube, setVerifyCube] = useState('');
    const [positiveVerified, setPositiveVerified] = useState(false);
    const [negativeVerified, setNegativeVerified] = useState(false);

    // Equation extraction inputs (new learning friction!)
    const [extractedP, setExtractedP] = useState('');
    const [extractedType, setExtractedType] = useState<'square' | 'cube' | ''>('');
    const [equationExtracted, setEquationExtracted] = useState(false);

    const inputRef = useRef<HTMLInputElement>(null);

    const p = problem.initialState.p;
    const correctRoot = problem.positiveRoot;
    const isCubeEquation = problem.initialState.equationType === 'cube';
    const hasTwoSolutions = !isCubeEquation;

    // Get difficulty settings for current phase
    const difficulty = getDifficultySettings(phaseIndex + 1);

    // Determine starting step based on phase difficulty
    useEffect(() => {
        if (!difficulty.showDiscoveryMode) {
            // Phases 3+ skip discovery, go directly to equation extraction (if required)
            if (!difficulty.showEquationDirectly) {
                setCurrentStep('extractEquation');
            } else {
                setCurrentStep('enterAnswer');
            }
        }
    }, [difficulty.showDiscoveryMode, difficulty.showEquationDirectly]);

    // Calculate bonus points based on performance
    const calculateBonus = () => {
        const timeElapsed = (Date.now() - startTime) / 1000;
        let bonus = 0;

        if (timeElapsed < 30 && mistakes === 0) {
            bonus += Math.floor((30 - timeElapsed) * 2);
        }

        if (mistakes === 0 && hintsUsed === 0) {
            bonus += 50 * difficulty.bonusMultiplier;
        } else if (mistakes === 0) {
            bonus += 25 * difficulty.bonusMultiplier;
        } else if (hintsUsed === 0) {
            bonus += 15 * difficulty.bonusMultiplier;
        }

        bonus = Math.floor(bonus * difficulty.bonusMultiplier);
        return bonus;
    };

    useEffect(() => {
        if (currentStep === 'enterAnswer' && inputRef.current) {
            inputRef.current.focus();
        }
    }, [currentStep]);

    const handleDiscoveryComplete = () => {
        // After discovery, go to extraction if required, otherwise straight to answer
        if (!difficulty.showEquationDirectly) {
            setCurrentStep('extractEquation');
        } else {
            setCurrentStep('enterAnswer');
        }
    };

    // Generate wrong answer choices for multiple choice
    const generateWrongChoices = () => {
        const wrongChoices: number[] = [];
        const possibleWrong = [p - 10, p + 10, p * 2, Math.floor(p / 2), p + 25, p - 5, correctRoot, correctRoot * 2];
        for (const w of possibleWrong) {
            if (w > 0 && w !== p && !wrongChoices.includes(w)) {
                wrongChoices.push(w);
            }
            if (wrongChoices.length >= 3) break;
        }
        // Fill remaining with random if needed
        while (wrongChoices.length < 3) {
            const rand = Math.floor(Math.random() * 100) + 10;
            if (rand !== p && !wrongChoices.includes(rand)) {
                wrongChoices.push(rand);
            }
        }
        return wrongChoices;
    };

    const [equationChoices] = useState(() => {
        const wrong = generateWrongChoices();
        const all = [p, ...wrong];
        // Shuffle
        return all.sort(() => Math.random() - 0.5);
    });

    const handleEquationChoice = (choice: number) => {
        if (choice === p) {
            setEquationExtracted(true);
            setShowAnswerFeedback('correct');
            setFeedbackMessage('Correct! You found the equation. Now solve it!');
            setTimeout(() => {
                setShowAnswerFeedback(null);
                setCurrentStep('enterAnswer');
            }, 1200);
        } else {
            setMistakes(prev => prev + 1);
            setShakeWrong(true);
            setFeedbackMessage(`Not quite! Read the problem again carefully. What number equals x${isCubeEquation ? '³' : '²'}?`);
            setShowAnswerFeedback('incorrect');
            setTimeout(() => {
                setShakeWrong(false);
                setShowAnswerFeedback(null);
            }, 2000);
        }
    };

    const handleAnswerSubmit = () => {
        if (isCubeEquation) {
            const answer = parseFloat(cubeAnswer);
            if (isNaN(answer)) {
                setFeedbackMessage('Please enter a number');
                setShowAnswerFeedback('incorrect');
                setTimeout(() => setShowAnswerFeedback(null), 1500);
                return;
            }

            if (answer === correctRoot) {
                setShowAnswerFeedback('correct');
                setFeedbackMessage('Correct!');
                setTimeout(() => {
                    setShowAnswerFeedback(null);
                    setCurrentStep('verify');
                }, 1000);
            } else {
                setMistakes(prev => prev + 1);
                setShakeWrong(true);
                setFeedbackMessage(`Incorrect. Try again! What number cubed equals ${p}?`);
                setShowAnswerFeedback('incorrect');
                setTimeout(() => {
                    setShakeWrong(false);
                    setShowAnswerFeedback(null);
                }, 1500);
                setCubeAnswer('');
            }
        } else {
            const posAns = parseFloat(positiveAnswer);
            const negAns = parseFloat(negativeAnswer);

            if (isNaN(posAns) || isNaN(negAns)) {
                setFeedbackMessage('Please enter both solutions');
                setShowAnswerFeedback('incorrect');
                setTimeout(() => setShowAnswerFeedback(null), 1500);
                return;
            }

            const posCorrect = posAns === correctRoot;
            const negCorrect = negAns === -correctRoot;

            if (posCorrect && negCorrect) {
                setShowAnswerFeedback('correct');
                setFeedbackMessage('Both solutions are correct!');
                setTimeout(() => {
                    setShowAnswerFeedback(null);
                    setCurrentStep('verify');
                }, 1000);
            } else if (!posCorrect && !negCorrect) {
                setMistakes(prev => prev + 1);
                setShakeWrong(true);
                setFeedbackMessage('Both answers are incorrect. Remember: x² = p has TWO solutions!');
                setShowAnswerFeedback('incorrect');
                setTimeout(() => {
                    setShakeWrong(false);
                    setShowAnswerFeedback(null);
                }, 2000);
                setPositiveAnswer('');
                setNegativeAnswer('');
            } else {
                setMistakes(prev => prev + 1);
                setShakeWrong(true);
                if (!posCorrect) {
                    setFeedbackMessage('The positive solution is wrong. What positive number squared equals ' + p + '?');
                    setPositiveAnswer('');
                } else {
                    setFeedbackMessage('The negative solution is wrong. What negative number squared equals ' + p + '?');
                    setNegativeAnswer('');
                }
                setShowAnswerFeedback('incorrect');
                setTimeout(() => {
                    setShakeWrong(false);
                    setShowAnswerFeedback(null);
                }, 2000);
            }
        }
    };

    const handleVerifySubmit = () => {
        if (isCubeEquation) {
            const answer = parseFloat(verifyCube);
            if (answer === p) {
                if (difficulty.requireGraphing) {
                    setCurrentStep('graph');
                } else {
                    setShowCelebration(true);
                    setTimeout(() => setCurrentStep('complete'), 500);
                }
            } else {
                setMistakes(prev => prev + 1);
                setShakeWrong(true);
                setFeedbackMessage(`Incorrect! Calculate: ${correctRoot} × ${correctRoot} × ${correctRoot} = ?`);
                setShowAnswerFeedback('incorrect');
                setTimeout(() => {
                    setShakeWrong(false);
                    setShowAnswerFeedback(null);
                }, 1500);
                setVerifyCube('');
            }
        } else {
            if (!positiveVerified) {
                const answer = parseFloat(verifyPositive);
                if (answer === p) {
                    setPositiveVerified(true);
                    setVerifyPositive('');
                } else {
                    setMistakes(prev => prev + 1);
                    setShakeWrong(true);
                    setFeedbackMessage(`Incorrect! Calculate: ${correctRoot} × ${correctRoot} = ?`);
                    setShowAnswerFeedback('incorrect');
                    setTimeout(() => {
                        setShakeWrong(false);
                        setShowAnswerFeedback(null);
                    }, 1500);
                    setVerifyPositive('');
                }
            } else {
                const answer = parseFloat(verifyNegative);
                if (answer === p) {
                    setNegativeVerified(true);
                    if (difficulty.requireGraphing) {
                        setCurrentStep('graph');
                    } else {
                        setShowCelebration(true);
                        setTimeout(() => setCurrentStep('complete'), 500);
                    }
                } else {
                    setMistakes(prev => prev + 1);
                    setShakeWrong(true);
                    setFeedbackMessage(`Incorrect! Calculate: (-${correctRoot}) × (-${correctRoot}) = ?`);
                    setShowAnswerFeedback('incorrect');
                    setTimeout(() => {
                        setShakeWrong(false);
                        setShowAnswerFeedback(null);
                    }, 1500);
                    setVerifyNegative('');
                }
            }
        }
    };

    const handleGraphComplete = (graphMistakes: number) => {
        setMistakes(prev => prev + graphMistakes);
        setShowCelebration(true);
        setTimeout(() => setCurrentStep('complete'), 500);
    };

    const handleComplete = () => {
        onComplete(mistakes, hintsUsed);
    };

    const useHint = () => {
        setHintsUsed(prev => prev + 1);
        setShowHint(true);
        setTimeout(() => setShowHint(false), 5000);
    };

    const getHint = () => {
        if (isCubeEquation) {
            switch (currentStep) {
                case 'extractEquation':
                    return `Read the problem carefully. Look for what value equals x cubed.`;
                case 'enterAnswer':
                    return `Think: What number × itself × itself = ${p}? Try small numbers: 1³=1, 2³=8, 3³=27, 4³=64, 5³=125...`;
                case 'verify':
                    return `To verify: multiply your answer by itself 3 times. Does it equal ${p}?`;
                case 'graph':
                    return `Plot the cube root on the number line. Cubes have only ONE solution!`;
                default:
                    return '';
            }
        }
        switch (currentStep) {
            case 'discover':
                return 'Watch the visualization to understand why there are two solutions!';
            case 'extractEquation':
                return `Read the word problem. What number does x² equal? Write the equation in your notebook first!`;
            case 'enterAnswer':
                return `What number × itself = ${p}? Perfect squares: 1, 4, 9, 16, 25, 36, 49, 64, 81, 100, 121, 144... Remember: x² = ${p} has TWO solutions!`;
            case 'verify':
                return `Multiply each solution by itself. Both should equal ${p}. Remember: negative × negative = positive!`;
            case 'graph':
                return `Plot BOTH solutions on the number line. The positive and negative roots are the same distance from zero.`;
            default:
                return '';
        }
    };

    const Confetti = () => (
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
            {[...Array(40)].map((_, i) => (
                <motion.div
                    key={i}
                    initial={{
                        y: -20,
                        x: Math.random() * 400 - 200,
                        rotate: 0,
                        opacity: 1
                    }}
                    animate={{
                        y: 500,
                        rotate: 360 * (Math.random() > 0.5 ? 1 : -1),
                        opacity: 0
                    }}
                    transition={{
                        duration: 2 + Math.random(),
                        delay: Math.random() * 0.5,
                        ease: "easeOut"
                    }}
                    className="absolute text-2xl"
                    style={{ left: `${Math.random() * 100}%` }}
                >
                    {['🎉', '⭐', '✨', '🎊', '💫', '🏆', '📐'][Math.floor(Math.random() * 7)]}
                </motion.div>
            ))}
        </div>
    );

    const allSteps: SolveStep[] = (() => {
        const steps: SolveStep[] = [];
        if (!difficulty.showEquationDirectly) steps.push('extractEquation');
        steps.push('enterAnswer', 'verify');
        if (difficulty.requireGraphing) steps.push('graph');
        return steps;
    })();

    const currentStepIndex = allSteps.indexOf(currentStep);

    return (
        <div className="flex-1 flex items-center justify-center p-4 md:p-8 relative overflow-hidden">
            {showCelebration && <Confetti />}

            <motion.div
                className="bg-white rounded-3xl shadow-2xl p-6 md:p-10 border border-slate-200 w-full max-w-4xl relative overflow-hidden"
                animate={shakeWrong ? { x: [0, -10, 10, -10, 10, 0] } : {}}
                transition={{ duration: 0.4 }}
            >
                {/* Progress Steps */}
                {currentStep !== 'discover' && currentStep !== 'complete' && (
                    <div className="flex justify-center gap-2 mb-6">
                        {allSteps.map((step, i) => (
                            <div
                                key={step}
                                className={`w-3 h-3 rounded-full transition-all ${
                                    currentStep === step
                                        ? 'bg-purple-600 scale-125'
                                        : currentStepIndex > i
                                            ? 'bg-emerald-500'
                                            : 'bg-slate-200'
                                }`}
                            />
                        ))}
                    </div>
                )}

                {/* Phase Badge */}
                {phaseIndex >= 2 && (
                    <div className="absolute top-4 right-4 bg-gradient-to-r from-amber-500 to-orange-500 text-white px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1">
                        <TrendingUp size={12} /> Advanced
                    </div>
                )}

                <AnimatePresence mode="wait">
                    {/* DISCOVERY MODE - Visual Learning */}
                    {currentStep === 'discover' && (
                        <motion.div
                            key="discover"
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -20 }}
                            className="space-y-6"
                        >
                            {isCubeEquation ? (
                                <CubeVisualizer
                                    targetVolume={p}
                                    edgeLength={correctRoot}
                                    isNegative={correctRoot < 0}
                                    onComplete={handleDiscoveryComplete}
                                />
                            ) : (
                                <SquareVisualizer
                                    targetArea={p}
                                    sideLength={correctRoot}
                                    showBothSolutions={true}
                                    onComplete={handleDiscoveryComplete}
                                />
                            )}

                            <div className="text-center">
                                <button
                                    onClick={handleDiscoveryComplete}
                                    className="px-6 py-3 bg-purple-600 text-white rounded-xl font-bold hover:bg-purple-500 transition-all flex items-center gap-2 mx-auto"
                                >
                                    I understand! Let me try <ArrowRight size={18} />
                                </button>
                            </div>
                        </motion.div>
                    )}

                    {/* EXTRACT EQUATION STEP - Learning Friction! */}
                    {currentStep === 'extractEquation' && (
                        <motion.div
                            key="extractEquation"
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -20 }}
                            className="space-y-6"
                        >
                            <div className="text-center">
                                <div className="inline-flex items-center gap-2 bg-amber-100 text-amber-800 px-4 py-2 rounded-full text-sm font-medium mb-4">
                                    <Target size={16} /> Step 1: Set Up Your Equation
                                </div>
                                <h3 className="text-xl font-bold text-slate-800 mb-2">
                                    Read the problem. Write the equation in your notebook first!
                                </h3>
                            </div>

                            {/* Word Problem Display */}
                            <div className="bg-gradient-to-br from-slate-50 to-slate-100 rounded-2xl p-6 border border-slate-200">
                                <p className="text-lg text-slate-700 leading-relaxed text-center">
                                    {problem.question}
                                </p>
                            </div>

                            {/* Notebook Prompt */}
                            <div className="bg-amber-50 border-2 border-amber-200 border-dashed rounded-xl p-4 text-center">
                                <p className="text-amber-800 font-medium mb-1">📓 In your notebook, write:</p>
                                <p className="text-amber-700 text-sm">
                                    {isCubeEquation ? 'x³ = ___' : 'x² = ___'}
                                </p>
                            </div>

                            {/* Feedback */}
                            <AnimatePresence>
                                {showAnswerFeedback && (
                                    <motion.div
                                        initial={{ opacity: 0, y: -10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -10 }}
                                        className={`p-3 rounded-xl text-center font-medium ${
                                            showAnswerFeedback === 'correct'
                                                ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                                                : 'bg-red-100 text-red-700 border border-red-200'
                                        }`}
                                    >
                                        {showAnswerFeedback === 'correct' ? (
                                            <CheckCircle size={16} className="inline mr-2" />
                                        ) : (
                                            <AlertCircle size={16} className="inline mr-2" />
                                        )}
                                        {feedbackMessage}
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            {/* Multiple Choice for the value */}
                            <div className="text-center">
                                <p className="text-slate-600 mb-4 font-medium">
                                    What number does {isCubeEquation ? 'x³' : 'x²'} equal in this problem?
                                </p>
                                <div className="grid grid-cols-2 gap-3 max-w-md mx-auto">
                                    {equationChoices.map((choice, idx) => (
                                        <motion.button
                                            key={idx}
                                            onClick={() => handleEquationChoice(choice)}
                                            className="py-4 px-6 bg-white border-2 border-slate-300 rounded-xl font-mono text-xl font-bold hover:border-purple-500 hover:bg-purple-50 transition-all"
                                            whileHover={{ scale: 1.02 }}
                                            whileTap={{ scale: 0.98 }}
                                        >
                                            {isCubeEquation ? 'x³' : 'x²'} = {choice}
                                        </motion.button>
                                    ))}
                                </div>
                            </div>
                        </motion.div>
                    )}

                    {/* Problem Display - shown during answer entry */}
                    {(currentStep === 'enterAnswer' || currentStep === 'verify') && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                        >
                            {/* Problem Display */}
                            <div className="text-center mb-6">
                                <p className="text-slate-600 text-sm md:text-base mb-4 leading-relaxed">{problem.question}</p>
                                <motion.div
                                    className={`inline-block text-white px-8 py-4 rounded-2xl shadow-lg ${
                                        isCubeEquation
                                            ? 'bg-gradient-to-br from-cyan-700 to-blue-800'
                                            : 'bg-gradient-to-br from-slate-900 to-slate-700'
                                    }`}
                                    whileHover={{ scale: 1.02 }}
                                >
                                    <span className="text-3xl md:text-4xl font-mono font-bold">
                                        {isCubeEquation ? 'x³' : 'x²'} = {p}
                                    </span>
                                </motion.div>

                                {/* Show visualization button for phases 3+ */}
                                {!difficulty.showDiscoveryMode && (
                                    <button
                                        onClick={() => setShowVisualization(true)}
                                        className="mt-3 text-sm text-purple-600 hover:text-purple-700 flex items-center gap-1 mx-auto"
                                    >
                                        <Eye size={14} /> Need to see why?
                                    </button>
                                )}
                            </div>

                            {/* Feedback Message */}
                            <AnimatePresence>
                                {showAnswerFeedback && (
                                    <motion.div
                                        initial={{ opacity: 0, y: -10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -10 }}
                                        className={`mb-4 p-3 rounded-xl text-center font-medium ${
                                            showAnswerFeedback === 'correct'
                                                ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                                                : 'bg-red-100 text-red-700 border border-red-200'
                                        }`}
                                    >
                                        {showAnswerFeedback === 'correct' ? (
                                            <CheckCircle size={16} className="inline mr-2" />
                                        ) : (
                                            <AlertCircle size={16} className="inline mr-2" />
                                        )}
                                        {feedbackMessage}
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </motion.div>
                    )}

                    {/* STEP 1: Enter Your Answer */}
                    {currentStep === 'enterAnswer' && (
                        <motion.div
                            key="enterAnswer"
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -20 }}
                            className="space-y-6"
                        >
                            <div className="text-center">
                                <h3 className="text-xl font-bold text-slate-800 mb-2">
                                    Step 1: Enter Your Solution{hasTwoSolutions ? 's' : ''}
                                </h3>
                                <p className="text-slate-500">
                                    {isCubeEquation
                                        ? 'Type the cube root you found'
                                        : 'Type BOTH solutions (positive and negative)'
                                    }
                                </p>
                            </div>

                            {isCubeEquation ? (
                                <div className="max-w-xs mx-auto">
                                    <label className="block text-sm font-bold text-slate-600 mb-2 text-center">
                                        x =
                                    </label>
                                    <input
                                        ref={inputRef}
                                        type="number"
                                        value={cubeAnswer}
                                        onChange={(e) => setCubeAnswer(e.target.value)}
                                        onKeyDown={(e) => e.key === 'Enter' && handleAnswerSubmit()}
                                        className="w-full px-6 py-4 text-center text-2xl font-mono border-2 border-slate-300 rounded-xl focus:outline-none focus:border-cyan-500"
                                        placeholder="?"
                                    />
                                </div>
                            ) : (
                                <div className="grid grid-cols-2 gap-6 max-w-md mx-auto">
                                    <div>
                                        <label className="block text-sm font-bold text-emerald-600 mb-2 text-center">
                                            Positive Solution
                                        </label>
                                        <div className="flex items-center gap-2">
                                            <span className="text-2xl font-bold text-emerald-600">x =</span>
                                            <input
                                                ref={inputRef}
                                                type="number"
                                                value={positiveAnswer}
                                                onChange={(e) => setPositiveAnswer(e.target.value)}
                                                onKeyDown={(e) => e.key === 'Enter' && handleAnswerSubmit()}
                                                className="flex-1 px-4 py-3 text-center text-xl font-mono border-2 border-emerald-300 rounded-xl focus:outline-none focus:border-emerald-500"
                                                placeholder="+"
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-bold text-rose-600 mb-2 text-center">
                                            Negative Solution
                                        </label>
                                        <div className="flex items-center gap-2">
                                            <span className="text-2xl font-bold text-rose-600">x =</span>
                                            <input
                                                type="number"
                                                value={negativeAnswer}
                                                onChange={(e) => setNegativeAnswer(e.target.value)}
                                                onKeyDown={(e) => e.key === 'Enter' && handleAnswerSubmit()}
                                                className="flex-1 px-4 py-3 text-center text-xl font-mono border-2 border-rose-300 rounded-xl focus:outline-none focus:border-rose-500"
                                                placeholder="-"
                                            />
                                        </div>
                                    </div>
                                </div>
                            )}

                            <button
                                onClick={handleAnswerSubmit}
                                className="w-full py-4 bg-purple-600 text-white rounded-xl font-bold text-lg hover:bg-purple-500 transition-all shadow-lg flex items-center justify-center gap-2"
                            >
                                Check My Answer <CheckCircle size={20} />
                            </button>
                        </motion.div>
                    )}

                    {/* STEP 2: Verify Your Work */}
                    {currentStep === 'verify' && (
                        <motion.div
                            key="verify"
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -20 }}
                            className="space-y-6"
                        >
                            <div className="text-center">
                                <h3 className="text-xl font-bold text-slate-800 mb-2">
                                    Step 2: Verify Your Solution{hasTwoSolutions ? 's' : ''}
                                </h3>
                                <p className="text-slate-500">
                                    Prove your answer is correct by calculating
                                </p>
                            </div>

                            {isCubeEquation ? (
                                <div className="bg-slate-50 rounded-2xl p-6 max-w-md mx-auto">
                                    <div className="text-center mb-4">
                                        <span className="font-mono text-xl">
                                            ({correctRoot})³ = {correctRoot} × {correctRoot} × {correctRoot} =
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-center gap-3">
                                        <input
                                            type="number"
                                            value={verifyCube}
                                            onChange={(e) => setVerifyCube(e.target.value)}
                                            onKeyDown={(e) => e.key === 'Enter' && handleVerifySubmit()}
                                            className="w-24 px-4 py-3 text-center text-xl font-mono border-2 border-slate-300 rounded-xl focus:outline-none focus:border-cyan-500"
                                            placeholder="?"
                                        />
                                        <button
                                            onClick={handleVerifySubmit}
                                            className="px-6 py-3 bg-emerald-500 text-white rounded-xl font-bold hover:bg-emerald-400"
                                        >
                                            Verify
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-4 max-w-md mx-auto">
                                    {/* Verify Positive */}
                                    <div className={`rounded-2xl p-6 ${positiveVerified ? 'bg-emerald-50 border-2 border-emerald-300' : 'bg-slate-50'}`}>
                                        <div className="text-center mb-4">
                                            <span className="font-mono text-xl">
                                                ({correctRoot})² = {correctRoot} × {correctRoot} =
                                            </span>
                                        </div>
                                        {positiveVerified ? (
                                            <div className="text-center text-emerald-600 font-bold flex items-center justify-center gap-2">
                                                <CheckCircle size={20} /> = {p} Verified!
                                            </div>
                                        ) : (
                                            <div className="flex items-center justify-center gap-3">
                                                <input
                                                    type="number"
                                                    value={verifyPositive}
                                                    onChange={(e) => setVerifyPositive(e.target.value)}
                                                    onKeyDown={(e) => e.key === 'Enter' && handleVerifySubmit()}
                                                    className="w-24 px-4 py-3 text-center text-xl font-mono border-2 border-slate-300 rounded-xl focus:outline-none focus:border-emerald-500"
                                                    placeholder="?"
                                                />
                                                <button
                                                    onClick={handleVerifySubmit}
                                                    className="px-6 py-3 bg-emerald-500 text-white rounded-xl font-bold hover:bg-emerald-400"
                                                >
                                                    Verify
                                                </button>
                                            </div>
                                        )}
                                    </div>

                                    {/* Verify Negative */}
                                    <div className={`rounded-2xl p-6 ${
                                        negativeVerified
                                            ? 'bg-emerald-50 border-2 border-emerald-300'
                                            : positiveVerified
                                                ? 'bg-slate-50'
                                                : 'bg-slate-50 opacity-50'
                                    }`}>
                                        <div className="text-center mb-4">
                                            <span className="font-mono text-xl">
                                                (-{correctRoot})² = (-{correctRoot}) × (-{correctRoot}) =
                                            </span>
                                        </div>
                                        {negativeVerified ? (
                                            <div className="text-center text-emerald-600 font-bold flex items-center justify-center gap-2">
                                                <CheckCircle size={20} /> = {p} Verified!
                                            </div>
                                        ) : positiveVerified ? (
                                            <div className="flex items-center justify-center gap-3">
                                                <input
                                                    type="number"
                                                    value={verifyNegative}
                                                    onChange={(e) => setVerifyNegative(e.target.value)}
                                                    onKeyDown={(e) => e.key === 'Enter' && handleVerifySubmit()}
                                                    className="w-24 px-4 py-3 text-center text-xl font-mono border-2 border-rose-500"
                                                    placeholder="?"
                                                />
                                                <button
                                                    onClick={handleVerifySubmit}
                                                    className="px-6 py-3 bg-rose-500 text-white rounded-xl font-bold hover:bg-rose-400"
                                                >
                                                    Verify
                                                </button>
                                            </div>
                                        ) : (
                                            <div className="text-center text-slate-400">
                                                Complete the verification above first
                                            </div>
                                        )}
                                    </div>

                                    {positiveVerified && !negativeVerified && (
                                        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-center">
                                            <p className="text-amber-700 text-sm">
                                                Why does (-{correctRoot}) × (-{correctRoot}) also equal {p}?
                                                <br />
                                                <strong>Negative × Negative = Positive!</strong>
                                            </p>
                                        </div>
                                    )}
                                </div>
                            )}
                        </motion.div>
                    )}

                    {/* STEP 3: Graph the solutions */}
                    {currentStep === 'graph' && (
                        <motion.div
                            key="graph"
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -20 }}
                            className="space-y-6"
                        >
                            <div className="text-center mb-4">
                                <h3 className="text-xl font-bold text-slate-800 mb-2">
                                    Step 3: Plot Your Solution{hasTwoSolutions ? 's' : ''} on the Number Line
                                </h3>
                            </div>

                            {/* Show parabola/cubic graph first */}
                            <div className="mb-6">
                                <ParabolaGraph
                                    targetValue={p}
                                    solution={correctRoot}
                                    isCube={isCubeEquation}
                                />
                            </div>

                            {/* Then the number line plotter */}
                            <NumberLinePlotter
                                solutions={isCubeEquation ? [correctRoot] : [correctRoot, -correctRoot]}
                                isCube={isCubeEquation}
                                onComplete={handleGraphComplete}
                            />
                        </motion.div>
                    )}

                    {/* Complete */}
                    {currentStep === 'complete' && (
                        <motion.div
                            key="complete"
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="text-center"
                        >
                            <motion.div
                                className="text-6xl mb-4"
                                animate={{ rotate: [0, -10, 10, -10, 10, 0] }}
                                transition={{ duration: 0.5 }}
                            >
                                {mistakes === 0 && hintsUsed === 0 ? '🏆' : mistakes === 0 ? '⭐' : '🎉'}
                            </motion.div>
                            <h3 className="text-2xl font-bold text-slate-800 mb-2">
                                {mistakes === 0 && hintsUsed === 0 ? 'Perfect Solve!' : mistakes === 0 ? 'Great Job!' : 'Well Done!'}
                            </h3>
                            <p className="text-slate-600 mb-4">
                                {isCubeEquation
                                    ? <>You solved and verified: <strong className="text-cyan-600">x = {correctRoot}</strong></>
                                    : <>You solved and verified both solutions: <strong className="text-purple-600">x = ±{correctRoot}</strong></>
                                }
                            </p>

                            {/* Bonus Points Display */}
                            {calculateBonus() > 0 && (
                                <motion.div
                                    initial={{ scale: 0, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    transition={{ delay: 0.3, type: 'spring', stiffness: 200 }}
                                    className="bg-gradient-to-r from-yellow-400 to-orange-500 text-white px-6 py-3 rounded-full inline-flex items-center gap-2 mb-4 shadow-lg"
                                >
                                    <Trophy size={24} />
                                    <span className="text-2xl font-bold">+{calculateBonus()} Bonus Points!</span>
                                    <Star size={20} className="fill-white" />
                                </motion.div>
                            )}

                            <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-2xl p-6 mb-6 border border-purple-100">
                                <div className="flex justify-center gap-6 flex-wrap">
                                    <div className="text-center">
                                        <div className="text-sm text-slate-500 uppercase tracking-wider">Mistakes</div>
                                        <div className={`text-3xl font-bold ${mistakes === 0 ? 'text-emerald-500' : 'text-amber-500'}`}>
                                            {mistakes}
                                        </div>
                                    </div>
                                    <div className="text-center">
                                        <div className="text-sm text-slate-500 uppercase tracking-wider">Hints</div>
                                        <div className={`text-3xl font-bold ${hintsUsed === 0 ? 'text-emerald-500' : 'text-amber-500'}`}>
                                            {hintsUsed}
                                        </div>
                                    </div>
                                    <div className="text-center">
                                        <div className="text-sm text-slate-500 uppercase tracking-wider">Time</div>
                                        <div className="text-3xl font-bold text-blue-500">
                                            {Math.floor((Date.now() - startTime) / 1000)}s
                                        </div>
                                    </div>
                                    {mistakes === 0 && hintsUsed === 0 && (
                                        <div className="text-center">
                                            <div className="text-sm text-slate-500 uppercase tracking-wider">Rating</div>
                                            <div className="text-3xl font-bold text-yellow-500 flex items-center gap-1">
                                                <Zap size={24} className="fill-yellow-500" /> Perfect!
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {phaseIndex >= 1 && (
                                    <div className="mt-4 pt-4 border-t border-purple-200 text-center">
                                        <span className="text-sm text-purple-600 font-medium">
                                            <Flame size={14} className="inline text-orange-500" /> Phase {phaseIndex + 1} Bonus: {difficulty.bonusMultiplier}x multiplier applied!
                                        </span>
                                    </div>
                                )}
                            </div>

                            <button
                                onClick={handleComplete}
                                className="px-8 py-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl font-bold shadow-lg hover:from-purple-500 hover:to-pink-500 transition-all flex items-center gap-2 mx-auto"
                            >
                                Continue <ArrowRight size={20} />
                            </button>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Hint Button */}
                {currentStep !== 'complete' && currentStep !== 'discover' && (
                    <motion.button
                        onClick={useHint}
                        className="absolute bottom-4 right-4 p-3 bg-amber-100 text-amber-700 rounded-full hover:bg-amber-200 transition-all"
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                    >
                        <Lightbulb size={20} />
                    </motion.button>
                )}

                {/* Hint Display */}
                <AnimatePresence>
                    {showHint && (
                        <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className="absolute bottom-16 right-4 bg-amber-100 text-amber-800 p-3 rounded-xl shadow-lg max-w-xs text-sm border border-amber-200"
                        >
                            <Lightbulb size={14} className="inline mr-2" />
                            {getHint()}
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Visualization Modal */}
                <AnimatePresence>
                    {showVisualization && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
                            onClick={() => setShowVisualization(false)}
                        >
                            <motion.div
                                initial={{ scale: 0.9 }}
                                animate={{ scale: 1 }}
                                exit={{ scale: 0.9 }}
                                className="bg-white rounded-2xl p-6 max-w-2xl w-full max-h-[80vh] overflow-auto"
                                onClick={(e) => e.stopPropagation()}
                            >
                                {isCubeEquation ? (
                                    <CubeVisualizer
                                        targetVolume={p}
                                        edgeLength={correctRoot}
                                        isNegative={correctRoot < 0}
                                        onComplete={() => setShowVisualization(false)}
                                    />
                                ) : (
                                    <SquareVisualizer
                                        targetArea={p}
                                        sideLength={correctRoot}
                                        showBothSolutions={true}
                                        onComplete={() => setShowVisualization(false)}
                                    />
                                )}
                                <button
                                    onClick={() => setShowVisualization(false)}
                                    className="mt-4 w-full py-3 bg-slate-100 text-slate-700 rounded-xl font-bold hover:bg-slate-200"
                                >
                                    Close
                                </button>
                            </motion.div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </motion.div>
        </div>
    );
};

export default SquareEquationsSolverEnhanced;
