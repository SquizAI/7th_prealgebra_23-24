
import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ExternalLink, AlertCircle, Youtube } from 'lucide-react';

interface VideoPlayerProps {
    phaseTitle: string;
    videoTitle: string;
    duration: string;
    phaseIndex: number;
}

export const VideoPlayer: React.FC<VideoPlayerProps> = ({ phaseTitle, videoTitle, duration, phaseIndex }) => {
  const [hasError, setHasError] = useState(false);

  // Specific Video IDs for the 5 Phases
  const videoIds = [
    "y7QLay8wrW8", // Phase 1: Basic Inequalities
    "PNXozoJWsWc", // Phase 2: Multiplying & Dividing
    "0T-FXpwEZa4", // Phase 3: Solving Two-Step with Flip Rule
    "vITvOClTDG0", // Phase 4: Word Problems
    "vITvOClTDG0"  // Phase 5: Mastery (Reusing Word Problems or use a dedicated Review video if available)
  ];

  const videoId = videoIds[phaseIndex] || videoIds[0];
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const embedUrl = `https://www.youtube.com/embed/${videoId}?modestbranding=1&rel=0&origin=${origin}`;

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-4xl mx-auto bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-300"
    >
      <div className="bg-slate-900 p-4 text-white flex justify-between items-center">
        <div>
            <h3 className="text-lg font-bold flex items-center gap-2">
            <span className="bg-indigo-600 text-white text-xs px-2 py-1 rounded uppercase tracking-wider font-bold">Phase {phaseIndex + 1}</span>
            {phaseTitle}
            </h3>
            <p className="text-xs text-slate-400 mt-1">{videoTitle} • {duration}</p>
        </div>
        <div className="flex gap-2">
            <div className="w-3 h-3 rounded-full bg-red-500"></div>
            <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
            <div className="w-3 h-3 rounded-full bg-green-500"></div>
        </div>
      </div>
      
      <div className="aspect-w-16 aspect-h-9 bg-black relative group">
        {!hasError ? (
            <iframe 
                className="w-full h-[450px]"
                src={embedUrl}
                title={videoTitle}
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
                href={`https://www.youtube.com/watch?v=${videoId}`} 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-xs font-bold text-slate-500 flex items-center gap-1 hover:text-indigo-600"
            >
                <ExternalLink size={12}/> Open in new tab
            </a>
      </div>

      <div className="p-8 bg-white">
        <h4 className="font-bold text-slate-900 mb-4 border-b border-slate-200 pb-2">Key Takeaways from Mr. J</h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-slate-50 p-5 rounded-xl border border-slate-200 shadow-sm">
                <div className="text-3xl mb-3">📝</div>
                <h4 className="font-bold text-slate-900 text-lg">Isolate Variable</h4>
                <p className="text-sm text-slate-700 font-medium leading-relaxed">
                    Just like equations: Move the constant first, then the coefficient.
                </p>
            </div>
            
            {phaseIndex >= 1 ? (
                <div className="bg-red-50 p-5 rounded-xl border border-red-200 shadow-sm relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-2 opacity-10 text-red-900 text-6xl font-black">!</div>
                    <div className="text-3xl mb-3">⚠️</div>
                    <h4 className="font-bold text-red-900 text-lg">The Flip Rule</h4>
                    <p className="text-sm text-red-800 font-bold leading-relaxed">
                        Multiply or divide by a negative? FLIP the inequality sign!
                    </p>
                </div>
            ) : (
                <div className="bg-slate-50 p-5 rounded-xl border border-slate-200 shadow-sm">
                    <div className="text-3xl mb-3">⚖️</div>
                    <h4 className="font-bold text-slate-900 text-lg">Inverse Ops</h4>
                    <p className="text-sm text-slate-700 font-medium leading-relaxed">
                        Addition undoes subtraction. Division undoes multiplication.
                    </p>
                </div>
            )}

            <div className="bg-slate-50 p-5 rounded-xl border border-slate-200 shadow-sm">
                <div className="text-3xl mb-3">🧠</div>
                <h4 className="font-bold text-slate-900 text-lg">Check It</h4>
                <p className="text-sm text-slate-700 font-medium leading-relaxed">
                   Plug your answer back in. Does it make the statement true?
                </p>
            </div>
        </div>
      </div>
    </motion.div>
  );
};
