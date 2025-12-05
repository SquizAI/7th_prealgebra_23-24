
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AgendaPhase } from '../types';
import { CheckCircle2, Timer, ChevronDown, Calendar } from 'lucide-react';

interface LessonSyllabusProps {
  currentPhaseIndex: number;
  elapsedSeconds: number;
}

export const SquareEquationsSyllabus: React.FC<LessonSyllabusProps> = ({ currentPhaseIndex, elapsedSeconds }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const agenda: AgendaPhase[] = [
    {
      id: 'p1',
      title: 'Square Roots Intro',
      durationMinutes: 12,
      description: 'What is a square root? Understanding the radical symbol.',
      videoTitle: 'Introduction to Square Roots',
      videoDuration: '5:23'
    },
    {
      id: 'p2',
      title: 'Perfect Squares',
      durationMinutes: 15,
      description: 'Memorize perfect squares 1-225. Recognize patterns.',
      videoTitle: 'Exponents and Square Roots',
      videoDuration: '11:08'
    },
    {
      id: 'p3',
      title: 'Solving x² = p',
      durationMinutes: 15,
      description: 'Take square root of both sides. Remember ± gives TWO solutions!',
      videoTitle: 'Solving x² = p Equations',
      videoDuration: '4:47'
    },
    {
      id: 'p4',
      title: 'Real-World Problems',
      durationMinutes: 18,
      description: 'Area problems, distance, and practical applications.',
      videoTitle: 'Square Root Applications',
      videoDuration: '4:47'
    },
    {
      id: 'p5',
      title: 'Mastery Exam',
      durationMinutes: 20,
      description: 'Cumulative review: squares, roots, and solving equations.',
      videoTitle: 'Mastery Review',
      videoDuration: '5:00'
    }
  ];

  const currentPhase = agenda[currentPhaseIndex] || agenda[0];
  const elapsedMinutes = Math.floor(elapsedSeconds / 60);

  return (
    <div className="relative z-40">
      {/* Compact Bar */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex items-center gap-4 bg-slate-800/80 hover:bg-slate-800 border border-slate-600 rounded-full px-5 py-2 transition-all shadow-xl backdrop-blur-md"
      >
        <div className="flex flex-col items-start">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                <Calendar size={10} /> Lesson 23
            </div>
            <div className="text-sm font-bold text-white leading-none mt-0.5">
                {currentPhase.title}
            </div>
        </div>

        <div className="h-6 w-px bg-slate-600 mx-1"></div>

        <div className="flex items-center gap-1.5">
          {agenda.map((phase, idx) => {
            const isActive = idx === currentPhaseIndex;
            const isPast = idx < currentPhaseIndex;
            return (
              <div key={phase.id} className="relative flex flex-col items-center">
                 <div className={`h-2 w-6 md:w-8 rounded-full transition-all duration-500 ${
                    isPast ? 'bg-emerald-500' :
                    isActive ? 'bg-purple-500 shadow-[0_0_10px_rgba(168,85,247,0.8)] ring-1 ring-white/30' :
                    'bg-slate-700'
                 }`} />
              </div>
            );
          })}
        </div>

        <ChevronDown size={14} className={`text-slate-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`}/>
      </button>

      {/* Expanded Syllabus Details */}
      <AnimatePresence>
        {isExpanded && (
          <>
            <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40" onClick={() => setIsExpanded(false)} />
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              className="absolute top-16 left-1/2 -translate-x-1/2 w-[90vw] max-w-md bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden z-50"
            >
              <div className="bg-slate-900 p-5 border-b border-slate-800 flex justify-between items-start text-white">
                <div>
                  <h3 className="text-sm font-black uppercase flex items-center gap-2 tracking-wider text-purple-400">
                     Lesson 23
                  </h3>
                  <p className="text-lg font-bold mt-1">Solving x² = p Equations</p>
                  <p className="text-xs text-slate-400 font-medium">MA.8.AR.2.3 • 80 Min Block</p>
                </div>
                <div className="text-right">
                   <div className="text-[10px] font-bold text-slate-500 uppercase">Time Open</div>
                   <div className="text-xl font-mono font-bold text-white leading-none mt-1">
                     {elapsedMinutes}m
                   </div>
                </div>
              </div>

              <div className="p-2 bg-slate-50">
                 {agenda.map((phase, idx) => {
                   const isActive = idx === currentPhaseIndex;
                   const isPast = idx < currentPhaseIndex;
                   return (
                     <div key={phase.id} className={`p-3 mb-1 rounded-lg flex items-center gap-3 border transition-colors ${
                        isActive ? 'bg-white border-purple-200 shadow-sm' :
                        isPast ? 'bg-emerald-50/50 border-emerald-100' :
                        'bg-transparent border-transparent opacity-60'
                     }`}>
                        <div className="shrink-0">
                            {isPast ? <CheckCircle2 className="text-emerald-500" size={20} /> :
                             isActive ? <Timer className="text-purple-600 animate-pulse" size={20} /> :
                             <div className="w-5 h-5 rounded-full border-2 border-slate-300 flex items-center justify-center text-[10px] font-bold text-slate-400">{idx + 1}</div>
                            }
                        </div>
                        <div className="flex-1">
                            <div className="flex justify-between items-center">
                                <h4 className={`text-sm font-bold ${isActive ? 'text-purple-900' : isPast ? 'text-slate-600' : 'text-slate-400'}`}>
                                    {phase.title}
                                </h4>
                                <span className="text-[10px] font-mono font-bold text-slate-400 bg-slate-200 px-1.5 py-0.5 rounded">{phase.durationMinutes}m</span>
                            </div>
                            <p className="text-xs text-slate-500 leading-tight mt-0.5">{phase.description}</p>
                        </div>
                     </div>
                   );
                 })}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};
