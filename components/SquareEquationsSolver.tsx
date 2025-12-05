import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { SquareEquationProblem } from '../types';
import { CheckCircle, Lightbulb, Sparkles, ArrowRight, Zap, Target, TrendingUp, X, AlertCircle, Trophy, Star, Flame } from 'lucide-react';

interface SquareEquationsSolverProps {
    problem: SquareEquationProblem;
    onComplete: (mistakes: number, hintsUsed: number) => void;
    phaseIndex: number;
}

// Removed scratchWork step - students use physical notebooks
type SolveStep = 'enterAnswer' | 'verify' | 'complete';

// Progressive difficulty settings per phase
const getDifficultySettings = (phase: number) => {
    switch (phase) {
        case 1: // Phase 1: Intro - More guidance
            return {
                showPerfectSquareReminder: true,
                showNegativeReminder: true,
                skipVerifyIfPerfect: false,
                bonusMultiplier: 1.0,
                requireVerification: true,
            };
        case 2: // Phase 2: Building skills
            return {
                showPerfectSquareReminder: true,
                showNegativeReminder: true,
                skipVerifyIfPerfect: false,
                bonusMultiplier: 1.2,
                requireVerification: true,
            };
        case 3: // Phase 3: Getting harder
            return {
                showPerfectSquareReminder: false,
                showNegativeReminder: true,
                skipVerifyIfPerfect: false,
                bonusMultiplier: 1.5,
                requireVerification: true,
            };
        case 4: // Phase 4: Challenge mode
            return {
                showPerfectSquareReminder: false,
                showNegativeReminder: false,
                skipVerifyIfPerfect: false,
                bonusMultiplier: 2.0,
                requireVerification: true,
            };
        case 5: // Phase 5: Mastery - No hand-holding, skip verify for perfect answers
            return {
                showPerfectSquareReminder: false,
                showNegativeReminder: false,
                skipVerifyIfPerfect: true,
                bonusMultiplier: 2.5,
                requireVerification: false,
            };
        default:
            return {
                showPerfectSquareReminder: true,
                showNegativeReminder: true,
                skipVerifyIfPerfect: false,
                bonusMultiplier: 1.0,
                requireVerification: true,
            };
    }
};

export const SquareEquationsSolver: React.FC<SquareEquationsSolverProps> = ({
    problem,
    onComplete,
    phaseIndex
}) => {
    const [currentStep, setCurrentStep] = useState<SolveStep>('enterAnswer');
    const [mistakes, setMistakes] = useState(0);
    const [hintsUsed, setHintsUsed] = useState(0);
    const [showHint, setShowHint] = useState(false);
    const [showCelebration, setShowCelebration] = useState(false);
    const [shakeWrong, setShakeWrong] = useState(false);
    const [startTime] = useState(Date.now());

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

    const inputRef = useRef<HTMLInputElement>(null);

    const p = problem.initialState.p;
    const correctRoot = problem.positiveRoot;
    const isCubeEquation = problem.initialState.equationType === 'cube';
    const hasTwoSolutions = !isCubeEquation;

    // Get difficulty settings for current phase
    const difficulty = getDifficultySettings(phaseIndex + 1);

    // Calculate bonus points based on performance
    const calculateBonus = () => {
        const timeElapsed = (Date.now() - startTime) / 1000; // seconds
        let bonus = 0;

        // Speed bonus (under 30 seconds)
        if (timeElapsed < 30 && mistakes === 0) {
            bonus += Math.floor((30 - timeElapsed) * 2);
        }

        // Perfect solve bonus
        if (mistakes === 0 && hintsUsed === 0) {
            bonus += 50 * difficulty.bonusMultiplier;
        } else if (mistakes === 0) {
            bonus += 25 * difficulty.bonusMultiplier;
        } else if (hintsUsed === 0) {
            bonus += 15 * difficulty.bonusMultiplier;
        }

        // Phase multiplier
        bonus = Math.floor(bonus * difficulty.bonusMultiplier);

        return bonus;
    };

    // Focus input when step changes
    useEffect(() => {
        if (currentStep === 'enterAnswer' && inputRef.current) {
            inputRef.current.focus();
        }
    }, [currentStep]);

    const handleAnswerSubmit = () => {
        if (isCubeEquation) {
            // Check cube answer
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
            // Check both square roots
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
                setShowCelebration(true);
                setTimeout(() => setCurrentStep('complete'), 500);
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
            // Verify positive first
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
                // Verify negative
                const answer = parseFloat(verifyNegative);
                if (answer === p) {
                    setNegativeVerified(true);
                    setShowCelebration(true);
                    setTimeout(() => setCurrentStep('complete'), 500);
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

    const handleComplete = () => {
        onComplete(mistakes, hintsUsed);
    };

    const useHint = () => {
        setHintsUsed(prev => prev + 1);
        setShowHint(true);
        setTimeout(() => setShowHint(false), 5000);
    };

    const getHint = () => {
        // Hints guide thinking but DON'T give answers
        if (isCubeEquation) {
            switch (currentStep) {
                case 'enterAnswer':
                    return `Think: What number × itself × itself = ${p}? Try small numbers: 1³=1, 2³=8, 3³=27, 4³=64, 5³=125...`;
                case 'verify':
                    return `To verify: multiply your answer by itself 3 times. Does it equal ${p}?`;
                default:
                    return '';
            }
        }
        switch (currentStep) {
            case 'enterAnswer':
                return `What number × itself = ${p}? Perfect squares: 1, 4, 9, 16, 25, 36, 49, 64, 81, 100, 121, 144... Remember: x² = ${p} has TWO solutions!`;
            case 'verify':
                return `Multiply each solution by itself. Both should equal ${p}. Remember: negative × negative = positive!`;
            default:
                return '';
        }
    };

    // Celebration confetti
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

    const allSteps: SolveStep[] = ['enterAnswer', 'verify'];

    return (
        <div className="flex-1 flex items-center justify-center p-4 md:p-8 relative overflow-hidden">
            {showCelebration && <Confetti />}

            <motion.div
                className="bg-white rounded-3xl shadow-2xl p-6 md:p-10 border border-slate-200 w-full max-w-4xl relative overflow-hidden"
                animate={shakeWrong ? { x: [0, -10, 10, -10, 10, 0] } : {}}
                transition={{ duration: 0.4 }}
            >
                {/* Progress Steps */}
                <div className="flex justify-center gap-2 mb-6">
                    {allSteps.map((step, i) => (
                        <div
                            key={step}
                            className={`w-3 h-3 rounded-full transition-all ${
                                currentStep === step
                                    ? 'bg-purple-600 scale-125'
                                    : allSteps.indexOf(currentStep) > i
                                        ? 'bg-emerald-500'
                                        : 'bg-slate-200'
                            }`}
                        />
                    ))}
                </div>

                {/* Phase Badge */}
                {phaseIndex >= 2 && (
                    <div className="absolute top-4 right-4 bg-gradient-to-r from-amber-500 to-orange-500 text-white px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1">
                        <TrendingUp size={12} /> Advanced
                    </div>
                )}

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

                <AnimatePresence mode="wait">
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
                                // Cube equation - single answer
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
                                // Square equation - two answers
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
                                // Verify cube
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
                                // Verify both square roots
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
                                                    className="w-24 px-4 py-3 text-center text-xl font-mono border-2 border-slate-300 rounded-xl focus:outline-none focus:border-rose-500"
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

                                {/* Phase multiplier display */}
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
                {currentStep !== 'complete' && (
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
            </motion.div>
        </div>
    );
};
