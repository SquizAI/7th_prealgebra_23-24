
import React, { useState, useEffect, useMemo } from 'react';
import { InequalityProblem, SquareEquationProblem, LessonStage, Operator, DifficultyLevel, SolveMetrics, LessonType } from './types';
import { VideoPlayer } from './components/VideoPlayer';
import { InequalitySolver } from './components/InequalitySolver';
import { NumberLine } from './components/NumberLine';
import { LessonSyllabus } from './components/LessonSyllabus';
import { PrintableWorksheet } from './components/PrintableWorksheet';
import { SquareEquationsVideoPlayer } from './components/SquareEquationsVideoPlayer';
import { SquareEquationsSyllabus } from './components/SquareEquationsSyllabus';
import { SquareEquationsWorksheet } from './components/SquareEquationsWorksheet';
import { SquareEquationsSolverEnhanced } from './components/SquareEquationsSolverEnhanced';
import { TeacherDashboard } from './components/TeacherDashboard';
import { generateProblemForPhase } from './services/geminiService';
import { generateSquareEquationProblem } from './services/squareEquationsService';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, ArrowRight, ArrowLeft, RefreshCw, Printer, Zap, Trophy, ChevronRight, Settings, Lock, CheckCircle, Loader2, Youtube, Home, FileSpreadsheet, Flame, Award, Star } from 'lucide-react';

interface StudentGrade {
    lessonType: LessonType;
    phase: number;
    problem: number;
    score: number;
    mistakes: number;
    hintsUsed: number;
    timestamp: Date;
}

interface StoredStudentData {
    studentName: string;
    grades: StudentGrade[];
    lastSession: string;
}

// Helper to load all student data from localStorage
const loadAllStudentData = (): StoredStudentData[] => {
    try {
        const data = localStorage.getItem('aiAcademy_allStudents');
        return data ? JSON.parse(data) : [];
    } catch {
        return [];
    }
};

// Helper to save student data to localStorage
const saveStudentData = (studentName: string, grades: StudentGrade[]) => {
    try {
        const allStudents = loadAllStudentData();
        const existingIndex = allStudents.findIndex(s => s.studentName.toLowerCase() === studentName.toLowerCase());

        const studentData: StoredStudentData = {
            studentName,
            grades,
            lastSession: new Date().toISOString()
        };

        if (existingIndex >= 0) {
            // Merge grades with existing student
            allStudents[existingIndex] = {
                ...studentData,
                grades: [...allStudents[existingIndex].grades, ...grades.filter(g =>
                    !allStudents[existingIndex].grades.some(eg =>
                        eg.timestamp.toString() === g.timestamp.toString()
                    )
                )]
            };
        } else {
            allStudents.push(studentData);
        }

        localStorage.setItem('aiAcademy_allStudents', JSON.stringify(allStudents));
    } catch (e) {
        console.error('Error saving student data:', e);
    }
};

