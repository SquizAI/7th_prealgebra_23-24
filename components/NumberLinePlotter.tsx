
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle, X, HelpCircle } from 'lucide-react';

interface NumberLinePlotterProps {
    solutions: number[]; // The correct solutions to plot
    isCube?: boolean;
    onComplete?: (mistakes: number) => void;
}

export const NumberLinePlotter: React.FC<NumberLinePlotterProps> = ({
    solutions,
    isCube = false,
    onComplete
}) => {
    const [plottedPoints, setPlottedPoints] = useState<number[]>([]);
    const [feedback, setFeedback] = useState<{ type: 'correct' | 'incorrect' | 'hint', message: string } | null>(null);
    const [mistakes, setMistakes] = useState(0);
    const [isComplete, setIsComplete] = useState(false);
    const [showThinkingGuide, setShowThinkingGuide] = useState(true);

    // Calculate range based on solutions
    const maxVal = Math.max(...solutions.map(Math.abs), 5);
    const range = Math.ceil(maxVal * 1.5);
    const ticks = [];
    for (let i = -range; i <= range; i++) {
        ticks.push(i);
    }

    // Handle clicking on the number line
    const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
        if (isComplete) return;

        const rect = e.currentTarget.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const percentage = x / rect.width;
        const value = Math.round((percentage * range * 2) - range);

        // Check if this point is already plotted
        if (plottedPoints.includes(value)) {
            // Remove it
            setPlottedPoints(prev => prev.filter(p => p !== value));
            return;
        }

        // Add the point
        setPlottedPoints(prev => [...prev, value]);
        setShowThinkingGuide(false);

        // Check if correct
        if (solutions.includes(value)) {
            setFeedback({ type: 'correct', message: `${value} is correct!` });
            setTimeout(() => setFeedback(null), 1500);

            // Check if all solutions found
            const newPoints = [...plottedPoints, value];
            if (solutions.every(s => newPoints.includes(s)) && newPoints.length === solutions.length) {
                setIsComplete(true);
                setTimeout(() => onComplete?.(mistakes), 1000);
            }
        } else {
            setMistakes(prev => prev + 1);
            setFeedback({
                type: 'incorrect',
                message: `${value} is not a solution. Think: what number ${isCube ? 'cubed' : 'squared'} gives you the target?`
            });
            // Remove incorrect point after showing feedback
            setTimeout(() => {
                setPlottedPoints(prev => prev.filter(p => p !== value));
                setFeedback(null);
            }, 2000);
        }
    };

    const handleSubmit = () => {
        // Check if all solutions are plotted correctly
        const correctlyPlotted = solutions.every(s => plottedPoints.includes(s));
        const noExtraPoints = plottedPoints.every(p => solutions.includes(p));

        if (correctlyPlotted && noExtraPoints) {
            setIsComplete(true);
            setFeedback({ type: 'correct', message: 'All solutions plotted correctly!' });
            setTimeout(() => onComplete?.(mistakes), 1000);
        } else {
            setMistakes(prev => prev + 1);
            if (!correctlyPlotted) {
                const missing = solutions.filter(s => !plottedPoints.includes(s));
                setFeedback({
                    type: 'hint',
                    message: `You're missing ${missing.length} solution${missing.length > 1 ? 's' : ''}. ${isCube ? '' : 'Remember: x² = p has TWO solutions!'}`
                });
            } else {
                setFeedback({
                    type: 'incorrect',
                    message: 'You have extra points that aren\'t solutions. Remove them!'
                });
            }
            setTimeout(() => setFeedback(null), 3000);
        }
    };

    return (
        <div className="w-full max-w-xl mx-auto space-y-4">
            <div className="text-center">
                <h3 className="text-lg font-bold text-slate-800">
                    Plot the solution{solutions.length > 1 ? 's' : ''} on the number line
                </h3>
                <p className="text-slate-500 text-sm">
                    Click where the solution{solutions.length > 1 ? 's' : ''} should be
                </p>
            </div>

            {/* Thinking guide */}
            <AnimatePresence>
                {showThinkingGuide && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-center"
                    >
                        <HelpCircle size={16} className="inline mr-2 text-blue-500" />
                        <span className="text-blue-700 text-sm">
                            {isCube
                                ? 'Think: Is the answer positive or negative? Cube roots keep their sign!'
                                : 'Think: x² = p has TWO solutions. Where are the positive AND negative roots?'
                            }
                        </span>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Number Line */}
            <div
                className="relative h-24 cursor-crosshair select-none"
                onClick={handleClick}
            >
                {/* Main line */}
                <div className="absolute top-10 left-4 right-4 h-1 bg-slate-600 rounded">
                    {/* Arrows */}
                    <div className="absolute -left-2 -top-1.5 w-0 h-0 border-t-[6px] border-b-[6px] border-r-[10px] border-transparent border-r-slate-600" />
                    <div className="absolute -right-2 -top-1.5 w-0 h-0 border-t-[6px] border-b-[6px] border-l-[10px] border-transparent border-l-slate-600" />
                </div>

                {/* Tick marks */}
                {ticks.map(tick => {
                    const position = ((tick + range) / (range * 2)) * 100;
                    const isZero = tick === 0;
                    const isSolution = solutions.includes(tick);
                    const isPlotted = plottedPoints.includes(tick);

                    return (
                        <div
                            key={tick}
                            className="absolute flex flex-col items-center"
                            style={{ left: `calc(${position}% + 16px - ${position * 0.08}px)` }}
                        >
                            {/* Tick */}
                            <div
                                className={`w-0.5 ${isZero ? 'h-4 bg-slate-800' : 'h-2 bg-slate-400'}`}
                                style={{ marginTop: isZero ? '32px' : '36px' }}
                            />
                            {/* Label */}
                            <span className={`text-xs mt-1 ${isZero ? 'font-bold text-slate-800' : 'text-slate-500'}`}>
                                {tick}
                            </span>

                            {/* Plotted point */}
                            {isPlotted && (
                                <motion.div
                                    initial={{ scale: 0 }}
                                    animate={{ scale: 1 }}
                                    className={`absolute top-6 w-5 h-5 rounded-full border-2 shadow-lg ${
                                        isComplete && isSolution
                                            ? 'bg-emerald-500 border-emerald-600'
                                            : tick > 0
                                                ? 'bg-emerald-400 border-emerald-500'
                                                : 'bg-rose-400 border-rose-500'
                                    }`}
                                />
                            )}

                            {/* Correct answer indicator after completion */}
                            {isComplete && isSolution && (
                                <motion.div
                                    initial={{ opacity: 0, y: -5 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className="absolute -top-1"
                                >
                                    <CheckCircle size={16} className="text-emerald-500" />
                                </motion.div>
                            )}
                        </div>
                    );
                })}
            </div>

            {/* Feedback */}
            <AnimatePresence>
                {feedback && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className={`p-3 rounded-lg text-center ${
                            feedback.type === 'correct'
                                ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                                : feedback.type === 'hint'
                                    ? 'bg-amber-100 text-amber-700 border border-amber-200'
                                    : 'bg-red-100 text-red-700 border border-red-200'
                        }`}
                    >
                        {feedback.type === 'correct' ? (
                            <CheckCircle size={16} className="inline mr-2" />
                        ) : feedback.type === 'hint' ? (
                            <HelpCircle size={16} className="inline mr-2" />
                        ) : (
                            <X size={16} className="inline mr-2" />
                        )}
                        {feedback.message}
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Progress and Submit */}
            {!isComplete && (
                <div className="flex items-center justify-between">
                    <div className="text-sm text-slate-500">
                        Plotted: {plottedPoints.length} / {solutions.length} solution{solutions.length > 1 ? 's' : ''}
                    </div>
                    <button
                        onClick={handleSubmit}
                        disabled={plottedPoints.length === 0}
                        className={`px-6 py-2 rounded-lg font-bold transition-all ${
                            plottedPoints.length > 0
                                ? 'bg-purple-600 text-white hover:bg-purple-500'
                                : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                        }`}
                    >
                        Check My Plot
                    </button>
                </div>
            )}

            {/* Success message */}
            {isComplete && (
                <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="bg-gradient-to-r from-emerald-100 to-teal-100 border-2 border-emerald-300 rounded-xl p-4 text-center"
                >
                    <div className="text-2xl mb-2">
                        {mistakes === 0 ? '🎯' : '✅'}
                    </div>
                    <p className="font-bold text-emerald-800">
                        {mistakes === 0 ? 'Perfect plotting!' : 'Great job!'}
                    </p>
                    <p className="text-emerald-600 text-sm">
                        {isCube
                            ? `The cube root ${solutions[0]} is correctly placed!`
                            : `Both solutions ±${Math.abs(solutions[0])} are correctly placed!`
                        }
                    </p>
                </motion.div>
            )}
        </div>
    );
};

export default NumberLinePlotter;
