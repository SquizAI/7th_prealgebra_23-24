
import React, { useMemo } from 'react';
import { DifficultyLevel } from '../types';
import { generateOfflineWorksheet } from '../services/geminiService';

interface PrintableWorksheetProps {
    level: DifficultyLevel;
}

const phaseNames = [
    "Basic Inequalities",
    "Multiply/Divide Rules",
    "The Flip Rule",
    "Word Problems",
    "Cumulative Mastery"
];

export const PrintableWorksheet: React.FC<PrintableWorksheetProps> = ({ level }) => {
    // Generate 8 problems (2 per row, 4 rows) to fill the page perfectly
    const problems = useMemo(() => generateOfflineWorksheet(level, 8), [level]);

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
                    padding: '0.5in',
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
                    paddingBottom: '8px',
                    marginBottom: '16px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-end'
                }}>
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                            <img
                                src="https://centneracademy.com/wp-content/uploads/2021/04/Centner-Academy-full-color-transparent-png-1024x1024.png"
                                style={{ height: '32px', width: 'auto' }}
                                alt="Logo"
                            />
                            <h1 style={{ fontSize: '24px', fontWeight: 'bold', margin: 0 }}>AI Academy Math</h1>
                        </div>
                        <p style={{ fontSize: '14px', color: '#4b5563', fontWeight: 'bold', margin: 0 }}>
                            Unit: Two-Step Inequalities • Phase {level}: {phaseNames[level - 1]}
                        </p>
                    </div>
                    <div style={{ textAlign: 'right', fontSize: '14px' }}>
                        <div style={{ marginBottom: '4px' }}>Name: __________________________</div>
                        <div>Date: __________________________</div>
                    </div>
                </div>

                {/* Problems Grid - 2 Columns */}
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, 1fr)',
                    gap: '24px 32px'
                }}>
                    {problems.map((p, idx) => (
                        <div
                            key={idx}
                            style={{
                                border: '1px solid #e5e7eb',
                                padding: '12px',
                                borderRadius: '8px',
                                breakInside: 'avoid',
                            }}
                        >
                            <div style={{
                                display: 'flex',
                                gap: '8px',
                                marginBottom: '8px',
                                alignItems: 'center',
                                borderBottom: '1px solid #f3f4f6',
                                paddingBottom: '8px'
                            }}>
                                <span style={{ fontWeight: 'bold', fontSize: '18px', color: '#6b7280', width: '24px' }}>
                                    {idx + 1}.
                                </span>
                                <span style={{ fontFamily: 'monospace', fontSize: '20px', letterSpacing: '0.05em', fontWeight: 'bold' }}>
                                    {p.layout === 'constant-first'
                                        ? `${p.b} ${p.a > 0 ? '+' : '-'} ${Math.abs(p.a)}x ${p.operator} ${p.c}`
                                        : `${p.a}x ${p.b > 0 ? '+' : '-'} ${Math.abs(p.b)} ${p.operator} ${p.c}`
                                    }
                                </span>
                            </div>

                            {/* Work Area */}
                            <div style={{ marginBottom: '16px' }}>
                                <div style={{ height: '1px', backgroundColor: '#e5e7eb', width: '100%', marginBottom: '24px' }}></div>
                                <div style={{ height: '1px', backgroundColor: '#e5e7eb', width: '100%' }}></div>
                            </div>

                            {/* Number Line Graph Area */}
                            <div style={{ marginTop: '8px' }}>
                                <p style={{ fontSize: '10px', color: '#9ca3af', textTransform: 'uppercase', marginBottom: '4px' }}>
                                    Graph Your Solution on the Number Line
                                </p>
                                <div style={{ position: 'relative', height: '40px', marginTop: '8px' }}>
                                    {/* Main number line */}
                                    <div style={{
                                        position: 'absolute',
                                        top: '12px',
                                        left: '0',
                                        right: '0',
                                        height: '2px',
                                        backgroundColor: 'black'
                                    }}></div>
                                    {/* Arrow on left */}
                                    <div style={{
                                        position: 'absolute',
                                        top: '8px',
                                        left: '0',
                                        width: '0',
                                        height: '0',
                                        borderTop: '5px solid transparent',
                                        borderBottom: '5px solid transparent',
                                        borderRight: '8px solid black'
                                    }}></div>
                                    {/* Arrow on right */}
                                    <div style={{
                                        position: 'absolute',
                                        top: '8px',
                                        right: '0',
                                        width: '0',
                                        height: '0',
                                        borderTop: '5px solid transparent',
                                        borderBottom: '5px solid transparent',
                                        borderLeft: '8px solid black'
                                    }}></div>
                                    {/* Tick marks with numbers */}
                                    {[-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5].map((num) => (
                                        <div
                                            key={num}
                                            style={{
                                                position: 'absolute',
                                                left: `${((num + 5) / 10) * 85 + 7.5}%`,
                                                display: 'flex',
                                                flexDirection: 'column',
                                                alignItems: 'center'
                                            }}
                                        >
                                            <div style={{
                                                height: num === 0 ? '10px' : '6px',
                                                width: num === 0 ? '2px' : '1px',
                                                backgroundColor: 'black',
                                                marginTop: num === 0 ? '7px' : '9px'
                                            }}></div>
                                            <span style={{
                                                fontSize: '10px',
                                                fontWeight: num === 0 ? 'bold' : 'normal',
                                                marginTop: '2px'
                                            }}>{num}</span>
                                        </div>
                                    ))}
                                </div>
                                <p style={{ fontSize: '9px', color: '#9ca3af', marginTop: '4px', textAlign: 'center' }}>
                                    Use ● for included points, ○ for excluded points. Shade the solution region.
                                </p>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Footer */}
                <div style={{
                    marginTop: '24px',
                    paddingTop: '16px',
                    borderTop: '1px solid #d1d5db',
                    textAlign: 'center',
                    fontSize: '12px',
                    color: '#9ca3af'
                }}>
                    <p style={{ margin: 0 }}>AI Academy @ Centner | MA.8.AR.2.1 | Two-Step Inequalities</p>
                </div>
            </div>
        </div>
    );
};
