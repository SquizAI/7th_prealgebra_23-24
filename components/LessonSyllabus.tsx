
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LessonStage, AgendaPhase } from '../types';
import { Clock, CheckCircle2, Timer, ChevronDown, Calendar } from 'lucide-react';

interface LessonSyllabusProps {
  currentPhaseIndex: number;
  elapsedSeconds: number;
}

export const LessonSyllabus: React.FC<LessonSyllabusProps> = ({ currentPhaseIndex, elapsedSeconds }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const agenda: AgendaPhase[] = [
    {
      id: 'p1',
      title: 'Basic Inequalities',
      durationMinutes: 15,
      description: 'Positive numbers only. No flip rule yet.',
      videoTitle: 'Basic Two-Step',
      videoDuration: '10:12'
    },
    {
      id: 'p2',
      title: 'Multiply/Divide Rules',
      durationMinutes: 15,
      description: 'Understand WHY we flip. Visual proof.',
      videoTitle: 'Why Flip the Sign?',
      videoDuration: '4:05'
    },
    {
      id: 'p3',
      title: 'The Flip Rule',
      durationMinutes: 15,
      description: 'Practice two-step inequalities with negative coefficients.',
      videoTitle: 'Negative Coefficients',
      videoDuration: '10:45'
    },
    {
      id: 'p4',
      title: 'Word Problems',
      durationMinutes: 20,
      description: 'Budget scenarios, Temperature, Real-world context.',
      videoTitle: 'Inequality Word Problems',
      videoDuration: '12:20'
    },
    {
      id: 'p5',
      title: 'Mastery Exam',
      durationMinutes: 25,
      description: 'Cumulative review of all topics.',
      videoTitle: 'Course Review',
      videoDuration: '05:00'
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
                <Calendar size={10} /> Lesson 22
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
                    isActive ? 'bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.8)] ring-1 ring-white/30' : 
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
                  <h3 className="text-sm font-black uppercase flex items-center gap-2 tracking-wider text-indigo-400">
                     Lesson 22
                  </h3>
                  <p className="text-lg font-bold mt-1">Two-Step Inequalities</p>
                  <p className="text-xs text-slate-400 font-medium">MA.8.AR.2.2 • 90 Min Block</p>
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
                        isActive ? 'bg-white border-indigo-200 shadow-sm' : 
                        isPast ? 'bg-emerald-50/50 border-emerald-100' : 
                        'bg-transparent border-transparent opacity-60'
                     }`}>
                        <div className="shrink-0">
                            {isPast ? <CheckCircle2 className="text-emerald-500" size={20} /> :
                             isActive ? <Timer className="text-indigo-600 animate-pulse" size={20} /> :
                             <div className="w-5 h-5 rounded-full border-2 border-slate-300 flex items-center justify-center text-[10px] font-bold text-slate-400">{idx + 1}</div>
                            }
                        </div>
                        <div className="flex-1">
                            <div className="flex justify-between items-center">
                                <h4 className={`text-sm font-bold ${isActive ? 'text-indigo-900' : isPast ? 'text-slate-600' : 'text-slate-400'}`}>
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