const App: React.FC = () => {
  const [stage, setStage] = useState<LessonStage>(LessonStage.LANDING);
  const [currentLesson, setCurrentLesson] = useState<LessonType>('inequalities');
  const [currentProblem, setCurrentProblem] = useState<InequalityProblem | null>(null);
  const [currentSquareProblem, setCurrentSquareProblem] = useState<SquareEquationProblem | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Student identification
  const [studentName, setStudentName] = useState<string>('');
  const [showNameEntry, setShowNameEntry] = useState(false);
  const [nameInput, setNameInput] = useState('');

  // 5-Phase Lesson State with 80% Mastery Requirement
  const [currentPhaseIndex, setCurrentPhaseIndex] = useState(0);
  const MIN_PROBLEMS = 5; // Minimum problems before checking mastery
  const MAX_PROBLEMS = 10; // Maximum problems before moving on regardless
  const MASTERY_THRESHOLD = 80; // 80% score required to advance
  const [phaseProgress, setPhaseProgress] = useState(1);
  const [phaseScores, setPhaseScores] = useState<number[]>([]); // Track scores in current phase
  const [showMasteryProgress, setShowMasteryProgress] = useState(false);

  // Smart student rewards - track consecutive perfect scores
  const [consecutivePerfects, setConsecutivePerfects] = useState(0);
  const [questionsSkipped, setQuestionsSkipped] = useState(0);

  const [streak, setStreak] = useState(0);
  const [masteryPoints, setMasteryPoints] = useState(0);
  const [lastMetrics, setLastMetrics] = useState<SolveMetrics | null>(null);

  const [hintCount, setHintCount] = useState(0);
  const [loadingProblem, setLoadingProblem] = useState(false);
  const [showTeacherMenu, setShowTeacherMenu] = useState(false);
  const [teacherUnlocked, setTeacherUnlocked] = useState(false);
  const [showPasswordPrompt, setShowPasswordPrompt] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');

  // Square Equations specific state
  const [userPositiveAnswer, setUserPositiveAnswer] = useState('');
  const [userNegativeAnswer, setUserNegativeAnswer] = useState('');
  const [showFeedback, setShowFeedback] = useState<'correct' | 'incorrect' | null>(null);
  const [mistakes, setMistakes] = useState(0);

  // Grade tracking and teacher dashboard
  const [studentGrades, setStudentGrades] = useState<StudentGrade[]>([]);
  const [showTeacherDashboard, setShowTeacherDashboard] = useState(false);
  const [worksheetPhases, setWorksheetPhases] = useState<number[]>([1]);
  const [worksheetLesson, setWorksheetLesson] = useState<LessonType>(currentLesson);

  // Badges and achievements
  const [earnedBadges, setEarnedBadges] = useState<string[]>([]);
  const [showBadgeEarned, setShowBadgeEarned] = useState<string | null>(null);

  // Calculate current phase mastery percentage
  const calculatePhaseMastery = () => {
    if (phaseScores.length === 0) return 0;
    const total = phaseScores.reduce((sum, s) => sum + s, 0);
    return Math.round(total / phaseScores.length);
  };

  // Check if student has achieved mastery
  const hasMastery = () => {
    if (phaseScores.length < MIN_PROBLEMS) return false;
    return calculatePhaseMastery() >= MASTERY_THRESHOLD;
  };

  // Check if we should move to next phase
  const shouldAdvancePhase = () => {
    // Always advance if max problems reached
    if (phaseScores.length >= MAX_PROBLEMS) return true;
    // Advance if minimum problems done AND mastery achieved
    if (phaseScores.length >= MIN_PROBLEMS && hasMastery()) return true;
    return false;
  };

  // Award badges based on achievements
  const checkForBadges = (score: number, mistakeCount: number, hintsUsedCount: number) => {
    const newBadges: string[] = [];

    // Perfect Score badge
    if (score === 100 && !earnedBadges.includes('perfect_solve')) {
      newBadges.push('perfect_solve');
    }

    // Speed Demon - 5 consecutive perfects
    if (consecutivePerfects >= 5 && !earnedBadges.includes('speed_demon')) {
      newBadges.push('speed_demon');
    }

    // Phase Master - 80% or higher for a phase
    if (hasMastery() && !earnedBadges.includes(`phase_${currentPhaseIndex + 1}_master`)) {
      newBadges.push(`phase_${currentPhaseIndex + 1}_master`);
    }

    // No Hints Hero - Complete 5 problems without hints
    const noHintProblems = studentGrades.filter(g => g.hintsUsed === 0).length;
    if (noHintProblems >= 5 && !earnedBadges.includes('no_hints_hero')) {
      newBadges.push('no_hints_hero');
    }

    // Streak badges
    if (streak >= 3 && !earnedBadges.includes('streak_3')) {
      newBadges.push('streak_3');
    }
    if (streak >= 5 && !earnedBadges.includes('streak_5')) {
      newBadges.push('streak_5');
    }
    if (streak >= 10 && !earnedBadges.includes('streak_10')) {
      newBadges.push('streak_10');
    }

    if (newBadges.length > 0) {
      setEarnedBadges(prev => [...prev, ...newBadges]);
      setShowBadgeEarned(newBadges[0]); // Show first new badge
      setTimeout(() => setShowBadgeEarned(null), 3000);
    }
  };

  // Badge display info
  const badgeInfo: Record<string, { emoji: string; title: string; desc: string }> = {
    'perfect_solve': { emoji: '🏆', title: 'Perfect Solve!', desc: 'Got 100% on a problem' },
    'speed_demon': { emoji: '⚡', title: 'Speed Demon', desc: '5 perfect solves in a row' },
    'phase_1_master': { emoji: '🥉', title: 'Phase 1 Master', desc: 'Mastered Phase 1' },
    'phase_2_master': { emoji: '🥈', title: 'Phase 2 Master', desc: 'Mastered Phase 2' },
    'phase_3_master': { emoji: '🥇', title: 'Phase 3 Master', desc: 'Mastered Phase 3' },
    'phase_4_master': { emoji: '💎', title: 'Phase 4 Master', desc: 'Mastered Phase 4' },
    'phase_5_master': { emoji: '👑', title: 'Phase 5 Master', desc: 'Mastered Final Phase' },
    'no_hints_hero': { emoji: '🧠', title: 'No Hints Hero', desc: 'Solved 5 problems without hints' },
    'streak_3': { emoji: '🔥', title: 'On Fire!', desc: '3 correct in a row' },
    'streak_5': { emoji: '💫', title: 'Blazing!', desc: '5 correct in a row' },
    'streak_10': { emoji: '🌟', title: 'Unstoppable!', desc: '10 correct in a row' },
  };

  // Update worksheetLesson when currentLesson changes
  useEffect(() => {
    setWorksheetLesson(currentLesson);
  }, [currentLesson]);

  useEffect(() => {
    const timer = setInterval(() => {
        setElapsedSeconds(prev => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Phase Data for Inequalities (Lesson 22)
  const inequalitiesPhaseDetails = [
      {
          title: "Basic Inequalities",
          desc: "Math with Mr. J: Learn to solve two-step inequalities just like equations. Positive numbers only.",
          dur: "15m",
          video: "Solving Two-Step Inequalities"
      },
      {
          title: "Multiply/Divide Rules",
          desc: "Math with Mr. J: What happens when you multiply or divide inequalities? The crucial rules.",
          dur: "15m",
          video: "Multiplying and Dividing Inequalities"
      },
      {
          title: "The Flip Rule",
          desc: "Math with Mr. J: Putting it together. Solving two-step inequalities that require flipping the sign.",
          dur: "15m",
          video: "Two-Step with Flip Rule"
      },
      {
          title: "Word Problems",
          desc: "Math with Mr. J: Apply your skills to real-world scenarios like budgeting and temperature.",
          dur: "20m",
          video: "Inequality Word Problems"
      },
      {
          title: "Cumulative Mastery",
          desc: "Final Exam: A mix of all previous concepts. Prove you are ready for the next grade level!",
          dur: "25m",
          video: "Course Review"
      }
  ];

  // Phase Data for Square Equations (Lesson 23)
  const squareEquationsPhaseDetails = [
      {
          title: "Square Roots Intro",
          desc: "Khan Academy: What is a square root? Learn the radical symbol and how square roots are the inverse of squaring.",
          dur: "12m",
          video: "Introduction to Square Roots"
      },
      {
          title: "Perfect Squares",
          desc: "Math Antics: Master perfect squares from 1² to 15². Recognize patterns and calculate square roots mentally.",
          dur: "15m",
          video: "Exponents and Square Roots"
      },
      {
          title: "Solving x² = p",
          desc: "The key insight: x² = p has TWO solutions! x = +√p AND x = -√p. Always remember ±!",
          dur: "15m",
          video: "Solving x² = p Equations"
      },
      {
          title: "Real-World Problems",
          desc: "Apply your skills: Area of squares, Pythagorean theorem, and practical square root applications.",
          dur: "18m",
          video: "Square Root Applications"
      },
      {
          title: "Cumulative Mastery",
          desc: "Final Exam: Perfect squares up to 225, solving x²=p, and determining both solutions!",
          dur: "20m",
          video: "Mastery Review"
      }
  ];

  const phaseDetails = currentLesson === 'inequalities' ? inequalitiesPhaseDetails : squareEquationsPhaseDetails;

  const solvedState = useMemo(() => {
      if (!currentProblem) return { val: 0, op: '>' as Operator };
      const { a, b, c, operator } = currentProblem.initialState;
      const val = (c - b) / a;
      let op = operator;
      if (a < 0) {
          const flipMap: Record<string, Operator> = { '<': '>', '>': '<', '<=': '>=', '>=': '<=' };
          op = flipMap[operator] || operator;
      }
      return { val, op };
  }, [currentProblem]);

  const selectLesson = (lesson: LessonType) => {
      setCurrentLesson(lesson);
      setCurrentPhaseIndex(0);
      setPhaseProgress(1);
      setMasteryPoints(0);
      setStreak(0);
      setElapsedSeconds(0);
      setConsecutivePerfects(0);
      setQuestionsSkipped(0);

      // Require student name before starting
      if (!studentName) {
          setShowNameEntry(true);
      } else {
          setStage(LessonStage.LESSON_SELECT);
      }
  };

  const handleNameSubmit = () => {
      if (nameInput.trim().length >= 2) {
          setStudentName(nameInput.trim());
          setShowNameEntry(false);
          setNameInput('');
          setStage(LessonStage.LESSON_SELECT);
      }
  };

  const startPhase = (phaseIdx: number) => {
      setCurrentPhaseIndex(phaseIdx);
      setPhaseProgress(1);
      setPhaseScores([]); // Reset scores for new phase
      setStage(LessonStage.PHASE_INTRO);
  };

  const enterVideo = () => {
      setStage(LessonStage.VIDEO);
  };

  const startLab = async () => {
      setLoadingProblem(true);
      setUserPositiveAnswer('');
      setUserNegativeAnswer('');
      setShowFeedback(null);
      setMistakes(0);
      try {
        if (currentLesson === 'inequalities') {
          const prob = await generateProblemForPhase(currentPhaseIndex);
          if (prob) {
              setCurrentProblem(prob);
              setStage(LessonStage.INTERACTIVE_SOLVER);
              setHintCount(0);
          }
        } else {
          const prob = await generateSquareEquationProblem(currentPhaseIndex);
          if (prob) {
              setCurrentSquareProblem(prob);
              setStage(LessonStage.INTERACTIVE_SOLVER);
              setHintCount(0);
          }
        }
      } catch (e) {
          console.error("Error starting lab:", e);
      } finally {
        setLoadingProblem(false);
      }
  };

  const handleSolverComplete = (metrics: SolveMetrics) => {
      setLastMetrics(metrics);
      let score = 100 - (metrics.mistakes * 15) - (metrics.hintsUsed * 25);
      if (score < 0) score = 0;
      setMasteryPoints(prev => Math.min(prev + score, 5000));

      // Record the grade
      recordGrade(score, metrics.mistakes, metrics.hintsUsed);

      if (metrics.mistakes === 0 && metrics.hintsUsed === 0) setStreak(prev => prev + 1);
      else setStreak(0);
      setStage(LessonStage.GRAPHING);
  };

  const handleGraphError = (reason: string) => {
      setMasteryPoints(prev => Math.max(0, prev - 50));
      setStreak(0);
      alert(`⚠️ Mastery Check Failed: ${reason}`);
  };

  const checkGraph = (val: number, op: Operator) => {
      if (!currentProblem) return;
      const { val: expectedVal, op: expectedOp } = solvedState;
      if (Math.abs(val - expectedVal) < 0.01 && op === expectedOp) {
          if (phaseProgress >= PROBLEMS_PER_PHASE) {
              setStage(LessonStage.PHASE_COMPLETE);
          } else {
              setPhaseProgress(prev => prev + 1);
              startLab();
          }
      } else {
          handleGraphError("Incorrect solution represented.");
      }
  };

  // Square equation answer checker
  const checkSquareAnswer = () => {
    if (!currentSquareProblem) return;

    const posAnswer = parseFloat(userPositiveAnswer);
    const negAnswer = parseFloat(userNegativeAnswer);

    const isCorrect =
      Math.abs(posAnswer - currentSquareProblem.positiveRoot) < 0.01 &&
      Math.abs(negAnswer - currentSquareProblem.negativeRoot) < 0.01;

    if (isCorrect) {
      setShowFeedback('correct');
      let score = 100 - (mistakes * 20) - (hintCount * 25);
      if (score < 0) score = 0;
      setMasteryPoints(prev => Math.min(prev + score, 5000));

      if (mistakes === 0 && hintCount === 0) setStreak(prev => prev + 1);
      else setStreak(0);

      setTimeout(() => {
        if (phaseProgress >= PROBLEMS_PER_PHASE) {
          setStage(LessonStage.PHASE_COMPLETE);
        } else {
          setPhaseProgress(prev => prev + 1);
          startLab();
        }
      }, 1500);
    } else {
      setShowFeedback('incorrect');
      setMistakes(prev => prev + 1);
      setStreak(0);
      setTimeout(() => setShowFeedback(null), 1500);
    }
  };

  const nextPhase = () => {
      if (currentPhaseIndex < 4) {
          startPhase(currentPhaseIndex + 1);
      } else {
          setStage(LessonStage.EXIT_TICKET);
      }
  };

  const forcePhase = (idx: number) => {
      setShowTeacherMenu(false);
      startPhase(idx);
  };

  const handleTeacherAccess = () => {
      if (teacherUnlocked) {
          setShowTeacherMenu(!showTeacherMenu);
      } else {
          setShowPasswordPrompt(true);
      }
  };

  const checkTeacherPassword = () => {
      if (passwordInput.toUpperCase() === 'LISA') {
          setTeacherUnlocked(true);
          setShowPasswordPrompt(false);
          setShowTeacherMenu(true);
          setPasswordInput('');
      } else {
          alert('Incorrect password');
          setPasswordInput('');
      }
  };

  const handlePrint = () => {
      setShowTeacherMenu(false);
      window.print();
  };

  const handlePrintWorksheets = (lessonType: LessonType, phases: number[]) => {
      setWorksheetLesson(lessonType);
      setWorksheetPhases(phases);
      setShowTeacherDashboard(false);
      setShowTeacherMenu(false);
      // Short delay to let state update before print
      setTimeout(() => window.print(), 100);
  };

  const recordGrade = (score: number, mistakeCount: number, hintsUsedCount: number) => {
      const newGrade: StudentGrade = {
          lessonType: currentLesson,
          phase: currentPhaseIndex + 1,
          problem: phaseProgress,
          score,
          mistakes: mistakeCount,
          hintsUsed: hintsUsedCount,
          timestamp: new Date(),
      };

      setStudentGrades(prev => {
          const updated = [...prev, newGrade];
          // Save to localStorage with student name
          if (studentName) {
              saveStudentData(studentName, updated);
          }
          return updated;
      });

      // Track consecutive perfect scores for skip rewards
      if (score === 100) {
          setConsecutivePerfects(prev => prev + 1);
      } else {
          setConsecutivePerfects(0);
      }
  };

  // Check if student earned a skip (3 consecutive perfect scores = skip 1 question)
  const checkForSkipReward = (): boolean => {
      if (consecutivePerfects >= 3) {
          setConsecutivePerfects(0); // Reset counter
          setQuestionsSkipped(prev => prev + 1);
          return true;
      }
      return false;
  };

  const goToMainMenu = () => {
      setStage(LessonStage.LANDING);
      setCurrentPhaseIndex(0);
      setPhaseProgress(1);
  };

  const themeBg = currentLesson === 'inequalities'
      ? (currentProblem?.theme.bgGradient || 'from-slate-100 to-slate-300')
      : (currentSquareProblem?.theme.bgGradient || 'from-slate-100 to-slate-300');
  const currentPhaseInfo = phaseDetails[currentPhaseIndex];
  const accentColor = currentLesson === 'inequalities' ? 'indigo' : 'purple';

  const LoadingOverlay = () => (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[100] flex flex-col items-center justify-center text-white"
    >
       <div className="bg-white p-8 rounded-3xl shadow-2xl flex flex-col items-center border border-slate-200 mx-4 text-center max-w-xs md:max-w-md">
          <div className="relative mb-6">
            <div className={`absolute inset-0 bg-${accentColor}-100 rounded-full animate-ping`}></div>
            <div className={`relative bg-${accentColor}-600 p-4 rounded-full text-white shadow-lg`}>
                <Loader2 size={40} className="animate-spin" />
            </div>
          </div>
          <h3 className="text-slate-900 text-xl font-bold">Generating Problem...</h3>
          <p className="text-slate-500 text-sm mt-2 font-medium">
            {currentLesson === 'inequalities'
              ? `Designing a unique ${currentPhaseIndex === 3 ? 'real-world scenario' : 'challenge'} just for you.`
              : 'Creating a square equation challenge for you.'}
          </p>
       </div>
    </motion.div>
  );

  return (
    <>
    {/* Print Styles */}
    <style>{`
      @media print {
        body > #root > *:not(.print-only-worksheet) {
          display: none !important;
        }
        .print-only-worksheet {
          display: block !important;
        }
        .worksheet-page-content {
          page-break-after: always !important;
          break-after: page !important;
        }
        .worksheet-page-content:last-child {
          page-break-after: auto !important;
          break-after: auto !important;
        }
        @page {
          margin: 0;
          size: letter portrait;
        }
      }
    `}</style>

    {/* Printable Worksheets - renders all selected phases */}
    {worksheetLesson === 'inequalities' ? (
      worksheetPhases.map(phase => (
        <PrintableWorksheet key={`ineq-${phase}`} level={phase as DifficultyLevel} />
      ))
    ) : (
      worksheetPhases.map(phase => (
        <SquareEquationsWorksheet key={`sq-${phase}`} level={phase as DifficultyLevel} />
      ))
    )}

    {/* Password Prompt Modal */}
    <AnimatePresence>
      {showPasswordPrompt && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[200] flex items-center justify-center"
          onClick={() => setShowPasswordPrompt(false)}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="bg-white p-8 rounded-2xl shadow-2xl max-w-sm w-full mx-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-center mb-6">
              <div className={`w-16 h-16 bg-${accentColor}-100 rounded-full flex items-center justify-center mx-auto mb-4`}>
                <Lock size={32} className={`text-${accentColor}-600`} />
              </div>
              <h3 className="text-xl font-bold text-slate-900">Teacher Access</h3>
              <p className="text-sm text-slate-500 mt-1">Enter password to unlock teacher controls</p>
            </div>
            <input
              type="password"
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && checkTeacherPassword()}
              placeholder="Password"
              className={`w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:border-${accentColor}-500 focus:outline-none text-center text-lg mb-4`}
              autoFocus
            />
            <div className="flex gap-3">
              <button
                onClick={() => setShowPasswordPrompt(false)}
                className="flex-1 py-3 border-2 border-slate-200 rounded-xl font-bold text-slate-600 hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={checkTeacherPassword}
                className={`flex-1 py-3 bg-${accentColor}-600 text-white rounded-xl font-bold hover:bg-${accentColor}-500 transition-colors`}
              >
                Unlock
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>

    {/* Teacher Dashboard Modal */}
    <TeacherDashboard
        isOpen={showTeacherDashboard}
        onClose={() => setShowTeacherDashboard(false)}
        currentLesson={currentLesson}
        grades={studentGrades}
        totalScore={masteryPoints}
        onPrintWorksheet={handlePrintWorksheets}
        studentName={studentName}
        allStudentData={loadAllStudentData()}
    />

    {/* Badge Earned Notification */}
    <AnimatePresence>
      {showBadgeEarned && badgeInfo[showBadgeEarned] && (
        <motion.div
          initial={{ opacity: 0, y: 50, scale: 0.8 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -50, scale: 0.8 }}
          className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[300]"
        >
          <div className="bg-gradient-to-r from-yellow-400 via-amber-500 to-orange-500 p-1 rounded-2xl shadow-2xl">
            <div className="bg-white px-8 py-4 rounded-xl flex items-center gap-4">
              <motion.div
                className="text-5xl"
                animate={{ rotate: [0, -10, 10, -10, 10, 0], scale: [1, 1.2, 1] }}
                transition={{ duration: 0.5 }}
              >
                {badgeInfo[showBadgeEarned].emoji}
              </motion.div>
              <div>
                <div className="flex items-center gap-2 text-amber-600 text-xs font-bold uppercase tracking-wider">
                  <Award size={14} /> Badge Earned!
                </div>
                <h4 className="text-xl font-bold text-slate-900">{badgeInfo[showBadgeEarned].title}</h4>
                <p className="text-sm text-slate-500">{badgeInfo[showBadgeEarned].desc}</p>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>

    {/* Student Name Entry Modal */}
    <AnimatePresence>
      {showNameEntry && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[200] flex items-center justify-center"
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            className="bg-white p-8 rounded-3xl shadow-2xl max-w-md w-full mx-4"
          >
            <div className="text-center mb-6">
              <div className="text-5xl mb-4">👋</div>
              <h3 className="text-2xl font-bold text-slate-900">Welcome to AI Academy!</h3>
              <p className="text-slate-500 mt-2">Please enter your name so your teacher can track your progress</p>
            </div>
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleNameSubmit()}
              placeholder="Enter your first and last name"
              className="w-full px-4 py-4 border-2 border-slate-200 rounded-xl focus:border-indigo-500 focus:outline-none text-lg mb-4"
              autoFocus
            />
            <button
              onClick={handleNameSubmit}
              disabled={nameInput.trim().length < 2}
              className={`w-full py-4 rounded-xl font-bold text-lg transition-all ${
                nameInput.trim().length >= 2
                  ? 'bg-indigo-600 text-white hover:bg-indigo-500 shadow-lg'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              Start Learning! 🚀
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>

    <div className={`h-[100dvh] w-full transition-colors duration-700 bg-gradient-to-br ${stage === LessonStage.LANDING ? 'from-indigo-900 to-slate-900' : themeBg} text-slate-900 font-sans flex flex-col overflow-hidden print:hidden`}>

      <AnimatePresence>
         {loadingProblem && <LoadingOverlay />}
      </AnimatePresence>

      {/* HEADER */}
      {stage !== LessonStage.LANDING && (
        <header className="shrink-0 h-16 md:h-20 backdrop-blur-md bg-white/90 border-b border-slate-200 shadow-sm z-30 px-4 md:px-8 flex items-center justify-between">
            <div className="flex items-center gap-3 w-auto md:w-1/3 cursor-pointer" onClick={goToMainMenu}>
               <img
                  src="https://centneracademy.com/wp-content/uploads/2021/04/Centner-Academy-full-color-transparent-png-1024x1024.png"
                  alt="Centner Academy"
                  className="h-10 md:h-12 w-auto object-contain"
               />
               <div className="hidden md:flex flex-col">
                   <h1 className="text-sm md:text-lg font-bold text-slate-900 tracking-tight leading-none">AI Academy</h1>
                   <span className="text-[10px] text-slate-500 font-medium mt-0.5 uppercase tracking-widest">@ Centner</span>
               </div>
            </div>

            <div className="flex justify-center w-auto md:w-1/3">
                {currentLesson === 'inequalities' ? (
                  <LessonSyllabus currentPhaseIndex={currentPhaseIndex} elapsedSeconds={elapsedSeconds} />
                ) : (
                  <SquareEquationsSyllabus currentPhaseIndex={currentPhaseIndex} elapsedSeconds={elapsedSeconds} />
                )}
            </div>

            <div className="flex items-center justify-end gap-4 w-auto md:w-1/3">
              <div className="relative">
                  <button
                      onClick={handleTeacherAccess}
                      className={`p-2 rounded-lg hover:bg-slate-100 transition-colors ${teacherUnlocked ? `text-${accentColor}-600` : 'text-slate-500'}`}
                  >
                      <Settings size={20} />
                  </button>
                  {showTeacherMenu && teacherUnlocked && (
                      <div className="absolute right-0 top-full mt-2 w-64 bg-white rounded-xl shadow-xl border border-slate-200 overflow-hidden py-1 z-50">
                          <div className={`px-4 py-2 text-[10px] font-bold text-${accentColor}-600 uppercase tracking-wider border-b border-slate-100 flex items-center gap-2`}>
                              <CheckCircle size={12}/> Teacher Mode Active
                          </div>
                          <button onClick={() => { setShowTeacherDashboard(true); setShowTeacherMenu(false); }} className="w-full px-4 py-2 text-left text-sm hover:bg-indigo-50 flex items-center gap-2 text-indigo-600 font-medium border-b border-slate-100">
                              <FileSpreadsheet size={14}/> Teacher Dashboard
                          </button>
                          <button onClick={handlePrint} className="w-full px-4 py-2 text-left text-sm hover:bg-slate-100 flex items-center gap-2 text-slate-600 border-b border-slate-100">
                              <Printer size={14}/> Quick Print (Current Phase)
                          </button>
                          <button onClick={goToMainMenu} className="w-full px-4 py-2 text-left text-sm hover:bg-slate-100 flex items-center gap-2 text-slate-600 border-b border-slate-100">
                              <Home size={14}/> Back to Lesson Select
                          </button>
                          <div className="px-4 py-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50">Jump to Phase</div>
                          {phaseDetails.map((p, i) => (
                              <button key={i} onClick={() => forcePhase(i)} className={`w-full px-4 py-2 text-left text-sm hover:bg-slate-100 flex gap-2 ${currentPhaseIndex === i ? `text-${accentColor}-600 font-bold` : 'text-slate-600'}`}>
                                  {i === currentPhaseIndex ? <Play size={14}/> : <Lock size={14} className="text-slate-300"/>} Phase {i+1}
                              </button>
                          ))}
                      </div>
                  )}
              </div>
              {streak > 0 && (
                 <div className="hidden md:flex items-center gap-1.5 bg-yellow-100 border border-yellow-200 px-3 py-1 rounded-full">
                    <Zap size={14} className="text-yellow-600 fill-yellow-600" /><span className="text-xs font-bold text-yellow-700">{streak}</span>
                 </div>
              )}
            </div>
        </header>
      )}

      <main className="flex-1 relative overflow-y-auto overflow-x-hidden">
        <AnimatePresence mode="wait">

            {/* MAIN LANDING PAGE - LESSON SELECTOR */}
            {stage === LessonStage.LANDING && (
                <motion.div
                    key="landing"
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, y: -20 }}
                    className="min-h-full flex flex-col p-4 md:p-8 lg:p-12 max-w-5xl mx-auto"
                >
                    <div className="text-center mb-10 text-white">
                         <img
                            src="https://centneracademy.com/wp-content/uploads/2021/04/Centner-Academy-full-color-transparent-png-1024x1024.png"
                            alt="Centner Academy"
                            className="h-20 md:h-28 mx-auto mb-6 object-contain bg-white/10 rounded-3xl p-4 backdrop-blur-sm border border-white/20 shadow-2xl"
                         />
                         <h1 className="text-3xl md:text-5xl font-black mb-4 text-white">AI Academy Math</h1>
                         <p className="text-slate-300 text-lg max-w-2xl mx-auto">
                             7th Grade Pre-Algebra • Choose your lesson below to begin learning.
                         </p>
                    </div>

                    {/* LESSON CARDS */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
                        {/* Lesson 22 - Inequalities */}
                        <button
                            onClick={() => selectLesson('inequalities')}
                            className="group bg-indigo-600/20 hover:bg-indigo-600/30 border-2 border-indigo-500/50 hover:border-indigo-400 rounded-2xl p-6 transition-all duration-300 hover:-translate-y-1 text-left"
                        >
                            <div className="flex items-center gap-3 mb-4">
                                <div className="w-14 h-14 rounded-xl bg-indigo-600 flex items-center justify-center text-3xl shadow-lg">⚖️</div>
                                <div>
                                    <div className="text-xs font-bold text-indigo-300 uppercase tracking-wider">Lesson 22 • MA.8.AR.2.1</div>
                                    <h2 className="text-xl font-bold text-white">Two-Step Inequalities</h2>
                                </div>
                            </div>
                            <p className="text-sm text-slate-300 mb-4">Master solving two-step inequalities, understand the flip rule, and apply skills to real-world problems.</p>
                            <div className="flex items-center justify-between">
                                <span className="text-xs text-indigo-300 font-medium">5 Phases • ~90 min</span>
                                <span className="text-xs font-bold text-indigo-400 flex items-center gap-1 group-hover:text-white transition-colors">Start <ArrowRight size={12}/></span>
                            </div>
                        </button>

                        {/* Lesson 23 - Square Equations */}
                        <button
                            onClick={() => selectLesson('square-equations')}
                            className="group bg-purple-600/20 hover:bg-purple-600/30 border-2 border-purple-500/50 hover:border-purple-400 rounded-2xl p-6 transition-all duration-300 hover:-translate-y-1 text-left"
                        >
                            <div className="flex items-center gap-3 mb-4">
                                <div className="w-14 h-14 rounded-xl bg-purple-600 flex items-center justify-center text-3xl shadow-lg font-bold text-white">√</div>
                                <div>
                                    <div className="text-xs font-bold text-purple-300 uppercase tracking-wider">Lesson 23 • MA.8.AR.2.3</div>
                                    <h2 className="text-xl font-bold text-white">Solving x² = p Equations</h2>
                                </div>
                            </div>
                            <p className="text-sm text-slate-300 mb-4">Learn to solve equations with squares, find positive and negative roots, and master perfect squares up to 225.</p>
                            <div className="flex items-center justify-between">
                                <span className="text-xs text-purple-300 font-medium">5 Phases • ~80 min</span>
                                <span className="text-xs font-bold text-purple-400 flex items-center gap-1 group-hover:text-white transition-colors">Start <ArrowRight size={12}/></span>
                            </div>
                        </button>
                    </div>
                </motion.div>
            )}

            {/* LESSON SELECT - PHASE GRID */}
            {stage === LessonStage.LESSON_SELECT && (
                <motion.div
                    key="lesson-select"
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, y: -20 }}
                    className={`min-h-full flex flex-col p-4 md:p-8 lg:p-12 max-w-7xl mx-auto bg-gradient-to-br ${currentLesson === 'inequalities' ? 'from-indigo-900 to-slate-900' : 'from-purple-900 to-slate-900'}`}
                >
                    <div className="text-center mb-8 text-white">
                        <button
                          onClick={goToMainMenu}
                          className="mb-4 text-slate-400 hover:text-white flex items-center gap-2 mx-auto text-sm font-medium"
                        >
                          <ArrowLeft size={16}/> Back to Lessons
                        </button>
                         <div className={`inline-block px-3 py-1 rounded-full ${currentLesson === 'inequalities' ? 'bg-indigo-500/20 border-indigo-400/30 text-indigo-300' : 'bg-purple-500/20 border-purple-400/30 text-purple-300'} border text-xs font-bold uppercase tracking-widest mb-4`}>
                           Lesson {currentLesson === 'inequalities' ? '22' : '23'} Phases
                         </div>
                         <h2 className="text-2xl md:text-3xl font-bold text-white">
                           {currentLesson === 'inequalities' ? 'Two-Step Inequalities' : 'Solving x² = p'}
                         </h2>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 pb-12">
                        {phaseDetails.map((phase, idx) => (
                            <div key={idx} className={`group relative bg-slate-800/50 hover:bg-slate-800 border border-slate-700 hover:border-${accentColor}-500/50 rounded-2xl p-6 flex flex-col transition-all duration-300 hover:-translate-y-1`}>
                                <div className="absolute top-2 right-4 text-white text-6xl font-black opacity-10 group-hover:opacity-20 transition-opacity select-none">0{idx + 1}</div>

                                <div className={`w-12 h-12 rounded-xl bg-slate-700 group-hover:bg-${accentColor}-600 flex items-center justify-center mb-6 transition-colors shadow-lg text-2xl relative z-10`}>
                                    {currentLesson === 'inequalities'
                                      ? (idx === 0 ? '🚀' : idx === 1 ? '🔄' : idx === 2 ? '⚖️' : idx === 3 ? '🌍' : '🏆')
                                      : (idx === 0 ? '√' : idx === 1 ? '²' : idx === 2 ? '±' : idx === 3 ? '📐' : '🏆')}
                                </div>
                                <h3 className="text-lg font-bold text-white mb-2 leading-tight relative z-10">{phase.title}</h3>
                                <p className="text-xs text-slate-400 mb-6 leading-relaxed flex-1 relative z-10">{phase.desc}</p>

                                <div className="flex items-center justify-between mt-auto pt-6 border-t border-slate-700/50 relative z-10">
                                    <span className="text-[10px] font-mono font-bold text-slate-500 flex items-center gap-1"><CheckCircle size={10}/> ~{phase.dur}</span>
                                    <button onClick={() => startPhase(idx)} className={`text-xs font-bold text-${accentColor}-400 group-hover:text-white flex items-center gap-1`}>
                                        Start <ArrowRight size={12}/>
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </motion.div>
            )}

            {/* PHASE INTRO */}
            {stage === LessonStage.PHASE_INTRO && (
                <motion.div
                    key="phase-intro"
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    className="min-h-full flex flex-col items-center justify-center text-center p-6"
                >
                    <div className="bg-white/90 backdrop-blur-xl p-8 md:p-12 rounded-3xl shadow-2xl max-w-3xl w-full border border-white/50">
                        <div className={`text-sm font-bold text-${accentColor}-600 uppercase tracking-wider mb-2`}>Phase {currentPhaseIndex + 1} of 5</div>
                        <h1 className="text-3xl md:text-5xl font-black text-slate-900 mb-4">{currentPhaseInfo.title}</h1>
                        <p className="text-slate-600 text-base md:text-lg mb-10 max-w-xl mx-auto">{currentPhaseInfo.desc}</p>

                        <div className="flex flex-col md:flex-row gap-4 w-full justify-center">
                            {currentPhaseIndex !== 4 && (
                                <button
                                    onClick={enterVideo}
                                    className="flex-1 flex flex-col items-center justify-center p-6 bg-slate-900 text-white rounded-2xl font-bold text-lg shadow-xl hover:bg-slate-800 transition-all group border-2 border-transparent min-h-[120px]"
                                >
                                    <Youtube size={32} className="mb-3 text-red-500 group-hover:text-red-400 transition-colors"/>
                                    <span>Watch Lesson</span>
                                </button>
                            )}

                             <button
                                onClick={startLab}
                                className={`flex-1 flex flex-col items-center justify-center p-6 ${currentPhaseIndex === 4 ? 'bg-slate-900 text-white' : `bg-white text-slate-800 border-2 border-slate-200`} rounded-2xl font-bold text-lg hover:border-${accentColor}-500 hover:text-${accentColor}-700 hover:bg-${accentColor}-50 transition-all group shadow-sm hover:shadow-lg min-h-[120px]`}
                             >
                                {currentPhaseIndex === 4 ? <Trophy size={32} className="mb-3 text-yellow-400"/> : <Play size={32} className={`mb-3 text-${accentColor}-400 group-hover:text-${accentColor}-500 transition-colors`}/>}
                                <span>{currentPhaseIndex === 4 ? 'Start Final Mastery Exam' : 'Start Practice'}</span>
                            </button>
                        </div>
                    </div>
                </motion.div>
            )}

            {/* VIDEO */}
            {stage === LessonStage.VIDEO && (
                <motion.div
                    key="video"
                    initial={{ x: 100, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -100, opacity: 0 }}
                    className="min-h-full flex flex-col items-center justify-center p-4"
                >
                    {currentLesson === 'inequalities' ? (
                      <VideoPlayer phaseTitle={currentPhaseInfo.title} videoTitle={currentPhaseInfo.video} duration={currentPhaseInfo.dur} phaseIndex={currentPhaseIndex} />
                    ) : (
                      <SquareEquationsVideoPlayer phaseTitle={currentPhaseInfo.title} videoTitle={currentPhaseInfo.video} duration={currentPhaseInfo.dur} phaseIndex={currentPhaseIndex} />
                    )}
                    <button onClick={startLab} className={`mt-8 px-8 py-3 bg-${accentColor}-600 text-white rounded-xl font-bold shadow-lg flex items-center gap-2 hover:bg-${accentColor}-500 transition-colors`}>
                        Start Practice <ChevronRight />
                    </button>
                </motion.div>
            )}

            {/* INEQUALITY SOLVER & GRAPHING */}
            {currentLesson === 'inequalities' && (stage === LessonStage.INTERACTIVE_SOLVER || stage === LessonStage.GRAPHING) && currentProblem && (
                <motion.div key="workspace" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="h-full relative flex flex-col">
                    <div className="shrink-0 px-4 py-2 md:px-8 flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-wider">
                        <span>Phase {currentPhaseIndex + 1}</span>
                        <span className="text-slate-300">•</span>
                        <span>Problem {phaseProgress} of {PROBLEMS_PER_PHASE}</span>
                    </div>

                    {stage === LessonStage.INTERACTIVE_SOLVER ? (
                        <InequalitySolver
                            initialState={currentProblem.initialState}
                            onComplete={handleSolverComplete}
                            theme={currentProblem.theme}
                            question={currentProblem.question}
                            level={currentPhaseIndex + 1}
                            hintsUsedCount={hintCount}
                        />
                    ) : (
                        <div className="flex-1 flex items-center justify-center p-4 md:p-8 bg-slate-50/50">
                            <div className="bg-white rounded-2xl shadow-xl p-6 md:p-10 border border-slate-300 w-full max-w-4xl flex flex-col items-center">
                                <h3 className="text-2xl font-bold text-slate-900 mb-2">Graph the Solution</h3>
                                <p className="text-slate-500 mb-6 font-mono bg-slate-100 px-3 py-1 rounded">x {solvedState.op} {solvedState.val}</p>
                                <NumberLine
                                    targetValue={solvedState.val}
                                    operator={solvedState.op}
                                    isInteractive={true}
                                    checkAnswer={checkGraph}
                                    onError={handleGraphError}
                                />
                            </div>
                        </div>
                    )}
                </motion.div>
            )}

            {/* SQUARE EQUATIONS SOLVER - Interactive Step-by-Step */}
            {currentLesson === 'square-equations' && stage === LessonStage.INTERACTIVE_SOLVER && currentSquareProblem && (
                <motion.div key="sq-workspace" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="h-full relative flex flex-col">
                    {/* Progress Header with Mastery Meter */}
                    <div className="shrink-0 px-4 py-3 md:px-8 bg-white/80 backdrop-blur-sm border-b border-slate-200">
                        <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-wider">
                                <span>Phase {currentPhaseIndex + 1}</span>
                                <span className="text-slate-300">•</span>
                                <span>Problem {phaseProgress}</span>
                            </div>
                            <div className="flex items-center gap-3">
                                {/* Streak display */}
                                {streak > 0 && (
                                    <div className="flex items-center gap-1 bg-orange-100 px-2 py-1 rounded-full">
                                        <Flame size={14} className="text-orange-500" />
                                        <span className="text-xs font-bold text-orange-600">{streak}</span>
                                    </div>
                                )}
                                {/* Badges earned */}
                                <div className="flex gap-1">
                                    {earnedBadges.slice(-3).map((badge, i) => (
                                        <span key={i} className="text-lg" title={badgeInfo[badge]?.title}>
                                            {badgeInfo[badge]?.emoji || '🎖️'}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </div>
                        {/* Mastery Progress Bar */}
                        <div className="flex items-center gap-3">
                            <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
                                <motion.div
                                    className={`h-full ${calculatePhaseMastery() >= MASTERY_THRESHOLD ? 'bg-emerald-500' : 'bg-purple-500'}`}
                                    initial={{ width: 0 }}
                                    animate={{ width: `${calculatePhaseMastery()}%` }}
                                    transition={{ duration: 0.5 }}
                                />
                            </div>
                            <div className="text-xs font-bold text-slate-600 min-w-[60px] text-right">
                                {calculatePhaseMastery()}% Mastery
                            </div>
                        </div>
                        {phaseScores.length > 0 && phaseScores.length < MIN_PROBLEMS && (
                            <p className="text-xs text-slate-400 mt-1">
                                {MIN_PROBLEMS - phaseScores.length} more problem{MIN_PROBLEMS - phaseScores.length > 1 ? 's' : ''} until mastery check
                            </p>
                        )}
                        {phaseScores.length >= MIN_PROBLEMS && !hasMastery() && (
                            <p className="text-xs text-amber-600 mt-1">
                                Keep going! Need {MASTERY_THRESHOLD}% to advance (currently {calculatePhaseMastery()}%)
                            </p>
                        )}
                    </div>

                    <SquareEquationsSolverEnhanced
                        key={currentSquareProblem.id}
                        problem={currentSquareProblem}
                        phaseIndex={currentPhaseIndex}
                        onComplete={(mistakeCount, hintsUsedCount) => {
                            let score = 100 - (mistakeCount * 20) - (hintsUsedCount * 25);
                            if (score < 0) score = 0;
                            setMasteryPoints(prev => Math.min(prev + score, 5000));

                            // Add score to phase scores
                            const newScores = [...phaseScores, score];
                            setPhaseScores(newScores);

                            // Record the grade
                            recordGrade(score, mistakeCount, hintsUsedCount);

                            // Update streak
                            if (mistakeCount === 0 && hintsUsedCount === 0) {
                                setStreak(prev => prev + 1);
                            } else {
                                setStreak(0);
                            }

                            // Check for badges
                            checkForBadges(score, mistakeCount, hintsUsedCount);

                            // Check if phase is complete (based on mastery, not fixed count)
                            const totalScores = newScores.reduce((sum, s) => sum + s, 0);
                            const avgScore = Math.round(totalScores / newScores.length);

                            if (newScores.length >= MAX_PROBLEMS) {
                                // Max problems reached - move on regardless
                                setStage(LessonStage.PHASE_COMPLETE);
                            } else if (newScores.length >= MIN_PROBLEMS && avgScore >= MASTERY_THRESHOLD) {
                                // Mastery achieved!
                                setStage(LessonStage.PHASE_COMPLETE);
                            } else {
                                // Continue with more problems
                                setPhaseProgress(prev => prev + 1);
                                startLab();
                            }
                        }}
                    />
                </motion.div>
            )}

            {/* PHASE COMPLETE */}
            {stage === LessonStage.PHASE_COMPLETE && (
                <motion.div
                    key="complete"
                    initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                    className="min-h-full flex flex-col items-center justify-center p-6"
                >
                    <div className={`bg-white p-10 rounded-3xl shadow-2xl text-center max-w-2xl w-full border-2 border-${accentColor}-100 relative overflow-hidden`}>
                        <div className={`absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-${accentColor}-500 via-purple-500 to-pink-500`}></div>
                        <div className="text-6xl mb-4">{calculatePhaseMastery() >= MASTERY_THRESHOLD ? '🏆' : '🎉'}</div>
                        <h2 className="text-4xl font-black text-slate-900 mb-2">Phase {currentPhaseIndex + 1} Complete!</h2>

                        {/* Mastery Score Display */}
                        <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-2xl p-6 mb-6 border border-purple-100">
                            <div className="text-sm text-slate-500 uppercase tracking-wider mb-2">Phase Mastery Score</div>
                            <div className={`text-5xl font-black ${calculatePhaseMastery() >= MASTERY_THRESHOLD ? 'text-emerald-500' : 'text-amber-500'}`}>
                                {calculatePhaseMastery()}%
                            </div>
                            <div className="flex justify-center gap-6 mt-4 text-sm text-slate-600">
                                <div>Problems: <strong>{phaseScores.length}</strong></div>
                                <div>Avg Score: <strong>{calculatePhaseMastery()}</strong></div>
                            </div>
                        </div>

                        {/* Badges earned this phase */}
                        {earnedBadges.length > 0 && (
                            <div className="mb-6">
                                <div className="text-sm text-slate-500 mb-2">Badges Earned</div>
                                <div className="flex justify-center gap-2 flex-wrap">
                                    {earnedBadges.map((badge, i) => (
                                        <motion.div
                                            key={badge}
                                            initial={{ scale: 0 }}
                                            animate={{ scale: 1 }}
                                            transition={{ delay: i * 0.1 }}
                                            className="bg-amber-50 border border-amber-200 px-3 py-2 rounded-xl flex items-center gap-2"
                                            title={badgeInfo[badge]?.desc}
                                        >
                                            <span className="text-2xl">{badgeInfo[badge]?.emoji || '🎖️'}</span>
                                            <span className="text-sm font-bold text-amber-700">{badgeInfo[badge]?.title}</span>
                                        </motion.div>
                                    ))}
                                </div>
                            </div>
                        )}

                        <p className="text-slate-500 text-lg mb-6">
                            {calculatePhaseMastery() >= MASTERY_THRESHOLD
                                ? `Excellent! You've mastered ${currentPhaseInfo.title}!`
                                : `You've completed ${currentPhaseInfo.title}. Keep practicing!`
                            }
                        </p>

                        <button
                            onClick={nextPhase}
                            className="w-full py-4 bg-slate-900 text-white rounded-xl font-bold text-lg shadow-lg hover:bg-slate-800 transition-all flex items-center justify-center gap-2"
                        >
                            {currentPhaseIndex < 4 ? 'Next Phase' : 'Finish Lesson'} <ArrowRight />
                        </button>
                    </div>
                </motion.div>
            )}

            {/* EXIT TICKET */}
            {stage === LessonStage.EXIT_TICKET && (
                 <motion.div
                    key="exit"
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                    className="min-h-full flex flex-col items-center justify-center p-6 text-center"
                >
                    <div className="max-w-2xl">
                        <div className="text-8xl mb-6">🏆</div>
                        <h1 className="text-4xl md:text-5xl font-black text-slate-900 mb-4">Mastery Achieved!</h1>
                        <p className="text-xl text-slate-600 mb-8">
                          You have successfully completed the AI Academy course on {currentLesson === 'inequalities' ? 'Two-Step Inequalities' : 'Solving x² = p Equations'}.
                        </p>
                        <div className="bg-white p-8 rounded-3xl shadow-xl border border-slate-200 mb-8">
                            <div className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-2">Total Score</div>
                            <div className={`text-6xl font-black text-${accentColor}-600 mb-2`}>{masteryPoints}</div>
                        </div>
                        <div className="flex gap-4 justify-center">
                          <button onClick={goToMainMenu} className="text-slate-500 font-bold hover:text-slate-900 flex items-center justify-center gap-2">
                              <Home size={18}/> Choose Another Lesson
                          </button>
                          <button onClick={() => { setStage(LessonStage.LESSON_SELECT); setCurrentPhaseIndex(0); setPhaseProgress(1); setMasteryPoints(0); }} className="text-slate-500 font-bold hover:text-slate-900 flex items-center justify-center gap-2">
                              <RefreshCw size={18}/> Restart This Lesson
                          </button>
                        </div>
                    </div>
                </motion.div>
            )}

        </AnimatePresence>
      </main>
    </div>
    </>
  );
};

export default App;
