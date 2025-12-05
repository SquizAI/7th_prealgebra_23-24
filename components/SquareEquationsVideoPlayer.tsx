
import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ExternalLink, AlertCircle, Youtube, Clock } from 'lucide-react';

interface VideoPlayerProps {
    phaseTitle: string;
    videoTitle: string;
    duration: string;
    phaseIndex: number;
}

// Video data with timestamps for each phase
const videoData = [
  {
    id: "mbc3_e5lWw0", // Khan Academy - Introduction to square roots
    title: "Introduction to Square Roots",
    channel: "Khan Academy",
    fullDuration: "5:23",
    watchSegment: null, // Watch full video
    description: "Learn about the square root symbol and what it means to find a square root."
  },
  {
    id: "B4zejSI8zho", // Math Antics - Exponents and Square Roots
    title: "Exponents and Square Roots",
    channel: "Math Antics",
    fullDuration: "11:08",
    watchSegment: { start: 121, end: 608, label: "Watch 2:01 - 10:08 (Roots & Perfect Squares)" },
    description: "Perfect squares, calculating roots, and why they matter."
  },
  {
    id: "NybHckSEQBI", // Khan Academy - Equations with square & cube roots
    title: "Solving x² = p Equations",
    channel: "Khan Academy",
    fullDuration: "4:47",
    watchSegment: null,
    description: "Learn to solve equations like x² = 16 by taking the square root of both sides."
  },
  {
    id: "Lh7NMBPFVZw", // Khan Academy - How to approximate square roots
    title: "Real-World Square Root Applications",
    channel: "Khan Academy",
    fullDuration: "4:47",
    watchSegment: null,
    description: "Apply square roots to real-world problems and estimate non-perfect squares."
  },
  {
    id: "B4zejSI8zho", // Math Antics review
    title: "Mastery Review: Squares & Roots",
    channel: "Math Antics",
    fullDuration: "11:08",
    watchSegment: { start: 543, end: 668, label: "Watch 9:03 - 11:08 (Perfect Squares Summary)" },
    description: "Final review of perfect squares and square roots concepts."
  }
];

export const SquareEquationsVideoPlayer: React.FC<VideoPlayerProps> = ({ phaseTitle, videoTitle, duration, phaseIndex }) => {
  const [hasError, setHasError] = useState(false);

  const currentVideo = videoData[phaseIndex] || videoData[0];
  const videoId = currentVideo.id;
  const origin = typeof window !== 'undefined' ? window.location.origin : '';

  // Build embed URL with optional start time
  let embedUrl = `https://www.youtube.com/embed/${videoId}?modestbranding=1&rel=0&origin=${origin}`;
  if (currentVideo.watchSegment) {
    embedUrl += `&start=${currentVideo.watchSegment.start}`;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-4xl mx-auto bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-300"
    >
      <div className="bg-slate-900 p-4 text-white flex justify-between items-center">
        <div>
            <h3 className="text-lg font-bold flex items-center gap-2">
            <span className="bg-purple-600 text-white text-xs px-2 py-1 rounded uppercase tracking-wider font-bold">Phase {phaseIndex + 1}</span>
            {phaseTitle}
            </h3>
            <p className="text-xs text-slate-400 mt-1">{currentVideo.channel}: {currentVideo.title} • {currentVideo.fullDuration}</p>
        </div>
        <div className="flex gap-2">
            <div className="w-3 h-3 rounded-full bg-red-500"></div>
            <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
            <div className="w-3 h-3 rounded-full bg-green-500"></div>
        </div>
      </div>

      {/* Watch segment notice */}
      {currentVideo.watchSegment && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 flex items-center gap-2">
          <Clock size={16} className="text-amber-600" />
          <span className="text-sm font-medium text-amber-800">
            {currentVideo.watchSegment.label}
          </span>
        </div>
      )}

      <div className="aspect-w-16 aspect-h-9 bg-black relative group">
        {!hasError ? (
            <iframe
                className="w-full h-[450px]"
                src={embedUrl}
                title={currentVideo.title}
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                onError={() => setHasError(true)}
            ></iframe>
        ) : (
            <div className="w-full h-[450px] flex flex-col items-center justify-center text-white bg-slate-800 p-8 text-center">
                <AlertCircle size={48} className="text-yellow-500 mb-4"/>
                <h3 className="text-xl font-bold mb-2">Video Load Issue</h3>
                <p className="text-slate-400 mb-6 max-w-md">The video player was blocked by your browser or network. You can watch it directly on YouTube.</p>
                <a
                    href={`https://www.youtube.com/watch?v=${videoId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-red-600 text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 hover:bg-red-500 transition-colors shadow-lg"
                >
                    <Youtube size={24}/> Watch on YouTube
                </a>
            </div>
        )}
      </div>

      <div className="p-4 bg-slate-50 border-b border-slate-200 flex justify-end">
            <a
                href={`https://www.youtube.com/watch?v=${videoId}${currentVideo.watchSegment ? `&t=${currentVideo.watchSegment.start}` : ''}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-bold text-slate-500 flex items-center gap-1 hover:text-purple-600"
            >
                <ExternalLink size={12}/> Open in new tab
            </a>
      </div>

      <div className="p-8 bg-white">
        <h4 className="font-bold text-slate-900 mb-4 border-b border-slate-200 pb-2">Key Takeaways - MA.8.AR.2.3</h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-slate-50 p-5 rounded-xl border border-slate-200 shadow-sm">
                <div className="text-3xl mb-3">√</div>
                <h4 className="font-bold text-slate-900 text-lg">Square Root</h4>
                <p className="text-sm text-slate-700 font-medium leading-relaxed">
                    √p asks: "What number times itself equals p?"
                </p>
            </div>

            <div className="bg-amber-50 p-5 rounded-xl border border-amber-200 shadow-sm relative overflow-hidden">
                <div className="absolute top-0 right-0 p-2 opacity-10 text-amber-900 text-6xl font-black">±</div>
                <div className="text-3xl mb-3">±</div>
                <h4 className="font-bold text-amber-900 text-lg">Two Solutions!</h4>
                <p className="text-sm text-amber-800 font-bold leading-relaxed">
                    x² = 16 has TWO answers: x = +4 AND x = -4
                </p>
            </div>

            <div className="bg-slate-50 p-5 rounded-xl border border-slate-200 shadow-sm">
                <div className="text-3xl mb-3">✓</div>
                <h4 className="font-bold text-slate-900 text-lg">Perfect Squares</h4>
                <p className="text-sm text-slate-700 font-medium leading-relaxed">
                   1, 4, 9, 16, 25, 36, 49, 64, 81, 100, 121, 144, 169, 196, 225
                </p>
            </div>
        </div>
      </div>
    </motion.div>
  );
};
