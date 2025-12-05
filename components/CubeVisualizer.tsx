
import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface CubeVisualizerProps {
    targetVolume: number;
    edgeLength: number;
    isNegative: boolean;
    onComplete?: () => void;
}

export const CubeVisualizer: React.FC<CubeVisualizerProps> = ({
    targetVolume,
    edgeLength,
    isNegative,
    onComplete
}) => {
    const [animationPhase, setAnimationPhase] = useState<'intro' | 'build' | 'explain' | 'complete'>('intro');
    const [layerCount, setLayerCount] = useState(0);

    // Scale the visual
    const absEdge = Math.abs(edgeLength);
    const maxVisualSize = 150;
    const visualScale = Math.min(maxVisualSize / absEdge, 40);
    const visualSize = absEdge * visualScale;

    useEffect(() => {
        const timer1 = setTimeout(() => setAnimationPhase('build'), 500);

        // Animate layers building up
        const layerTimers: NodeJS.Timeout[] = [];
        for (let i = 1; i <= absEdge; i++) {
            layerTimers.push(setTimeout(() => setLayerCount(i), 500 + i * 400));
        }

        const timer2 = setTimeout(() => setAnimationPhase('explain'), 500 + absEdge * 400 + 500);
        const timer3 = setTimeout(() => {
            setAnimationPhase('complete');
            onComplete?.();
        }, 500 + absEdge * 400 + 2500);

        return () => {
            clearTimeout(timer1);
            clearTimeout(timer2);
            clearTimeout(timer3);
            layerTimers.forEach(t => clearTimeout(t));
        };
    }, [absEdge, onComplete]);

    // Create 3D-ish cube visualization with layers
    const layers = [];
    for (let z = 0; z < layerCount; z++) {
        const cells = [];
        for (let y = 0; y < absEdge; y++) {
            for (let x = 0; x < absEdge; x++) {
                cells.push({ x, y, z });
            }
        }
        layers.push(cells);
    }

    const cubeColor = isNegative ? 'cyan' : 'violet';
    const colorClasses = isNegative
        ? { bg: 'from-cyan-100 to-cyan-200', border: 'border-cyan-500', text: 'text-cyan-600', textDark: 'text-cyan-800' }
        : { bg: 'from-violet-100 to-violet-200', border: 'border-violet-500', text: 'text-violet-600', textDark: 'text-violet-800' };

    return (
        <div className="flex flex-col items-center gap-6 py-4">
            {/* Title */}
            <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-center"
            >
                <h3 className="text-xl font-bold text-slate-800">
                    Why does x³ = {targetVolume} have ONE solution?
                </h3>
                <p className="text-slate-500 text-sm mt-1">
                    {isNegative ? "Negative cubed stays negative!" : "Watch the cube build up!"}
                </p>
            </motion.div>

            {/* Visual demonstration */}
            <div className="flex items-center justify-center gap-8">
                {/* 3D Cube representation */}
                <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: animationPhase !== 'intro' ? 1 : 0, scale: 1 }}
                    className="relative"
                    style={{ perspective: '500px' }}
                >
                    <div className="mb-2 text-center">
                        <span className={`font-bold text-lg ${colorClasses.text}`}>
                            x = {edgeLength}
                        </span>
                    </div>

                    {/* Isometric-ish cube view */}
                    <div
                        className="relative"
                        style={{
                            width: visualSize + absEdge * 10,
                            height: visualSize + absEdge * 10,
                            transformStyle: 'preserve-3d',
                        }}
                    >
                        {/* Stacked layers */}
                        {layers.map((layer, layerIdx) => (
                            <motion.div
                                key={layerIdx}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="absolute grid"
                                style={{
                                    gridTemplateColumns: `repeat(${absEdge}, 1fr)`,
                                    width: visualSize,
                                    height: visualSize,
                                    bottom: layerIdx * (visualSize / absEdge),
                                    left: layerIdx * 5,
                                    zIndex: layerIdx,
                                }}
                            >
                                {layer.map((cell, cellIdx) => (
                                    <motion.div
                                        key={cellIdx}
                                        initial={{ scale: 0 }}
                                        animate={{ scale: 1 }}
                                        transition={{ delay: cellIdx * 0.01 }}
                                        className={`border ${colorClasses.border} bg-gradient-to-br ${colorClasses.bg} rounded-sm shadow-sm`}
                                        style={{
                                            aspectRatio: '1',
                                        }}
                                    />
                                ))}
                            </motion.div>
                        ))}

                        {/* Edge labels */}
                        <div className={`absolute -left-10 top-1/2 -translate-y-1/2 font-bold ${colorClasses.textDark}`}>
                            {edgeLength}
                        </div>
                        <div className={`absolute -bottom-6 left-1/2 -translate-x-1/2 font-bold ${colorClasses.textDark}`}>
                            {edgeLength}
                        </div>
                        <div className={`absolute -right-8 bottom-0 font-bold ${colorClasses.textDark}`}>
                            {edgeLength}
                        </div>
                    </div>

                    {/* Volume counter */}
                    <motion.div
                        className="mt-6 text-center"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: layerCount > 0 ? 1 : 0 }}
                    >
                        <div className="text-sm text-slate-500">Volume so far:</div>
                        <motion.div
                            className={`text-3xl font-bold ${colorClasses.text}`}
                            key={layerCount}
                            initial={{ scale: 1.2 }}
                            animate={{ scale: 1 }}
                        >
                            {layerCount * absEdge * absEdge} / {Math.abs(targetVolume)}
                        </motion.div>
                    </motion.div>
                </motion.div>

                {/* Calculation panel */}
                <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: animationPhase === 'explain' || animationPhase === 'complete' ? 1 : 0, x: 0 }}
                    className="bg-slate-50 rounded-xl p-6 max-w-xs"
                >
                    <div className="font-mono text-lg space-y-2">
                        <div>({edgeLength})³ =</div>
                        <div className="pl-4">
                            ({edgeLength}) × ({edgeLength}) × ({edgeLength})
                        </div>
                        {isNegative && (
                            <>
                                <div className="pl-4 text-sm text-slate-500">
                                    = ({edgeLength * edgeLength}) × ({edgeLength})
                                </div>
                                <div className="pl-4 text-sm text-slate-500">
                                    (positive) × (negative)
                                </div>
                            </>
                        )}
                        <div className={`pl-4 text-2xl font-bold ${colorClasses.text}`}>
                            = {targetVolume}
                        </div>
                    </div>
                </motion.div>
            </div>

            {/* Key Insight */}
            <AnimatePresence>
                {animationPhase === 'complete' && (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className={`bg-gradient-to-r ${isNegative ? 'from-cyan-100 to-blue-100 border-cyan-300' : 'from-violet-100 to-purple-100 border-violet-300'} border-2 rounded-xl px-6 py-4 text-center max-w-lg`}
                    >
                        <div className="text-2xl mb-2">🧊</div>
                        <p className={`font-bold text-lg ${isNegative ? 'text-cyan-800' : 'text-violet-800'}`}>
                            Cubes have only ONE real solution!
                        </p>
                        <p className={`mt-1 ${isNegative ? 'text-cyan-700' : 'text-violet-700'}`}>
                            {isNegative
                                ? <><strong>Negative × Negative × Negative = Negative</strong><br />The sign is preserved!</>
                                : <><strong>Positive × Positive × Positive = Positive</strong><br />Unlike squares, there's no negative answer!</>
                            }
                        </p>
                        <p className={`text-sm mt-2 ${isNegative ? 'text-cyan-600' : 'text-violet-600'}`}>
                            x³ = {targetVolume} has only one solution: x = {edgeLength}
                        </p>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default CubeVisualizer;
