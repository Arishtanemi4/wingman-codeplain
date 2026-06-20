import React from 'react';
import { Lightbulb, Target, AlertCircle, ChevronRight } from 'lucide-react';

const ArchetypeBadge = ({ archetype }) => {
  const label = archetype.replace(/_/g, ' ');
  // Color mapping based on archetype groups defined in :Archetype:
  const colors = {
    intellectual: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
    creative: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
    adventurer: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
    careerist: 'bg-slate-500/20 text-slate-300 border-slate-500/30',
    nurturer: 'bg-pink-500/20 text-pink-400 border-pink-500/30',
    rebel: 'bg-red-500/20 text-red-400 border-red-500/30',
    social_butterfly: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
    homebody: 'bg-teal-500/20 text-teal-400 border-teal-500/30',
    athlete: 'bg-green-500/20 text-green-400 border-green-500/30',
    spiritualist: 'bg-indigo-500/20 text-indigo-400 border-indigo-500/30',
    free_spirit: 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30',
    traditionalist: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  };

  const colorClass = colors[archetype] || 'bg-slate-700 text-slate-300 border-slate-600';

  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-medium border ${colorClass} capitalize`}>
      {label}
    </span>
  );
};

const AnalysisDisplay = ({ result }) => {
  if (!result) return null;

  const { top_recommendations, hobby_feedback, archetype_gaps } = result;

  return (
    <div className="mt-12 space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Top Recommendations */}
      <section>
        <div className="flex items-center gap-2 mb-4 text-purple-400">
          <Lightbulb size={24} />
          <h2 className="text-xl font-bold text-white">Priority Recommendations</h2>
        </div>
        <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-6">
          <ul className="space-y-4">
            {top_recommendations.map((rec, index) => (
              <li key={index} className="flex gap-4 items-start">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-purple-600 text-white text-xs flex items-center justify-center font-bold mt-0.5">
                  {index + 1}
                </span>
                <p className="text-slate-200">{rec}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Hobby Analysis */}
      <section>
        <div className="flex items-center gap-2 mb-4 text-purple-400">
          <Target size={24} />
          <h2 className="text-xl font-bold text-white">Hobby Optimization</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {hobby_feedback.map((item, idx) => (
            <div key={idx} className="bg-slate-800/50 border border-slate-700 rounded-xl p-5 hover:border-slate-600 transition-colors">
              <div className="flex justify-between items-start mb-3">
                <h3 className="font-bold text-slate-100">{item.hobby}</h3>
                <div className="flex flex-wrap gap-1 justify-end">
                  {item.appeals_to.map(arch => (
                    <ArchetypeBadge key={arch} archetype={arch} />
                  ))}
                </div>
              </div>
              <div className="space-y-3">
                <div>
                  <span className="text-[10px] uppercase tracking-wider font-bold text-slate-500">Direction</span>
                  <p className="text-sm text-slate-300">{item.improvement_direction}</p>
                </div>
                <div className="bg-purple-500/5 border border-purple-500/10 rounded-lg p-3">
                  <span className="text-[10px] uppercase tracking-wider font-bold text-purple-400">Standout Tip</span>
                  <p className="text-sm text-slate-200 italic">"{item.standout_tip}"</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Archetype Gaps */}
      <section>
        <div className="flex items-center gap-2 mb-4 text-purple-400">
          <AlertCircle size={24} />
          <h2 className="text-xl font-bold text-white">Archetype Gaps</h2>
        </div>
        <div className="space-y-4">
          {archetype_gaps.map((gap, idx) => (
            <div key={idx} className="bg-slate-800/50 border border-slate-700 rounded-xl overflow-hidden flex flex-col sm:flex-row">
              <div className="p-5 flex-grow">
                <div className="flex items-center gap-3 mb-2">
                  <ArchetypeBadge archetype={gap.archetype} />
                  <span className="text-slate-400 text-sm">Opportunity</span>
                </div>
                <p className="text-slate-300 text-sm leading-relaxed">{gap.reason}</p>
              </div>
              <div className="bg-slate-700/30 p-5 sm:w-1/3 border-t sm:border-t-0 sm:border-l border-slate-700">
                <span className="text-[10px] uppercase tracking-wider font-bold text-green-400 block mb-1">Quick Win</span>
                <div className="flex items-start gap-2">
                  <ChevronRight size={16} className="text-green-500 shrink-0 mt-0.5" />
                  <p className="text-sm text-slate-200">{gap.quick_win}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default AnalysisDisplay;