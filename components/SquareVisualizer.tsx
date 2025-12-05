
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface SquareVisualizerProps {
    targetArea: number;
    sideLength: number;
    showBothSolutions: boolean;
    onComplete?: () => void;
}

export const SquareVisualizer: React.FC<SquareVisualizerProps> = ({
    targetArea,
    sideLength,
    showBothSolutions,
    onComplete
}) => {
    const [animationPhase, setAnimationPhase] = useState<'intro' | 'positive' | 'negative' | 'both'>('intro');
    const [showGrid, setShowGrid] = useState(false);

    // Scale the visual size (max 200px for side)
    const maxVisualSize = 180;
    const visualScale = Math.min(maxVisualSize / sideLength, 30);
    const visualSize = sideLength * visualScale;

    useEffect(() => {
        // Animate through phases
        const timer1 = setTimeout(() => setAnimationPhase('positive'), 500);
        const timer2 = setTimeout(() => setShowGrid(true), 1000);
        const timer3 = setTimeout(() => {
            if (showBothSolutions) setAnimationPhase('negative');
        }, 2500);
        const timer4 = setTimeout(() => {
            if (showBothSolutions) setAnimationPhase('both');
        }, 4000);
        const timer5 = setTimeout(() => {
            onComplete?.();
        }, showBothSolutions ? 5500 : 3000);

        return () => {
            clearTimeout(timer1);
            clearTimeout(timer2);
            clearTimeout(timer3);
            clearTimeout(timer4);
            clearTimeout(timer5);
        };
    }, [showBothSolutions, onComplete]);

    // Create grid cells for the square
    const gridCells = [];
    for (let i = 0; i < sideLength * sideLength; i++) {
        gridCells.push(i);
    }

    return (
        <div className="flex flex-col items-center gap-6 py-4">
            {/* Title */}
            <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-center"
            >
                <h3 className="text-xl font-bold text-slate-800">
                    Why does x² = {targetArea} have TWO solutions?
                </h3>
                <p className="text-slate-500 text-sm mt-1">Watch and discover!</p>
            </motion.div>

            {/* Visual demonstration */}
            <div className="flex items-center justify-center gap-12">
                {/* Positive Solution Square */}
                <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{
                        opacity: animationPhase !== 'intro' ? 1 : 0,
                        scale: animationPhase !== 'intro' ? 1 : 0.8
                    }}
                    className="flex flex-col items-center"
                >
                    <div className="mb-2 text-emerald-600 font-bold text-lg">
                        x = +{sideLength}
                    </div>

                    {/* The square with grid */}
                    <div
                        className="relative bg-gradient-to-br from-emerald-100 to-emerald-200 border-4 border-emerald-500 rounded-lg shadow-lg"
                        style={{
                            width: visualSize,
                            height: visualSize,
                        }}
                    >
                        {/* Grid overlay */}
                        <AnimatePresence>
                            {showGrid && (
                                <motion.div
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    className="absolute inset-0 grid"
                                    style={{
                                        gridTemplateColumns: `repeat(${sideLength}, 1fr)`,
                                        gridTemplateRows: `repeat(${sideLength}, 1fr)`,
                                    }}
                                >
                                    {gridCells.map((_, idx) => (
                                        <motion.div
                                            key={idx}
                                            initial={{ opacity: 0, scale: 0 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            transition={{ delay: idx * 0.02 }}
                                            className="border border-emerald-300/50 flex items-center justify-center"
                                        >
                                            <span className="text-emerald-600/30 text-xs font-bold">1</span>
                                        </motion.div>
                                    ))}
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {/* Side length labels */}
                        <div className="absolute -left-8 top-1/2 -translate-y-1/2 text-emerald-700 font-bold">
                            {sideLength}
                        </div>
                        <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 text-emerald-700 font-bold">
                            {sideLength}
                        </div>
                    </div>

                    {/* Calculation */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: showGrid ? 1 : 0 }}
                        className="mt-4 text-center"
                    >
                        <div className="font-mono text-lg">
                            (+{sideLength})² = {sideLength} × {sideLength} = <span className="text-emerald-600 font-bold">{targetArea}</span>
                        </div>
                    </motion.div>
                </motion.div>

                {/* Equals Sign */}
                {showBothSolutions && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: animationPhase === 'negative' || animationPhase === 'both' ? 1 : 0 }}
                        className="text-4xl font-bold text-slate-400"
                    >
                        =
                    </motion.div>
                )}

                {/* Negative Solution Square */}
                {showBothSolutions && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{
                            opacity: animationPhase === 'negative' || animationPhase === 'both' ? 1 : 0,
                            scale: animationPhase === 'negative' || animationPhase === 'both' ? 1 : 0.8
                        }}
                        className="flex flex-col items-center"
                    >
                        <div className="mb-2 text-rose-600 font-bold text-lg">
                            x = -{sideLength}
                        </div>

                        {/* The square with grid */}
                        <div
                            className="relative bg-gradient-to-br from-rose-100 to-rose-200 border-4 border-rose-500 rounded-lg shadow-lg"
                            style={{
                                width: visualSize,
                                height: visualSize,
                            }}
                        >
                            {/* Grid overlay */}
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ delay: 0.3 }}
                                className="absolute inset-0 grid"
                                style={{
                                    gridTemplateColumns: `repeat(${sideLength}, 1fr)`,
                                    gridTemplateRows: `repeat(${sideLength}, 1fr)`,
                                }}
                            >
                                {gridCells.map((_, idx) => (
                                    <motion.div
                                        key={idx}
                                        initial={{ opacity: 0, scale: 0 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        transition={{ delay: 0.3 + idx * 0.02 }}
                                        className="border border-rose-300/50 flex items-center justify-center"
                                    >
                                        <span className="text-rose-600/30 text-xs font-bold">1</span>
                                    </motion.div>
                                ))}
                            </motion.div>

                            {/* Side length labels */}
                            <div className="absolute -left-10 top-1/2 -translate-y-1/2 text-rose-700 font-bold">
                                -{sideLength}
                            </div>
                            <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 text-rose-700 font-bold">
                                -{sideLength}
                            </div>
                        </div>

                        {/* Calculation */}
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: 0.5 }}
                            className="mt-4 text-center"
                        >
                            <div className="font-mono text-lg">
                                (-{sideLength})² = (-{sideLength}) × (-{sideLength}) = <span className="text-rose-600 font-bold">{targetArea}</span>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </div>

            {/* Key Insight */}
            <AnimatePresence>
                {animationPhase === 'both' && showBothSolutions && (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="bg-gradient-to-r from-amber-100 to-yellow-100 border-2 border-amber-300 rounded-xl px-6 py-4 text-center max-w-lg"
                    >
                        <div className="text-2xl mb-2">💡</div>
                        <p className="text-amber-800 font-bold text-lg">
                            Both squares have the SAME area!
                        </p>
                        <p className="text-amber-700 mt-1">
                            <strong>Negative × Negative = Positive</strong>
                        </p>
                        <p className="text-amber-600 text-sm mt-2">
                            That's why x² = {targetArea} has TWO solutions: x = +{sideLength} and x = -{sideLength}
                        </p>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default SquareVisualizer;
