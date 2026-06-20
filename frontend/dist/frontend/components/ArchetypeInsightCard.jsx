import React from 'react';
import { CheckCircle2, AlertCircle, Star, MessageSquare } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

/**
 * ArchetypeInsightCard
 * Displays strengths and friction points for a specific female archetype
 * based on the user's profile analysis. Includes a CTA to chat.
 */
const ArchetypeInsightCard = ({ insight, isMostCompatible }) => {
  const navigate = useNavigate();
  
  if (!insight) return null;

  const { archetype, pros, cons } = insight;
  const label = archetype.replace(/_/g, ' ');

  const colors = {
    intellectual: 'border-blue-500/30 bg-blue-500/10 text-blue-400 hover:bg-blue-500/20',
    creative: 'border-purple-500/30 bg-purple-500/10 text-purple-400 hover:bg-purple-500/20',
    adventurer: 'border-orange-500/30 bg-orange-500/10 text-orange-400 hover:bg-orange-500/20',
    careerist: 'border-slate-500/30 bg-slate-500/10 text-slate-300 hover:bg-slate-500/20',
    nurturer: 'border-pink-500/30 bg-pink-500/10 text-pink-400 hover:bg-pink-500/20',
    rebel: 'border-red-500/30 bg-red-500/10 text-red-400 hover:bg-red-500/20',
    social_butterfly: 'border-yellow-500/30 bg-yellow-500/10 text-yellow-400 hover:bg-yellow-500/20',
    homebody: 'border-teal-500/30 bg-teal-500/10 text-teal-400 hover:bg-teal-500/20',
    athlete: 'border-green-500/30 bg-green-500/10 text-green-400 hover:bg-green-500/20',
    spiritualist: 'border-indigo-500/30 bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500/20',
    free_spirit: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-400 hover:bg-cyan-500/20',
    traditionalist: 'border-amber-500/30 bg-amber-500/10 text-amber-400 hover:bg-amber-500/20',
  };

  const colorClass = colors[archetype] || 'border-slate-700 bg-slate-800 text-slate-300';

  const handleChatClick = () => {
    if (!archetype) {
      console.error("[ArchetypeInsightCard] Missing archetype key for navigation");
      return;
    }
    // Navigate to the chat page for this specific archetype persona
    navigate(`/chat/${archetype}`);
  };

  return (
    <div className={`relative bg-slate-800/40 border rounded-xl overflow-hidden flex flex-col h-full transition-all duration-500 ${
      isMostCompatible 
        ? 'border-purple-500 ring-2 ring-purple-500/50 shadow-[0_0_20px_rgba(168,85,247,0.2)] scale-[1.02] z-10' 
        : 'border-slate-700'
    }`}>
      {isMostCompatible && (
        <div className="absolute top-0 right-0 bg-purple-500 text-white text-[10px] font-black px-2 py-1 rounded-bl-lg flex items-center gap-1 uppercase tracking-tighter">
          <Star size={10} fill="currentColor" />
          Most Compatible
        </div>
      )}
      
      <div className={`px-4 py-2 border-b font-bold capitalize text-sm ${colorClass.split(' ').slice(0,3).join(' ')}`}>
        {label}
      </div>
      
      <div className="p-4 flex-grow space-y-4">
        {/* Pros */}
        <div>
          <span className="text-[10px] uppercase tracking-wider font-bold text-slate-500 block mb-2">Strengths</span>
          <ul className="space-y-2">
            {(pros || []).map((pro, i) => (
              <li key={i} className="flex items-start gap-2 text-xs text-slate-200">
                <CheckCircle2 size={14} className="text-green-500 shrink-0 mt-0.5" />
                <span>{pro}</span>
              </li>
            ))}
          </ul>
        </div>
        {/* Cons */}
        <div>
          <span className="text-[10px] uppercase tracking-wider font-bold text-slate-500 block mb-2">Friction Points</span>
          <ul className="space-y-2">
            {(cons || []).map((con, i) => (
              <li key={i} className="flex items-start gap-2 text-xs text-slate-200">
                <AlertCircle size={14} className="text-red-500 shrink-0 mt-0.5" />
                <span>{con}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Chat CTA */}
      <div className="p-4 pt-0">
        <button
          onClick={handleChatClick}
          className={`w-full py-2 px-4 rounded-lg border flex items-center justify-center gap-2 text-xs font-bold transition-colors ${colorClass}`}
        >
          <MessageSquare size={14} />
          Chat with her
        </button>
      </div>
    </div>
  );
};

export default ArchetypeInsightCard;