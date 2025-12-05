
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Printer, Download, FileSpreadsheet, X, CheckCircle, ChevronDown, Users, Trophy, Target, User, Trash2 } from 'lucide-react';
import { LessonType } from '../types';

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

interface TeacherDashboardProps {
    isOpen: boolean;
    onClose: () => void;
    currentLesson: LessonType;
    grades: StudentGrade[];
    totalScore: number;
    onPrintWorksheet: (lessonType: LessonType, phases: number[]) => void;
    studentName?: string;
    allStudentData?: StoredStudentData[];
}

export const TeacherDashboard: React.FC<TeacherDashboardProps> = ({
    isOpen,
    onClose,
    currentLesson,
    grades,
    totalScore,
    onPrintWorksheet,
    studentName = '',
    allStudentData = [],
}) => {
    const [activeTab, setActiveTab] = useState<'worksheets' | 'grades' | 'all-students'>('worksheets');
    const [selectedStudent, setSelectedStudent] = useState<string | null>(null);
    const [selectedPhases, setSelectedPhases] = useState<number[]>([1, 2, 3, 4, 5]);
    const [selectedLesson, setSelectedLesson] = useState<LessonType>(currentLesson);

    // Update selectedLesson when modal opens or currentLesson changes
    useEffect(() => {
        if (isOpen) {
            setSelectedLesson(currentLesson);
        }
    }, [isOpen, currentLesson]);

    const inequalitiesPhases = [
        { num: 1, title: "Basic Inequalities" },
        { num: 2, title: "Multiply/Divide Rules" },
        { num: 3, title: "The Flip Rule" },
        { num: 4, title: "Word Problems" },
        { num: 5, title: "Cumulative Mastery" },
    ];

    const squareEquationsPhases = [
        { num: 1, title: "Square Roots Intro" },
        { num: 2, title: "Perfect Squares" },
        { num: 3, title: "Solving x² = p" },
        { num: 4, title: "Real-World Problems" },
        { num: 5, title: "Cumulative Mastery" },
    ];

    const phases = selectedLesson === 'inequalities' ? inequalitiesPhases : squareEquationsPhases;

    const togglePhase = (phaseNum: number) => {
        setSelectedPhases(prev =>
            prev.includes(phaseNum)
                ? prev.filter(p => p !== phaseNum)
                : [...prev, phaseNum].sort((a, b) => a - b)
        );
    };

    const selectAllPhases = () => setSelectedPhases([1, 2, 3, 4, 5]);
    const clearAllPhases = () => setSelectedPhases([]);

    const handlePrint = () => {
        if (selectedPhases.length > 0) {
            onPrintWorksheet(selectedLesson, selectedPhases);
        }
    };

    const exportGrades = () => {
        if (grades.length === 0) {
            alert('No grades to export yet. Complete some problems first!');
            return;
        }

        // Create CSV content
        const headers = ['Lesson', 'Phase', 'Problem', 'Score', 'Mistakes', 'Hints Used', 'Timestamp'];
        const rows = grades.map(g => [
            g.lessonType === 'inequalities' ? 'Two-Step Inequalities' : 'Solving x² = p',
            `Phase ${g.phase}`,
            `Problem ${g.problem}`,
            g.score.toString(),
            g.mistakes.toString(),
            g.hintsUsed.toString(),
            g.timestamp.toLocaleString()
        ]);

        // Add summary row
        const totalMistakes = grades.reduce((sum, g) => sum + g.mistakes, 0);
        const totalHints = grades.reduce((sum, g) => sum + g.hintsUsed, 0);
        const avgScore = grades.length > 0 ? Math.round(grades.reduce((sum, g) => sum + g.score, 0) / grades.length) : 0;

        rows.push([]);
        rows.push(['--- SUMMARY ---', '', '', '', '', '', '']);
        rows.push(['Total Problems', grades.length.toString(), '', '', '', '', '']);
        rows.push(['Total Score', totalScore.toString(), '', '', '', '', '']);
        rows.push(['Average Score', avgScore.toString() + '%', '', '', '', '', '']);
        rows.push(['Total Mistakes', totalMistakes.toString(), '', '', '', '', '']);
        rows.push(['Total Hints Used', totalHints.toString(), '', '', '', '', '']);

        const csvContent = [headers, ...rows].map(row => row.join(',')).join('\n');

        // Create and download file
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `student_grades_${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    const calculateStats = () => {
        if (grades.length === 0) return { avg: 0, total: 0, mistakes: 0, hints: 0, perfect: 0 };

        return {
            avg: Math.round(grades.reduce((sum, g) => sum + g.score, 0) / grades.length),
            total: grades.length,
            mistakes: grades.reduce((sum, g) => sum + g.mistakes, 0),
            hints: grades.reduce((sum, g) => sum + g.hintsUsed, 0),
            perfect: grades.filter(g => g.mistakes === 0 && g.hintsUsed === 0).length,
        };
    };

    const stats = calculateStats();

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[200] flex items-center justify-center p-4"
                onClick={onClose}
            >
                <motion.div
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.9, opacity: 0 }}
                    className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[85vh] overflow-hidden flex flex-col"
                    onClick={(e) => e.stopPropagation()}
                >
                    {/* Header */}
                    <div className="bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-4 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                                <Users size={24} className="text-white" />
                            </div>
                            <div>
                                <h2 className="text-xl font-bold text-white">Teacher Dashboard</h2>
                                <p className="text-xs text-white/70">Worksheets & Grade Export</p>
                            </div>
                        </div>
                        <button
                            onClick={onClose}
                            className="p-2 hover:bg-white/20 rounded-lg transition-colors"
                        >
                            <X size={20} className="text-white" />
                        </button>
                    </div>

                    {/* Current Student Banner */}
                    {studentName && (
                        <div className="bg-emerald-50 border-b border-emerald-200 px-6 py-2 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <User size={16} className="text-emerald-600" />
                                <span className="text-sm font-medium text-emerald-700">
                                    Current Student: <strong>{studentName}</strong>
                                </span>
                            </div>
                        </div>
                    )}

                    {/* Tabs */}
                    <div className="flex border-b border-slate-200">
                        <button
                            onClick={() => setActiveTab('worksheets')}
                            className={`flex-1 px-2 py-3 text-xs font-bold flex items-center justify-center gap-1 transition-colors ${
                                activeTab === 'worksheets'
                                    ? 'text-indigo-600 border-b-2 border-indigo-600 bg-indigo-50'
                                    : 'text-slate-500 hover:bg-slate-50'
                            }`}
                        >
                            <Printer size={14} /> Worksheets
                        </button>
                        <button
                            onClick={() => setActiveTab('grades')}
                            className={`flex-1 px-2 py-3 text-xs font-bold flex items-center justify-center gap-1 transition-colors ${
                                activeTab === 'grades'
                                    ? 'text-indigo-600 border-b-2 border-indigo-600 bg-indigo-50'
                                    : 'text-slate-500 hover:bg-slate-50'
                            }`}
                        >
                            <FileSpreadsheet size={14} /> This Session
                        </button>
                        <button
                            onClick={() => setActiveTab('all-students')}
                            className={`flex-1 px-2 py-3 text-xs font-bold flex items-center justify-center gap-1 transition-colors ${
                                activeTab === 'all-students'
                                    ? 'text-indigo-600 border-b-2 border-indigo-600 bg-indigo-50'
                                    : 'text-slate-500 hover:bg-slate-50'
                            }`}
                        >
                            <Users size={14} /> All Students
                        </button>
                    </div>

                    {/* Content */}
                    <div className="flex-1 overflow-y-auto p-6">
                        {activeTab === 'worksheets' ? (
                            <div className="space-y-6">
                                {/* Lesson Selector */}
                                <div>
                                    <label className="text-sm font-bold text-slate-700 mb-2 block">Select Lesson</label>
                                    <div className="grid grid-cols-2 gap-3">
                                        <button
                                            onClick={() => setSelectedLesson('inequalities')}
                                            className={`p-4 rounded-xl border-2 text-left transition-all ${
                                                selectedLesson === 'inequalities'
                                                    ? 'border-indigo-500 bg-indigo-50'
                                                    : 'border-slate-200 hover:border-slate-300'
                                            }`}
                                        >
                                            <div className="text-2xl mb-1">⚖️</div>
                                            <div className="font-bold text-slate-800 text-sm">Two-Step Inequalities</div>
                                            <div className="text-xs text-slate-500">Lesson 22</div>
                                        </button>
                                        <button
                                            onClick={() => setSelectedLesson('square-equations')}
                                            className={`p-4 rounded-xl border-2 text-left transition-all ${
                                                selectedLesson === 'square-equations'
                                                    ? 'border-purple-500 bg-purple-50'
                                                    : 'border-slate-200 hover:border-slate-300'
                                            }`}
                                        >
                                            <div className="text-2xl mb-1">√</div>
                                            <div className="font-bold text-slate-800 text-sm">Solving x² = p</div>
                                            <div className="text-xs text-slate-500">Lesson 23</div>
                                        </button>
                                    </div>
                                </div>

                                {/* Phase Selector */}
                                <div>
                                    <div className="flex items-center justify-between mb-2">
                                        <label className="text-sm font-bold text-slate-700">Select Phases</label>
                                        <div className="flex gap-2">
                                            <button
                                                onClick={selectAllPhases}
                                                className="text-xs text-indigo-600 font-medium hover:underline"
                                            >
                                                Select All
                                            </button>
                                            <span className="text-slate-300">|</span>
                                            <button
                                                onClick={clearAllPhases}
                                                className="text-xs text-slate-500 font-medium hover:underline"
                                            >
                                                Clear
                                            </button>
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        {phases.map((phase) => (
                                            <button
                                                key={phase.num}
                                                onClick={() => togglePhase(phase.num)}
                                                className={`w-full p-3 rounded-lg border text-left flex items-center gap-3 transition-all ${
                                                    selectedPhases.includes(phase.num)
                                                        ? 'border-indigo-500 bg-indigo-50'
                                                        : 'border-slate-200 hover:border-slate-300'
                                                }`}
                                            >
                                                <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                                                    selectedPhases.includes(phase.num)
                                                        ? 'border-indigo-500 bg-indigo-500'
                                                        : 'border-slate-300'
                                                }`}>
                                                    {selectedPhases.includes(phase.num) && (
                                                        <CheckCircle size={14} className="text-white" />
                                                    )}
                                                </div>
                                                <div className="flex-1">
                                                    <div className="font-medium text-slate-800">Phase {phase.num}</div>
                                                    <div className="text-xs text-slate-500">{phase.title}</div>
                                                </div>
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Print Button */}
                                <button
                                    onClick={handlePrint}
                                    disabled={selectedPhases.length === 0}
                                    className={`w-full py-4 rounded-xl font-bold text-lg flex items-center justify-center gap-2 transition-all ${
                                        selectedPhases.length > 0
                                            ? 'bg-indigo-600 text-white hover:bg-indigo-500 shadow-lg'
                                            : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                                    }`}
                                >
                                    <Printer size={20} />
                                    Print {selectedPhases.length} Worksheet{selectedPhases.length !== 1 ? 's' : ''}
                                </button>

                                <p className="text-xs text-slate-400 text-center">
                                    Worksheets include practice problems without answers. Students must show their work!
                                </p>
                            </div>
                        ) : activeTab === 'grades' ? (
                            <div className="space-y-6">
                                {/* Stats Summary */}
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                    <div className="bg-slate-50 rounded-xl p-4 text-center">
                                        <Target size={24} className="mx-auto text-indigo-500 mb-2" />
                                        <div className="text-2xl font-bold text-slate-800">{stats.total}</div>
                                        <div className="text-xs text-slate-500">Problems Done</div>
                                    </div>
                                    <div className="bg-slate-50 rounded-xl p-4 text-center">
                                        <Trophy size={24} className="mx-auto text-yellow-500 mb-2" />
                                        <div className="text-2xl font-bold text-slate-800">{totalScore}</div>
                                        <div className="text-xs text-slate-500">Total Score</div>
                                    </div>
                                    <div className="bg-slate-50 rounded-xl p-4 text-center">
                                        <div className="text-2xl font-bold text-emerald-500 mb-1">{stats.avg}%</div>
                                        <div className="text-xs text-slate-500">Avg Score</div>
                                    </div>
                                    <div className="bg-slate-50 rounded-xl p-4 text-center">
                                        <div className="text-2xl font-bold text-purple-500 mb-1">{stats.perfect}</div>
                                        <div className="text-xs text-slate-500">Perfect Scores</div>
                                    </div>
                                </div>

                                {/* Grade Table */}
                                <div>
                                    <h3 className="text-sm font-bold text-slate-700 mb-3">Session History</h3>
                                    {grades.length > 0 ? (
                                        <div className="border border-slate-200 rounded-xl overflow-hidden">
                                            <div className="max-h-60 overflow-y-auto">
                                                <table className="w-full text-sm">
                                                    <thead className="bg-slate-50 sticky top-0">
                                                        <tr className="text-left text-xs font-bold text-slate-500 uppercase">
                                                            <th className="px-3 py-2">Problem</th>
                                                            <th className="px-3 py-2">Score</th>
                                                            <th className="px-3 py-2">Mistakes</th>
                                                            <th className="px-3 py-2">Hints</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="divide-y divide-slate-100">
                                                        {grades.map((grade, idx) => (
                                                            <tr key={idx} className="hover:bg-slate-50">
                                                                <td className="px-3 py-2">
                                                                    <div className="font-medium text-slate-800">
                                                                        Phase {grade.phase} - #{grade.problem}
                                                                    </div>
                                                                    <div className="text-xs text-slate-400">
                                                                        {grade.lessonType === 'inequalities' ? 'Inequalities' : 'Square Equations'}
                                                                    </div>
                                                                </td>
                                                                <td className="px-3 py-2">
                                                                    <span className={`font-bold ${
                                                                        grade.score >= 80 ? 'text-emerald-500' :
                                                                        grade.score >= 50 ? 'text-amber-500' : 'text-red-500'
                                                                    }`}>
                                                                        {grade.score}
                                                                    </span>
                                                                </td>
                                                                <td className="px-3 py-2 text-slate-600">{grade.mistakes}</td>
                                                                <td className="px-3 py-2 text-slate-600">{grade.hintsUsed}</td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="bg-slate-50 rounded-xl p-8 text-center">
                                            <div className="text-4xl mb-2">📊</div>
                                            <p className="text-slate-600 font-medium">No grades yet</p>
                                            <p className="text-sm text-slate-400">Complete some problems to see grades here</p>
                                        </div>
                                    )}
                                </div>

                                {/* Export Button */}
                                <button
                                    onClick={exportGrades}
                                    disabled={grades.length === 0}
                                    className={`w-full py-4 rounded-xl font-bold text-lg flex items-center justify-center gap-2 transition-all ${
                                        grades.length > 0
                                            ? 'bg-emerald-600 text-white hover:bg-emerald-500 shadow-lg'
                                            : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                                    }`}
                                >
                                    <Download size={20} />
                                    Export Grades (CSV)
                                </button>

                                <p className="text-xs text-slate-400 text-center">
                                    Download includes detailed breakdown of all problems attempted this session
                                </p>
                            </div>
                        ) : activeTab === 'all-students' ? (
                            <div className="space-y-4">
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="text-lg font-bold text-slate-800">All Saved Student Data</h3>
                                    <span className="text-sm text-slate-500">{allStudentData.length} students</span>
                                </div>

                                {allStudentData.length > 0 ? (
                                    <div className="space-y-3">
                                        {allStudentData.map((student, idx) => {
                                            const studentStats = {
                                                total: student.grades.length,
                                                avg: student.grades.length > 0
                                                    ? Math.round(student.grades.reduce((sum, g) => sum + g.score, 0) / student.grades.length)
                                                    : 0,
                                                perfect: student.grades.filter(g => g.mistakes === 0 && g.hintsUsed === 0).length,
                                            };

                                            return (
                                                <div
                                                    key={idx}
                                                    className="bg-slate-50 rounded-xl p-4 border border-slate-200 hover:border-indigo-300 transition-colors"
                                                >
                                                    <div className="flex items-center justify-between mb-3">
                                                        <div className="flex items-center gap-3">
                                                            <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center">
                                                                <User size={20} className="text-indigo-600" />
                                                            </div>
                                                            <div>
                                                                <div className="font-bold text-slate-800">{student.studentName}</div>
                                                                <div className="text-xs text-slate-500">
                                                                    Last active: {new Date(student.lastSession).toLocaleDateString()}
                                                                </div>
                                                            </div>
                                                        </div>
                                                        <button
                                                            onClick={() => setSelectedStudent(selectedStudent === student.studentName ? null : student.studentName)}
                                                            className="text-xs text-indigo-600 font-medium hover:underline"
                                                        >
                                                            {selectedStudent === student.studentName ? 'Hide Details' : 'View Details'}
                                                        </button>
                                                    </div>

                                                    <div className="grid grid-cols-3 gap-2 text-center">
                                                        <div className="bg-white rounded-lg p-2">
                                                            <div className="text-lg font-bold text-slate-800">{studentStats.total}</div>
                                                            <div className="text-xs text-slate-500">Problems</div>
                                                        </div>
                                                        <div className="bg-white rounded-lg p-2">
                                                            <div className={`text-lg font-bold ${studentStats.avg >= 80 ? 'text-emerald-500' : studentStats.avg >= 60 ? 'text-amber-500' : 'text-red-500'}`}>
                                                                {studentStats.avg}%
                                                            </div>
                                                            <div className="text-xs text-slate-500">Average</div>
                                                        </div>
                                                        <div className="bg-white rounded-lg p-2">
                                                            <div className="text-lg font-bold text-yellow-500">{studentStats.perfect}</div>
                                                            <div className="text-xs text-slate-500">Perfect</div>
                                                        </div>
                                                    </div>

                                                    {/* Expanded Details */}
                                                    {selectedStudent === student.studentName && student.grades.length > 0 && (
                                                        <div className="mt-4 pt-4 border-t border-slate-200">
                                                            <div className="max-h-40 overflow-y-auto">
                                                                <table className="w-full text-xs">
                                                                    <thead className="bg-slate-100 sticky top-0">
                                                                        <tr className="text-left font-bold text-slate-500 uppercase">
                                                                            <th className="px-2 py-1">Lesson</th>
                                                                            <th className="px-2 py-1">Phase</th>
                                                                            <th className="px-2 py-1">Score</th>
                                                                            <th className="px-2 py-1">Date</th>
                                                                        </tr>
                                                                    </thead>
                                                                    <tbody className="divide-y divide-slate-100">
                                                                        {student.grades.slice(-10).reverse().map((g, gIdx) => (
                                                                            <tr key={gIdx} className="hover:bg-slate-100">
                                                                                <td className="px-2 py-1">{g.lessonType === 'inequalities' ? 'Ineq' : 'x²=p'}</td>
                                                                                <td className="px-2 py-1">P{g.phase}-#{g.problem}</td>
                                                                                <td className={`px-2 py-1 font-bold ${g.score >= 80 ? 'text-emerald-500' : 'text-amber-500'}`}>{g.score}</td>
                                                                                <td className="px-2 py-1 text-slate-400">{new Date(g.timestamp).toLocaleDateString()}</td>
                                                                            </tr>
                                                                        ))}
                                                                    </tbody>
                                                                </table>
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                ) : (
                                    <div className="bg-slate-50 rounded-xl p-8 text-center">
                                        <div className="text-4xl mb-2">👥</div>
                                        <p className="text-slate-600 font-medium">No student data saved yet</p>
                                        <p className="text-sm text-slate-400">Students will appear here after they enter their name and complete problems</p>
                                    </div>
                                )}

                                {/* Export All Button */}
                                {allStudentData.length > 0 && (
                                    <button
                                        onClick={() => {
                                            // Export all student data as CSV
                                            const headers = ['Student Name', 'Lesson', 'Phase', 'Problem', 'Score', 'Mistakes', 'Hints', 'Date'];
                                            const rows: string[][] = [];
                                            allStudentData.forEach(student => {
                                                student.grades.forEach(g => {
                                                    rows.push([
                                                        student.studentName,
                                                        g.lessonType === 'inequalities' ? 'Two-Step Inequalities' : 'Solving x² = p',
                                                        `Phase ${g.phase}`,
                                                        `Problem ${g.problem}`,
                                                        g.score.toString(),
                                                        g.mistakes.toString(),
                                                        g.hintsUsed.toString(),
                                                        new Date(g.timestamp).toLocaleString()
                                                    ]);
                                                });
                                            });

                                            const csvContent = [headers, ...rows].map(row => row.join(',')).join('\n');
                                            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
                                            const url = URL.createObjectURL(blob);
                                            const link = document.createElement('a');
                                            link.href = url;
                                            link.download = `all_students_grades_${new Date().toISOString().split('T')[0]}.csv`;
                                            document.body.appendChild(link);
                                            link.click();
                                            document.body.removeChild(link);
                                            URL.revokeObjectURL(url);
                                        }}
                                        className="w-full py-4 bg-indigo-600 text-white rounded-xl font-bold text-lg flex items-center justify-center gap-2 hover:bg-indigo-500 shadow-lg transition-all"
                                    >
                                        <Download size={20} />
                                        Export All Students (CSV)
                                    </button>
                                )}

                                {/* Clear Data Button */}
                                {allStudentData.length > 0 && (
                                    <button
                                        onClick={() => {
                                            if (confirm('Are you sure you want to delete ALL student data? This cannot be undone.')) {
                                                localStorage.removeItem('aiAcademy_allStudents');
                                                onClose();
                                            }
                                        }}
                                        className="w-full py-3 border-2 border-red-200 text-red-600 rounded-xl font-bold text-sm flex items-center justify-center gap-2 hover:bg-red-50 transition-all"
                                    >
                                        <Trash2 size={16} />
                                        Clear All Student Data
                                    </button>
                                )}
                            </div>
                        ) : null}
                    </div>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
};

export default TeacherDashboard;
