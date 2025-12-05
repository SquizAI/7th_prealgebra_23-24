
import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { InequalityState, Operator, Theme, SolveMetrics } from '../types';
import { ThreeBalanceScale } from './ThreeBalanceScale';
import { ArrowRight, Divide, Plus, Minus, Check, Book, Lightbulb, Map, ChevronDown, ChevronUp, History, XCircle, Activity, PenTool } from 'lucide-react';

interface SolverProps {
  initialState: InequalityState;
  onComplete: (metrics: SolveMetrics) => void;
  theme: Theme;
  question: string;
  level: number;
  hintsUsedCount: number;
}

type SolverStep = 'SELECT_TERM' | 'CHOOSE_OP' | 'INPUT_VAL' | 'CALC_RESULT';

export const InequalitySolver: React.FC<SolverProps> = ({ initialState, onComplete, theme, question, level, hintsUsedCount }) => {
  const [state, setState] = useState<InequalityState>(initialState);
  const [history, setHistory] = useState<InequalityState[]>([initialState]);
  const [message, setMessage] = useState<string>("Identify the constant term.");
  
  // Performance Tracking
  const [mistakes, setMistakes] = useState(0);
  const [stability, setStability] = useState(100);
  const startTime = useRef(Date.now());

  // UI State
  const [isMissionExpanded, setIsMissionExpanded] = useState(true);
  const [showMobileHistory, setShowMobileHistory] = useState(false);
  const [shake, setShake] = useState(false);

  // Interaction Flow State
  const [step, setStep] = useState<SolverStep>('SELECT_TERM');
  const [selectedTerm, setSelectedTerm] = useState<'a' | 'b' | null>(null);
  const [selectedOp, setSelectedOp] = useState<string | null>(null);
  
  // Input States
  const [inputValue, setInputValue] = useState('');
  const [resultValue, setResultValue] = useState('');
  
  const historyEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
      historyEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [history, showMobileHistory]);

  const activeTermClass = `bg-${theme.primaryColor}-100 ring-2 ring-${theme.primaryColor}-500 text-${theme.primaryColor}-900 font-black shadow-md transform scale-105`;

  useEffect(() => {
      setState(initialState);
      setHistory([initialState]);
      setMessage("Identify the constant term.");
      setMistakes(0);
      setStability(100);
      startTime.current = Date.now();
      resetInteraction();
      // Default to collapsed on mobile for subsequent problems
      setIsMissionExpanded(window.innerWidth > 768);
  }, [initialState]);

  const triggerError = (msg: string) => {
      setMessage(msg);
      setMistakes(m => m + 1);
      setStability(s => Math.max(0, s - 15)); 
      setShake(true);
      setTimeout(() => setShake(false), 500);
  };

  const resetInteraction = () => {
      setStep('SELECT_TERM');
      setSelectedTerm(null);
      setSelectedOp(null);
      setInputValue('');
      setResultValue('');
  };

  const handleTermClick = (term: 'a' | 'b') => {
      if (state.a === 1 && state.b === 0) return; 
      
      if (term === 'a' && state.b !== 0) {
          triggerError("🚫 STOP! Remove the constant first.");
          return;
      }
      
      setSelectedTerm(term);
      setStep('CHOOSE_OP');
      
      if (term === 'b') {
          setMessage(`Select the inverse operation for ${state.b > 0 ? '+' : ''}${state.b}.`);
      } else {
          setMessage(`Select the inverse operation for ${state.a}${state.variable}.`);
      }
  };

  const handleOpClick = (op: string) => {
      let requiredOp = '';
      
      if (selectedTerm === 'b') {
          requiredOp = state.b > 0 ? '-' : '+';
          
          if (op !== requiredOp) {
             triggerError(`🚫 Incorrect. ${op} does not cancel out ${state.b}.`);
             return;
          }
      } else if (selectedTerm === 'a') {
          requiredOp = '/';
          
          if (op !== requiredOp) {
             triggerError(`🚫 Incorrect. The coefficient implies multiplication. Use Division.`);
             return;
          }
      }

      setSelectedOp(op);
      setStep('INPUT_VAL');
      setInputValue('');
      setMessage(`Enter the value to ${op === '/' ? 'divide by' : op === '*' ? 'multiply by' : op === '+' ? 'add' : 'subtract'}.`);
  };

  const checkInverseInput = () => {
      const val = parseInt(inputValue);
      if (isNaN(val)) {
          triggerError("Enter a number.");
          return;
      }

      let correct = false;
      if (selectedTerm === 'b') {
          if (val < 0) {
              triggerError("🚫 Enter the positive magnitude.");
              return;
          }

          const absB = Math.abs(state.b);
          if (val === absB) correct = true;
          else {
             triggerError(`🚫 To cancel ${state.b}, you need ${absB}.`);
             return;
          }
      } else if (selectedTerm === 'a') {
          if (val === state.a) correct = true;
          else {
             triggerError(`🚫 Divide by the exact coefficient (${state.a}).`);
             return;
          }
      }

      if (correct) {
          setStep('CALC_RESULT');
          setResultValue('');
          setMessage(`Calculate the result for the right side. Write it down first!`);
      } else {
          triggerError("Incorrect value.");
      }
  };

  const checkCalculation = () => {
      const userResult = parseInt(resultValue);
      const val = parseInt(inputValue);
      
      if (isNaN(userResult)) return;

      let newState = { ...state };
      let calculatedRHS = 0;
      let flipSign = false;

      if (selectedTerm === 'b') {
          if (selectedOp === '-') {
              calculatedRHS = state.c - val;
              newState.b -= val; 
              newState.b = 0; 
              newState.c = calculatedRHS;
          } else if (selectedOp === '+') {
              calculatedRHS = state.c + val;
              newState.b += val; 
              newState.b = 0;
              newState.c = calculatedRHS;
          }
      } else if (selectedTerm === 'a') {
           if (val === 0) { triggerError("Undefined (Divide by zero)."); return; }
           calculatedRHS = state.c / val;
           newState.a /= val;
           newState.c = calculatedRHS;
           if (val < 0) flipSign = true;
      }

      if (userResult === calculatedRHS) {
           if (flipSign) {
               const flipMap: Record<Operator, Operator> = { '<': '>', '>': '<', '<=': '>=', '>=': '<=' };
               newState.operator = flipMap[newState.operator];
               setMessage("Negative Division Rule: FLIP the sign! 🔄");
           } else {
               setMessage("Step verified. Continue.");
           }
           
           setHistory([...history, newState]);
           setState(newState);
           resetInteraction();

           if (newState.a === 1 && newState.b === 0) {
               setTimeout(() => {
                   onComplete({
                       mistakes,
                       hintsUsed: hintsUsedCount,
                       timeTaken: (Date.now() - startTime.current) / 1000
                   });
               }, 1500);
           }
      } else {
          triggerError(`Check your math. ${state.c} ${selectedOp} ${val} is not ${userResult}.`);
      }
  };

  const MissionCard = ({ collapsible = false }) => (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col mb-2">
        <div 
            className={`bg-slate-50 px-4 py-3 border-b border-slate-100 flex items-center justify-between ${collapsible ? 'cursor-pointer active:bg-slate-100' : ''}`}
            onClick={() => collapsible && setIsMissionExpanded(!isMissionExpanded)}
        >
            <div className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-wider">
                <Map size={14} className="text-indigo-500"/> Real World Context
            </div>
            {collapsible && (
                <button className="text-slate-400">
                    {isMissionExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </button>
            )}
        </div>
        <AnimatePresence initial={false}>
            {(!collapsible || isMissionExpanded) && (
                <motion.div 
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                >
                    <div className="p-4 text-slate-800 font-medium text-sm md:text-base leading-relaxed">
                        {question}
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    </div>
  );

  const NotebookList = () => (
    <div className="space-y-4 p-4">
        {history.map((h, i) => (
            <div key={i} className="relative pl-4 group">
                <div className="absolute left-0 top-0 bottom-0 w-0.5 bg-slate-200 group-last:bg-emerald-500"></div>
                
                <div className="flex justify-between items-end mb-1">
                    <div className="text-[10px] font-bold text-slate-400 uppercase">Step {i + 1}</div>
                    {i < history.length - 1 && <Check size={14} className="text-emerald-500"/>}
                </div>
                
                <div className={`font-mono text-lg ${i === history.length - 1 ? 'text-slate-900 font-bold' : 'text-slate-400'}`}>
                    {h.layout === 'constant-first' ? (
                        <>
                            {h.b} {h.a > 0 ? `+ ${h.a}` : `- ${Math.abs(h.a)}`}{h.variable} {h.operator} {h.c}
                        </>
                    ) : (
                        <>
                            {h.a !== 1 ? h.a : ''}{h.variable} {h.b > 0 ? `+ ${h.b}` : h.b < 0 ? `- ${Math.abs(h.b)}` : ''} {h.operator} {h.c}
                        </>
                    )}
                </div>
            </div>
        ))}
        <div ref={historyEndRef} />
    </div>
  );
  
  // Mobile Responsive & Classroom Visibility Font Sizes
  const equationTextSize = "text-4xl md:text-6xl"; // Boosted for visibility
  
  const termA = (
     <motion.button
        key="term-a"
        onClick={() => step === 'SELECT_TERM' && handleTermClick('a')}
        className={`p-2 md:px-6 md:py-4 rounded-xl md:rounded-2xl ${equationTextSize} font-black font-mono transition-all duration-200 border-2 ${selectedTerm === 'a' ? activeTermClass + ' border-indigo-500' : 'border-transparent hover:bg-slate-50 text-slate-800'}`}
     >
         {state.a === 1 ? '' : state.a === -1 ? '-' : state.a}{state.variable}
     </motion.button>
  );

  const termB = state.b !== 0 ? (
    <motion.button
        key="term-b"
        onClick={() => step === 'SELECT_TERM' && handleTermClick('b')}
        className={`p-2 md:px-6 md:py-4 rounded-xl md:rounded-2xl ${equationTextSize} font-black font-mono transition-all duration-200 border-2 ${selectedTerm === 'b' ? activeTermClass + ' border-indigo-500' : 'border-transparent hover:bg-slate-50 text-slate-800'}`}
    >
        {state.layout === 'constant-first' ? (
            state.b
        ) : (
            <> {state.b > 0 ? '+' : '-'} {Math.abs(state.b)} </>
        )}
    </motion.button>
  ) : null;
  
  const termA_second = (
      <motion.button
        key="term-a-second"
        onClick={() => step === 'SELECT_TERM' && handleTermClick('a')}
        className={`p-2 md:px-6 md:py-4 rounded-xl md:rounded-2xl ${equationTextSize} font-black font-mono transition-all duration-200 border-2 ${selectedTerm === 'a' ? activeTermClass + ' border-indigo-500' : 'border-transparent hover:bg-slate-50 text-slate-800'}`}
     >
         {state.a > 0 ? '+' : '-'} {Math.abs(state.a)}{state.variable}
     </motion.button>
  );

  return (
    <div className="flex-1 w-full p-2 md:p-4 lg:p-6 max-w-[1800px] mx-auto flex flex-col lg:flex-row gap-4 lg:gap-6 min-h-0">
      
      {/* LEFT COLUMN - Hidden on mobile, handled by mobile header */}
      <div className="hidden lg:flex flex-col w-1/3 xl:w-1/4 gap-4 h-full overflow-hidden">
          <MissionCard />
          
          <div className="flex-1 bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col min-h-0">
             <div className="bg-slate-50 px-4 py-3 border-b border-slate-100 flex items-center gap-2">
                <Book size={14} className="text-indigo-500"/> 
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Notebook</span>
             </div>
             <div className="flex-1 overflow-y-auto relative">
                 <NotebookList />
             </div>
          </div>
      </div>

      {/* RIGHT COLUMN */}
      <div className="flex-1 flex flex-col gap-2 md:gap-4 h-full overflow-hidden">
         
         {/* Mobile Context/History Header */}
         <div className="lg:hidden flex flex-col shrink-0">
            <MissionCard collapsible={true} />
            
            <button 
                onClick={() => setShowMobileHistory(!showMobileHistory)}
                className="flex items-center justify-between bg-white p-3 rounded-xl border border-slate-200 text-xs font-bold text-slate-500 shadow-sm mb-2"
            >
                <span className="flex items-center gap-2"><History size={14}/> View Steps</span>
                <span className="bg-slate-100 px-2 py-0.5 rounded-full">{history.length}</span>
            </button>
            
            <AnimatePresence>
                {showMobileHistory && (
                    <motion.div 
                        initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }}
                        className="bg-white border border-slate-200 rounded-xl overflow-hidden mb-2"
                    >
                        <div className="max-h-40 overflow-y-auto">
                            <NotebookList />
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
         </div>

         {/* VISUALIZATION AREA */}
         <motion.div 
            animate={shake ? { x: [-5, 5, -5, 5, 0] } : {}}
            transition={{ duration: 0.4 }}
            className={`flex-1 relative min-h-[200px] md:min-h-[300px] bg-slate-900 rounded-2xl overflow-hidden shadow-inner border ${shake ? 'border-red-500' : 'border-slate-800'}`}
         >
             <div className="absolute inset-0 bg-gradient-to-b from-slate-800 to-slate-950"></div>
             
             <ThreeBalanceScale state={state} primaryColor={theme.primaryColor} />
             
             <div className="absolute top-4 right-4 z-10 flex flex-col items-end">
                 <div className="flex items-center gap-2 text-[10px] md:text-xs font-bold text-slate-400 uppercase mb-1">
                    <Activity size={12} /> Stability
                 </div>
                 <div className="w-24 md:w-32 h-1.5 md:h-2 bg-slate-800 rounded-full overflow-hidden border border-slate-700">
                     <motion.div 
                        animate={{ width: `${stability}%` }}
                        className={`h-full ${stability > 60 ? 'bg-emerald-500' : stability > 30 ? 'bg-yellow-500' : 'bg-red-500'}`}
                     />
                 </div>
             </div>

             <div className="absolute bottom-8 left-1/2 -translate-x-1/2 w-[90%] max-w-md text-center pointer-events-none z-10">
                <AnimatePresence mode="wait">
                    <motion.div 
                        key={message}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className={`inline-flex items-center gap-2 px-4 py-2 rounded-full shadow-lg border text-xs md:text-sm font-bold ${
                            shake ? 'bg-red-50 border-red-200 text-red-700' : 
                            'bg-white/90 backdrop-blur border-white/20 text-slate-800'
                        }`}
                    >
                        {shake ? <XCircle size={16} /> : <Lightbulb size={16} className="text-amber-500" />}
                        {message}
                    </motion.div>
                </AnimatePresence>
             </div>
         </motion.div>

         {/* INTERACTIVE CONTROLS */}
         <div className="shrink-0 bg-white rounded-2xl shadow-lg border border-slate-200 p-4 md:p-6 flex flex-col gap-4 relative z-10">
             
             <div className="flex flex-wrap justify-center items-center gap-1 md:gap-6 py-2">
                 {state.layout === 'constant-first' ? (
                     <>
                        {termB}
                        {termA_second}
                     </>
                 ) : (
                     <>
                        {termA}
                        {termB}
                     </>
                 )}

                 <div className={`${equationTextSize} font-black font-mono text-slate-400 mx-1 md:mx-4`}>
                     {state.operator}
                 </div>

                 <div className={`${equationTextSize} font-black font-mono text-slate-800`}>
                    {state.c}
                 </div>
             </div>

             <div className="h-20 md:h-32 bg-slate-50 rounded-xl border border-slate-200 relative overflow-hidden flex items-center justify-center">
                <AnimatePresence mode="wait">
                    {step === 'SELECT_TERM' && (
                        <motion.div 
                            initial={{opacity: 0}} animate={{opacity: 1}} exit={{opacity: 0}}
                            className="text-slate-400 font-bold text-xs md:text-lg flex items-center gap-2 text-center px-4"
                        >
                            Tap the equation above to start solving.
                        </motion.div>
                    )}

                    {step === 'CHOOSE_OP' && (
                        <motion.div initial={{y: 20}} animate={{y: 0}} exit={{y: -20}} className="flex gap-2 md:gap-4 w-full px-2 md:px-8 h-full items-center">
                            {['+', '-', '*', '/'].map(op => (
                                <button 
                                    key={op}
                                    onClick={() => handleOpClick(op)} 
                                    className="flex-1 h-14 md:h-20 rounded-xl bg-white border-b-4 border-slate-200 active:border-b-0 active:translate-y-1 transition-all text-2xl md:text-3xl font-bold text-slate-700 hover:text-indigo-600 hover:border-indigo-200 shadow-sm flex items-center justify-center"
                                >
                                    {op === '*' ? '×' : op === '/' ? <Divide /> : op === '+' ? <Plus /> : <Minus />}
                                </button>
                            ))}
                        </motion.div>
                    )}

                    {step === 'INPUT_VAL' && (
                        <motion.div initial={{y: 20}} animate={{y: 0}} exit={{y: -20}} className="flex items-center gap-2 md:gap-3 w-full max-w-md px-4 justify-center">
                            <div className="h-12 w-12 md:h-16 md:w-16 rounded-xl bg-indigo-600 text-white flex items-center justify-center text-xl md:text-2xl font-bold shadow-lg shrink-0">
                                {selectedOp === '/' ? '÷' : selectedOp === '*' ? '×' : selectedOp}
                            </div>
                            <input 
                                type="number" 
                                value={inputValue}
                                onChange={e => setInputValue(e.target.value)}
                                className="w-24 md:w-32 flex-1 h-12 md:h-16 text-2xl md:text-4xl font-bold text-center border-2 border-slate-200 rounded-xl focus:border-indigo-500 outline-none bg-white text-slate-900"
                                placeholder="#"
                                autoFocus
                            />
                            <button 
                                onClick={checkInverseInput} 
                                disabled={!inputValue} 
                                className="h-12 w-12 md:h-16 md:w-16 rounded-xl bg-slate-900 text-white flex items-center justify-center disabled:opacity-50"
                            >
                                <ArrowRight size={24}/>
                            </button>
                        </motion.div>
                    )}

                    {step === 'CALC_RESULT' && (
                        <motion.div initial={{y: 20}} animate={{y: 0}} exit={{y: -20}} className="flex items-center justify-between w-full max-w-lg px-4 gap-2 md:gap-3">
                             <div className="flex items-center gap-1 md:gap-2 text-xs md:text-xl font-mono font-bold text-slate-500">
                                <PenTool size={12} className="text-indigo-500 animate-bounce md:w-4 md:h-4" />
                                {state.c} {selectedOp === '/' ? '÷' : selectedOp === '*' ? '×' : selectedOp} {inputValue} = 
                            </div>
                            <input 
                                type="number" 
                                value={resultValue}
                                onChange={e => setResultValue(e.target.value)}
                                className="w-20 md:w-32 h-12 md:h-16 text-lg md:text-3xl font-bold text-center border-2 border-emerald-400 rounded-xl text-emerald-900 focus:outline-none bg-white"
                                placeholder="?"
                                autoFocus
                            />
                             <button onClick={checkCalculation} disabled={!resultValue} className="h-12 md:h-16 px-3 md:px-6 rounded-xl bg-emerald-500 text-white font-bold shadow-lg shadow-emerald-500/20 text-sm md:text-base">
                                Verify
                            </button>
                        </motion.div>
                    )}
                </AnimatePresence>
             </div>
         </div>
      </div>
    </div>
  );
};
