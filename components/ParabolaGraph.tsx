
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface ParabolaGraphProps {
    targetValue: number; // p in x² = p
    solution: number; // √p
    isCube?: boolean;
    onComplete?: () => void;
}

export const ParabolaGraph: React.FC<ParabolaGraphProps> = ({
    targetValue,
    solution,
    isCube = false,
    onComplete
}) => {
    const [phase, setPhase] = useState<'draw' | 'line' | 'intersect' | 'highlight'>('draw');
    const [showLabels, setShowLabels] = useState(false);

    // Graph dimensions
    const width = 320;
    const height = 280;
    const padding = 40;
    const graphWidth = width - padding * 2;
    const graphHeight = height - padding * 2;

    // Calculate scale based on values
    const maxX = Math.max(Math.abs(solution) * 1.5, 8);
    const maxY = Math.max(targetValue * 1.3, maxX * maxX * 0.3);

    const scaleX = graphWidth / (maxX * 2);
    const scaleY = graphHeight / maxY;

    // Convert math coords to SVG coords
    const toSvgX = (x: number) => padding + graphWidth / 2 + x * scaleX;
    const toSvgY = (y: number) => padding + graphHeight - y * scaleY;

    // Generate parabola points
    const parabolaPoints = [];
    const step = maxX / 40;
    for (let x = -maxX; x <= maxX; x += step) {
        const y = isCube ? x * x * x : x * x;
        if (Math.abs(y) <= maxY * 1.2) {
            parabolaPoints.push({ x, y });
        }
    }

    const parabolaPath = parabolaPoints
        .map((p, i) => `${i === 0 ? 'M' : 'L'} ${toSvgX(p.x)} ${toSvgY(p.y)}`)
        .join(' ');

    // Intersection points
    const positiveSolution = { x: solution, y: targetValue };
    const negativeSolution = { x: -solution, y: targetValue };

    useEffect(() => {
        const t1 = setTimeout(() => setPhase('line'), 800);
        const t2 = setTimeout(() => setPhase('intersect'), 1600);
        const t3 = setTimeout(() => {
            setPhase('highlight');
            setShowLabels(true);
        }, 2400);
        const t4 = setTimeout(() => onComplete?.(), 4000);

        return () => {
            clearTimeout(t1);
            clearTimeout(t2);
            clearTimeout(t3);
            clearTimeout(t4);
        };
    }, [onComplete]);

    return (
        <div className="flex flex-col items-center gap-4">
            <motion.h3
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-lg font-bold text-slate-800"
            >
                {isCube ? 'Where does y = x³ equal ' : 'Where does y = x² equal '}{targetValue}?
            </motion.h3>

            <div className="relative">
                <svg width={width} height={height} className="bg-slate-50 rounded-xl border border-slate-200">
                    {/* Grid lines */}
                    {[-maxX, -maxX/2, 0, maxX/2, maxX].map((x, i) => (
                        <line
                            key={`vgrid-${i}`}
                            x1={toSvgX(x)}
                            y1={padding}
                            x2={toSvgX(x)}
                            y2={height - padding}
                            stroke="#e2e8f0"
                            strokeWidth={x === 0 ? 2 : 1}
                        />
                    ))}
                    {[0, maxY/4, maxY/2, maxY*3/4, maxY].map((y, i) => (
                        <line
                            key={`hgrid-${i}`}
                            x1={padding}
                            y1={toSvgY(y)}
                            x2={width - padding}
                            y2={toSvgY(y)}
                            stroke="#e2e8f0"
                            strokeWidth={y === 0 ? 2 : 1}
                        />
                    ))}

                    {/* Axes */}
                    <line
                        x1={padding}
                        y1={toSvgY(0)}
                        x2={width - padding}
                        y2={toSvgY(0)}
                        stroke="#475569"
                        strokeWidth={2}
                    />
                    <line
                        x1={toSvgX(0)}
                        y1={padding}
                        x2={toSvgX(0)}
                        y2={height - padding}
                        stroke="#475569"
                        strokeWidth={2}
                    />

                    {/* Axis labels */}
                    <text x={width - padding + 10} y={toSvgY(0) + 4} className="text-xs fill-slate-600">x</text>
                    <text x={toSvgX(0) + 5} y={padding - 5} className="text-xs fill-slate-600">y</text>

                    {/* Parabola */}
                    <motion.path
                        d={parabolaPath}
                        fill="none"
                        stroke={isCube ? "#0891b2" : "#7c3aed"}
                        strokeWidth={3}
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 0.8, ease: "easeInOut" }}
                    />

                    {/* Horizontal line y = p */}
                    <AnimatePresence>
                        {(phase === 'line' || phase === 'intersect' || phase === 'highlight') && (
                            <motion.line
                                x1={padding}
                                y1={toSvgY(targetValue)}
                                x2={width - padding}
                                y2={toSvgY(targetValue)}
                                stroke="#f59e0b"
                                strokeWidth={2}
                                strokeDasharray="6,4"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                            />
                        )}
                    </AnimatePresence>

                    {/* y = p label */}
                    {(phase === 'line' || phase === 'intersect' || phase === 'highlight') && (
                        <motion.text
                            x={width - padding + 5}
                            y={toSvgY(targetValue) + 4}
                            className="text-xs fill-amber-600 font-bold"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                        >
                            y={targetValue}
                        </motion.text>
                    )}

                    {/* Intersection points */}
                    {(phase === 'intersect' || phase === 'highlight') && (
                        <>
                            {/* Positive solution point */}
                            <motion.circle
                                cx={toSvgX(positiveSolution.x)}
                                cy={toSvgY(positiveSolution.y)}
                                r={8}
                                fill="#10b981"
                                stroke="white"
                                strokeWidth={2}
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                transition={{ type: "spring", stiffness: 300 }}
                            />

                            {/* Negative solution point (only for squares) */}
                            {!isCube && (
                                <motion.circle
                                    cx={toSvgX(negativeSolution.x)}
                                    cy={toSvgY(negativeSolution.y)}
                                    r={8}
                                    fill="#f43f5e"
                                    stroke="white"
                                    strokeWidth={2}
                                    initial={{ scale: 0 }}
                                    animate={{ scale: 1 }}
                                    transition={{ type: "spring", stiffness: 300, delay: 0.2 }}
                                />
                            )}
                        </>
                    )}

                    {/* Drop lines to x-axis */}
                    {phase === 'highlight' && (
                        <>
                            <motion.line
                                x1={toSvgX(positiveSolution.x)}
                                y1={toSvgY(positiveSolution.y)}
                                x2={toSvgX(positiveSolution.x)}
                                y2={toSvgY(0)}
                                stroke="#10b981"
                                strokeWidth={2}
                                strokeDasharray="4,4"
                                initial={{ pathLength: 0 }}
                                animate={{ pathLength: 1 }}
                            />
                            {!isCube && (
                                <motion.line
                                    x1={toSvgX(negativeSolution.x)}
                                    y1={toSvgY(negativeSolution.y)}
                                    x2={toSvgX(negativeSolution.x)}
                                    y2={toSvgY(0)}
                                    stroke="#f43f5e"
                                    strokeWidth={2}
                                    strokeDasharray="4,4"
                                    initial={{ pathLength: 0 }}
                                    animate={{ pathLength: 1 }}
                                    transition={{ delay: 0.2 }}
                                />
                            )}
                        </>
                    )}

                    {/* Solution labels on x-axis */}
                    {showLabels && (
                        <>
                            <motion.text
                                x={toSvgX(positiveSolution.x)}
                                y={toSvgY(0) + 18}
                                textAnchor="middle"
                                className="text-sm fill-emerald-600 font-bold"
                                initial={{ opacity: 0, y: -10 }}
                                animate={{ opacity: 1, y: 0 }}
                            >
                                +{solution}
                            </motion.text>
                            {!isCube && (
                                <motion.text
                                    x={toSvgX(negativeSolution.x)}
                                    y={toSvgY(0) + 18}
                                    textAnchor="middle"
                                    className="text-sm fill-rose-600 font-bold"
                                    initial={{ opacity: 0, y: -10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: 0.2 }}
                                >
                                    -{solution}
                                </motion.text>
                            )}
                        </>
                    )}
                </svg>

                {/* Curve label */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.5 }}
                    className={`absolute top-2 left-2 px-2 py-1 rounded text-xs font-bold text-white ${
                        isCube ? 'bg-cyan-600' : 'bg-purple-600'
                    }`}
                >
                    y = {isCube ? 'x³' : 'x²'}
                </motion.div>
            </div>

            {/* Explanation */}
            <AnimatePresence>
                {phase === 'highlight' && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`text-center px-6 py-3 rounded-xl ${
                            isCube
                                ? 'bg-cyan-50 border border-cyan-200'
                                : 'bg-purple-50 border border-purple-200'
                        }`}
                    >
                        <p className={`font-bold ${isCube ? 'text-cyan-800' : 'text-purple-800'}`}>
                            {isCube
                                ? `The curve y = x³ crosses y = ${targetValue} at ONE point!`
                                : `The parabola y = x² crosses y = ${targetValue} at TWO points!`
                            }
                        </p>
                        <p className={`text-sm mt-1 ${isCube ? 'text-cyan-600' : 'text-purple-600'}`}>
                            {isCube
                                ? `x = ${solution} is the only solution`
                                : `x = +${solution} and x = -${solution} are both solutions`
                            }
                        </p>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default ParabolaGraph;
