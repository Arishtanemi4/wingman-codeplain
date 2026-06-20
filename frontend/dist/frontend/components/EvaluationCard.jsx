import React from 'react';
import { Zap, AlertTriangle, MessageSquare, Edit3 } from 'lucide-react';

const ArchetypeBadge = ({ archetype }) => {
  const label = archetype.replace(/_/g, ' ');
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

  return (
    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${colors[archetype] || 'bg-slate-700 text-slate-300 border-slate-600'} uppercase tracking-wider`}>
      {label}
    </span>
  );
};

/**
 * Renders a detailed card for a single archetype simulation result.
 * Includes compatibility score, first impression, dealbreakers, and profile pivots.
 */
const EvaluationCard = ({ result }) => {
  if (!result) return null;

  const { agent_metadata, psychological_critique, actionable_feedback, _archetype } = result;

  return (
    <div className="bg-slate-800 border border-slate-700 rounded-2xl overflow-hidden hover:border-purple-500/40 transition-all duration-300 flex flex-col h-full shadow-lg">
      <div className="p-5 border-b border-slate-700/50 bg-slate-800/50">
        <div className="flex justify-between items-start mb-3">
          <ArchetypeBadge archetype={_archetype} />
          <div className="text-right">
            <span className="block text-[10px] uppercase font-bold text-slate-500">Compatibility</span>
            <span className="text-xl font-black text-purple-400">{agent_metadata.compatibility_score}%</span>
          </div>
        </div>
        <h3 className="text-lg font-bold text-white">{agent_metadata.agent_name}</h3>
      </div>

      <div className="p-5 space-y-4 flex-grow">
        <div>
          <span className="flex items-center gap-1.5 text-xs font-bold text-slate-400 uppercase mb-1.5">
            <Zap size={14} className="text-yellow-500" /> First Impression
          </span>
          <p className="text-sm text-slate-300 leading-relaxed">{psychological_critique.first_impression}</p>
        </div>

        {psychological_critique.dealbreakers_detected && (
          <div className="bg-red-500/5 border border-red-500/10 rounded-lg p-3">
            <span className="flex items-center gap-1.5 text-xs font-bold text-red-400 uppercase mb-1">
              <AlertTriangle size={14} /> Dealbreakers
            </span>
            <p className="text-sm text-red-200/80 italic">{psychological_critique.dealbreakers_detected}</p>
          </div>
        )}

        <div className="bg-purple-500/5 border border-purple-500/10 rounded-lg p-3">
          <span className="flex items-center gap-1.5 text-xs font-bold text-purple-400 uppercase mb-1">
            <MessageSquare size={14} /> Direct Thought
          </span>
          <p className="text-sm text-slate-200 italic">"{actionable_feedback.direct_quote}"</p>
        </div>

        <div>
          <span className="flex items-center gap-1.5 text-xs font-bold text-green-400 uppercase mb-1.5">
            <Edit3 size={14} /> Profile Pivot
          </span>
          <p className="text-sm text-slate-300">{actionable_feedback.prompt_changes}</p>
        </div>
      </div>
    </div>
  );
};

export default EvaluationCard;