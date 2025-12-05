import React, { useState, useEffect, useRef } from 'react';
import { Operator } from '../types';
import { MousePointerClick, MoveHorizontal, AlertTriangle, Check, RotateCcw } from 'lucide-react';

interface NumberLineProps {
  targetValue: number;
  operator: Operator;
  isInteractive?: boolean;
  checkAnswer?: (val: number, op: Operator) => void;
  onError?: (reason: string) => void;
}

export const NumberLine: React.FC<NumberLineProps> = ({ targetValue, operator, isInteractive = false, checkAnswer, onError }) => {
  // Interaction State
  const [plotValue, setPlotValue] = useState<number | null>(null);
  const [isFilled, setIsFilled] = useState<boolean>(false); // false = open, true = closed
  const [direction, setDirection] = useState<'left' | 'right' | null>(null);
  
  // Visual State
  const svgRef = useRef<SVGSVGElement>(null);
  const [viewRange, setViewRange] = useState({ start: targetValue - 5, end: targetValue + 5 });

  // Initialize view centered on target
  useEffect(() => {
      setViewRange({ start: targetValue - 5, end: targetValue + 5 });
      // If not interactive (showing answer), set state immediately
      if (!isInteractive) {
          setPlotValue(targetValue);
          setIsFilled(operator === '>=' || operator === '<=');
          setDirection(operator === '>' || operator === '>=' ? 'right' : 'left');
      } else {
          // Reset for new problem
          setPlotValue(null);
          setIsFilled(false);
          setDirection(null);
      }
  }, [targetValue, operator, isInteractive]);

  // Config
  const width = 700;
  const height = 160;
  const padding = 50;
  const tickCount = viewRange.end - viewRange.start + 1;

  const scaleX = (val: number) => {
    return padding + ((val - viewRange.start) / (viewRange.end - viewRange.start)) * (width - (padding * 2));
  };

  // Interaction Handlers
  const handleTickClick = (val: number) => {
      if (!isInteractive) return;
      setPlotValue(val);
  };

  const handleSubmit = () => {
      if (!checkAnswer || !onError) return;

      // 1. Check if point is plotted
      if (plotValue === null) {
          alert("Plot a point on the number line first.");
          return;
      }

      // 2. Check Point Location
      if (plotValue !== targetValue) {
          onError(`Incorrect Boundary Point. You plotted ${plotValue}, but the solution is ${targetValue}.`);
          return;
      }

      // 3. Check Circle Type
      const shouldBeFilled = operator === '>=' || operator === '<=';
      if (isFilled !== shouldBeFilled) {
          onError(shouldBeFilled 
            ? `Incorrect Circle. The symbol '${operator}' includes the 'or equal to' line, so the circle must be SOLID.` 
            : `Incorrect Circle. The symbol '${operator}' does not equal the number, so the circle must be OPEN.`);
          return;
      }

      // 4. Check Direction
      const shouldBeRight = operator === '>' || operator === '>=';
      const userDirectionRight = direction === 'right';
      
      if (userDirectionRight !== shouldBeRight) {
          // Check for the common "variable on right" mistake
          onError(`Incorrect Shade Direction. Test a number in the shaded region. Does it make the inequality true?`);
          return;
      }

      // Reconstruct Operator for callback
      let constructedOp: Operator;
      if (direction === 'right') constructedOp = isFilled ? '>=' : '>';
      else constructedOp = isFilled ? '<=' : '<';

      checkAnswer(plotValue, constructedOp);
  };

  const ticks = Array.from({ length: tickCount }, (_, i) => viewRange.start + i);

  return (
    <div className="flex flex-col items-center select-none w-full max-w-3xl mx-auto">
      
      {/* Interactive Controls Panel */}
      {isInteractive && (
         <div className="w-full grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
             
             {/* Step 1: Circle Type */}
             <div className={`p-3 rounded-xl border-2 transition-all ${plotValue !== null ? 'bg-white border-slate-200' : 'bg-indigo-50 border-indigo-300'}`}>
                 <div className="text-[10px] font-bold uppercase text-slate-500 mb-2 flex items-center gap-1">
                    <div className="bg-slate-200 text-slate-600 w-4 h-4 rounded-full flex items-center justify-center">1</div>
                    Boundary Type
                 </div>
                 <div className="flex gap-2">
                     <button 
                        onClick={() => setIsFilled(false)}
                        className={`flex-1 py-2 rounded-lg text-xs font-bold border ${!isFilled ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-400 border-slate-200'}`}
                     >
                        Open ○
                     </button>
                     <button 
                        onClick={() => setIsFilled(true)}
                        className={`flex-1 py-2 rounded-lg text-xs font-bold border ${isFilled ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-400 border-slate-200'}`}
                     >
                        Closed ●
                     </button>
                 </div>
             </div>

             {/* Step 2: Direction */}
             <div className={`p-3 rounded-xl border-2 transition-all ${plotValue !== null ? 'bg-white border-slate-200' : 'opacity-50 border-slate-100'}`}>
                 <div className="text-[10px] font-bold uppercase text-slate-500 mb-2 flex items-center gap-1">
                    <div className="bg-slate-200 text-slate-600 w-4 h-4 rounded-full flex items-center justify-center">2</div>
                    Solution Set
                 </div>
                 <div className="flex gap-2">
                     <button 
                        onClick={() => setDirection('left')}
                        className={`flex-1 py-2 rounded-lg text-xs font-bold border ${direction === 'left' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-400 border-slate-200'}`}
                     >
                        ← Less
                     </button>
                     <button 
                        onClick={() => setDirection('right')}
                        className={`flex-1 py-2 rounded-lg text-xs font-bold border ${direction === 'right' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-400 border-slate-200'}`}
                     >
                        Greater →
                     </button>
                 </div>
             </div>

             {/* Step 3: Submit */}
             <div className="flex items-end">
                 <button 
                    onClick={handleSubmit}
                    disabled={plotValue === null || direction === null}
                    className="w-full h-[62px] bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-200 disabled:text-slate-400 text-white rounded-xl font-bold shadow-sm transition-all active:scale-95 flex flex-col items-center justify-center"
                 >
                    <span className="text-sm uppercase tracking-wider flex items-center gap-2">Check Graph <Check size={16}/></span>
                    <span className="text-[10px] opacity-80 font-normal normal-case">Did you verify with a test point?</span>
                 </button>
             </div>
         </div>
      )}

      {/* Graph SVG */}
      <div className="relative w-full overflow-hidden rounded-xl shadow-inner border border-slate-200 bg-white">
        
        {!plotValue && isInteractive && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
                <div className="bg-indigo-600/10 text-indigo-600 px-4 py-2 rounded-full text-sm font-bold animate-pulse border border-indigo-200">
                    Click a tick mark to plot the point
                </div>
            </div>
        )}

        <svg 
            ref={svgRef}
            width="100%" 
            viewBox={`0 0 ${width} ${height}`} 
            className="block w-full h-auto touch-pan-x"
        >
            {/* Axis Line */}
            <line x1={padding} y1={height / 2} x2={width - padding} y2={height / 2} stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
            
            {/* Arrows at ends */}
            <path d={`M ${padding} ${height/2} L ${padding+10} ${height/2-5} L ${padding+10} ${height/2+5} Z`} fill="#94a3b8"/>
            <path d={`M ${width-padding} ${height/2} L ${width-padding-10} ${height/2-5} L ${width-padding-10} ${height/2+5} Z`} fill="#94a3b8"/>

            {/* Ticks */}
            {ticks.map(t => {
                const xPos = scaleX(t);
                const isHovered = false; // Could add hover state if strictly needed
                return (
                    <g 
                        key={t} 
                        transform={`translate(${xPos}, ${height / 2})`}
                        onClick={() => handleTickClick(t)}
                        className={isInteractive ? "cursor-pointer hover:opacity-50" : ""}
                        style={{ transition: '0.2s' }}
                    >
                        <line y1="-8" y2="8" stroke="#64748b" strokeWidth="2" />
                        {/* Larger hit area for touch */}
                        <rect x="-10" y="-20" width="20" height="40" fill="transparent" />
                        <text y="30" textAnchor="middle" className="text-sm font-bold fill-slate-500" style={{fontSize: '14px'}}>{t}</text>
                    </g>
                );
            })}

            {/* The Student's Graph Construction */}
            {plotValue !== null && (
                <g>
                    {/* Shading Line */}
                    {direction && (
                        <line 
                            x1={scaleX(plotValue)} 
                            y1={height/2} 
                            x2={direction === 'right' ? width - padding : padding} 
                            y2={height/2} 
                            stroke={isInteractive ? "#4f46e5" : "#10b981"} 
                            strokeWidth="8" 
                            opacity="0.6"
                        />
                    )}
                    
                    {/* Arrow Head for Shading */}
                    {direction === 'right' && (
                        <polygon 
                            points={`${width-padding},${height/2 - 8} ${width-padding+16},${height/2} ${width-padding},${height/2 + 8}`} 
                            fill={isInteractive ? "#4f46e5" : "#10b981"} 
                            opacity="0.8"
                        />
                    )}
                    {direction === 'left' && (
                        <polygon 
                            points={`${padding},${height/2 - 8} ${padding-16},${height/2} ${padding},${height/2 + 8}`} 
                            fill={isInteractive ? "#4f46e5" : "#10b981"} 
                            opacity="0.8"
                        />
                    )}

                    {/* The Circle */}
                    <g 
                        transform={`translate(${scaleX(plotValue)}, ${height/2})`}
                    >
                        <circle r="18" fill="white" fillOpacity="0.8" /> 
                        <circle 
                            r="10" 
                            fill={isFilled ? (isInteractive ? "#4f46e5" : "#10b981") : "white"} 
                            stroke={isInteractive ? "#4f46e5" : "#10b981"} 
                            strokeWidth="4"
                        />
                    </g>
                </g>
            )}
        </svg>
      </div>
      
      {isInteractive && (
        <div className="mt-4 flex gap-2">
            <button onClick={() => { setPlotValue(null); setDirection(null); }} className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-600">
                <RotateCcw size={12}/> Reset Graph
            </button>
        </div>
      )}
    </div>
  );
};