
import React, { useMemo } from 'react';
import { DifficultyLevel } from '../types';
import { generateSquareEquationWorksheet, WorksheetProblem } from '../services/squareEquationsService';

interface PrintableWorksheetProps {
    level: DifficultyLevel;
}

const phaseNames = [
    "Discovery & Exploration",
    "Pattern Recognition",
    "Critical Thinking",
    "Real-World Applications",
    "Mastery Challenge"
];

const phaseDescriptions = [
    "Find the mystery numbers that square to each value!",
    "Use patterns to solve quickly. Remember: x² = p has TWO solutions!",
    "Think deeply - verify your answers and explain your reasoning.",
    "Apply square roots to real-world situations.",
    "Show your mastery of squares AND cubes!"
];

export const SquareEquationsWorksheet: React.FC<PrintableWorksheetProps> = ({ level }) => {
    // Generate 8 problems (2 per row, 4 rows) to fill the page perfectly
    const problems = useMemo(() => generateSquareEquationWorksheet(level, 8), [level]);

    // Calculate number line range based on problem values
    const getNumberLineRange = (p: WorksheetProblem) => {
        const maxVal = Math.max(Math.abs(p.positiveRoot), 6);
        const range = Math.ceil(maxVal / 2) * 2; // Round up to even number
        const ticks = [];
        for (let i = -range; i <= range; i += 2) {
            ticks.push(i);
        }
        return { range, ticks };
    };

    return (
        <div
            className="print-only-worksheet"
            style={{
                display: 'none',
            }}
        >
            <div
                className="worksheet-page-content"
                style={{
                    width: '8.5in',
                    minHeight: '10in',
                    padding: '0.4in 0.5in',
                    margin: '0 auto',
                    backgroundColor: 'white',
                    fontFamily: 'Georgia, serif',
                    color: 'black',
                    boxSizing: 'border-box',
                    pageBreakAfter: 'always',
                    breakAfter: 'page',
                }}
            >
                {/* Worksheet Header */}
                <div style={{
                    borderBottom: '2px solid black',
                    paddingBottom: '6px',
                    marginBottom: '12px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-end'
                }}>
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '2px' }}>
                            <img
                                src="https://centneracademy.com/wp-content/uploads/2021/04/Centner-Academy-full-color-transparent-png-1024x1024.png"
                                style={{ height: '28px', width: 'auto' }}
                                alt="Logo"
                            />
                            <h1 style={{ fontSize: '20px', fontWeight: 'bold', margin: 0 }}>AI Academy Math</h1>
                        </div>
                        <p style={{ fontSize: '13px', color: '#4b5563', fontWeight: 'bold', margin: 0 }}>
                            Phase {level}: {phaseNames[level - 1]}
                        </p>
                    </div>
                    <div style={{ textAlign: 'right', fontSize: '12px' }}>
                        <div style={{ marginBottom: '2px' }}>Name: _______________________</div>
                        <div>Date: _______________________</div>
                    </div>
                </div>

                {/* Key Concept Reminder */}
                <div style={{
                    backgroundColor: '#f0fdf4',
                    border: '1px solid #86efac',
                    padding: '8px 12px',
                    marginBottom: '12px',
                    borderRadius: '4px',
                }}>
                    <p style={{ fontWeight: 'bold', fontSize: '12px', margin: 0, marginBottom: '2px' }}>
                        {phaseDescriptions[level - 1]}
                    </p>
                    <p style={{ fontSize: '11px', color: '#166534', margin: 0 }}>
                        {level >= 4
                            ? '📐 x² = p → TWO solutions (±√p)  |  📦 x³ = q → ONE solution (∛q)'
                            : '💡 Remember: x² = p always has TWO solutions: x = +√p AND x = -√p'
                        }
                    </p>
                </div>

                {/* Problems - Single Column for Better Question Display */}
                <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px'
                }}>
                    {problems.map((p, idx) => {
                        const { range, ticks } = getNumberLineRange(p);
                        const isCube = p.equationType === 'cube';

                        return (
                            <div
                                key={idx}
                                style={{
                                    border: '1px solid #d1d5db',
                                    padding: '10px 14px',
                                    borderRadius: '6px',
                                    breakInside: 'avoid',
                                    backgroundColor: isCube ? '#faf5ff' : 'white',
                                }}
                            >
                                {/* Problem Number and Question */}
                                <div style={{
                                    display: 'flex',
                                    gap: '10px',
                                    marginBottom: '8px',
                                }}>
                                    <span style={{
                                        fontWeight: 'bold',
                                        fontSize: '14px',
                                        color: isCube ? '#7e22ce' : '#2563eb',
                                        minWidth: '22px'
                                    }}>
                                        {idx + 1}.
                                    </span>
                                    <div style={{ flex: 1 }}>
                                        <p style={{
                                            fontSize: '12px',
                                            lineHeight: '1.4',
                                            margin: 0,
                                            fontWeight: '500'
                                        }}>
                                            {p.question}
                                        </p>
                                    </div>
                                </div>

                                {/* Work Area and Answer Section */}
                                <div style={{
                                    display: 'flex',
                                    gap: '20px',
                                    marginTop: '6px',
                                    paddingTop: '6px',
                                    borderTop: '1px dashed #e5e7eb'
                                }}>
                                    {/* Work Space */}
                                    <div style={{ flex: 1 }}>
                                        <p style={{ fontSize: '9px', color: '#9ca3af', margin: '0 0 4px 0', textTransform: 'uppercase' }}>
                                            Show Your Work:
                                        </p>
                                        <div style={{
                                            height: '36px',
                                            border: '1px solid #e5e7eb',
                                            borderRadius: '4px',
                                            backgroundColor: '#fafafa'
                                        }}></div>
                                    </div>

                                    {/* Answer Box */}
                                    <div style={{ width: isCube ? '100px' : '160px' }}>
                                        <p style={{ fontSize: '9px', color: '#9ca3af', margin: '0 0 4px 0', textTransform: 'uppercase' }}>
                                            {isCube ? 'Solution:' : 'Solutions:'}
                                        </p>
                                        {isCube ? (
                                            <div style={{
                                                border: '2px solid #a855f7',
                                                borderRadius: '4px',
                                                padding: '4px 8px',
                                                fontFamily: 'monospace',
                                                fontSize: '13px',
                                                backgroundColor: '#faf5ff',
                                                textAlign: 'center'
                                            }}>
                                                x = _____
                                            </div>
                                        ) : (
                                            <div style={{ display: 'flex', gap: '8px' }}>
                                                <div style={{
                                                    flex: 1,
                                                    border: '2px solid #22c55e',
                                                    borderRadius: '4px',
                                                    padding: '4px 6px',
                                                    fontFamily: 'monospace',
                                                    fontSize: '12px',
                                                    backgroundColor: '#f0fdf4',
                                                    textAlign: 'center'
                                                }}>
                                                    x = +__
                                                </div>
                                                <div style={{
                                                    flex: 1,
                                                    border: '2px solid #f43f5e',
                                                    borderRadius: '4px',
                                                    padding: '4px 6px',
                                                    fontFamily: 'monospace',
                                                    fontSize: '12px',
                                                    backgroundColor: '#fff1f2',
                                                    textAlign: 'center'
                                                }}>
                                                    x = -__
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {/* Number Line (compact) */}
                                    <div style={{ width: '140px' }}>
                                        <p style={{ fontSize: '9px', color: '#9ca3af', margin: '0 0 4px 0', textTransform: 'uppercase' }}>
                                            Plot:
                                        </p>
                                        <div style={{ position: 'relative', height: '28px' }}>
                                            <div style={{
                                                position: 'absolute',
                                                top: '10px',
                                                left: '0',
                                                right: '0',
                                                height: '1px',
                                                backgroundColor: 'black'
                                            }}></div>
                                            {ticks.map((num) => (
                                                <div
                                                    key={num}
                                                    style={{
                                                        position: 'absolute',
                                                        left: `${((num + range) / (range * 2)) * 100}%`,
                                                        transform: 'translateX(-50%)',
                                                        display: 'flex',
                                                        flexDirection: 'column',
                                                        alignItems: 'center'
                                                    }}
                                                >
                                                    <div style={{
                                                        height: num === 0 ? '8px' : '5px',
                                                        width: num === 0 ? '2px' : '1px',
                                                        backgroundColor: 'black',
                                                        marginTop: num === 0 ? '6px' : '7px'
                                                    }}></div>
                                                    <span style={{
                                                        fontSize: '7px',
                                                        marginTop: '1px',
                                                        fontWeight: num === 0 ? 'bold' : 'normal'
                                                    }}>{num}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* Footer */}
                <div style={{
                    marginTop: '16px',
                    paddingTop: '8px',
                    borderTop: '1px solid #d1d5db',
                    textAlign: 'center',
                    fontSize: '10px',
                    color: '#9ca3af'
                }}>
                    <p style={{ margin: 0 }}>AI Academy @ Centner | MA.8.AR.2.3 | Solving x² = p & x³ = q</p>
                </div>
            </div>
        </div>
    );
};
