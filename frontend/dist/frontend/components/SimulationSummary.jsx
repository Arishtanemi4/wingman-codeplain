import React from 'react';
import { CheckCircle2, TrendingUp, TrendingDown, BarChart3 } from 'lucide-react';

/**
 * Helper component for the compatibility bar chart.
 */
export const SortedBarChart = ({ results }) => {
  const sorted = [...results].sort((a, b) => b.agent_metadata.compatibility_score - a.agent_metadata.compatibility_score);
  
  return (
    <div className="space-y-3">
      {sorted.map((res) => (
        <div key={res._archetype} className="group">
          <div className="flex justify-between text-xs mb-1">
            <span className="text-slate-400 capitalize">{res._archetype.replace(/_/g, ' ')}</span>
            <span className="text-purple-400 font-bold">{res.agent_metadata.compatibility_score}%</span>
          </div>
          <div className="w-full bg-slate-900 rounded-full h-1.5 overflow-hidden">
            <div 
              className="bg-purple-500 h-full rounded-full transition-all duration-1000 group-hover:bg-purple-400"
              style={{ width: `${res.agent_metadata.compatibility_score}%` }}
            ></div>
          </div>
        </div>
      ))}
    </div>
  );
};

/**
 * Renders the overview of simulation results including average score and match highlights.
 */
const SimulationSummary = ({ summary, evalResults }) => {
  if (!summary || !evalResults) return null;

  return (
    <div className="mb-10 grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in slide-in-from-top-4 duration-700">
      <div className="lg:col-span-2 bg-slate-800 border border-slate-700 rounded-2xl p-8 flex flex-col md:flex-row gap-8 items-center">
        <div className="text-center md:text-left">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">Average Compatibility</span>
          <div className="text-6xl font-black text-white mt-1">{summary.avg}%</div>
          <div className="mt-4 flex items-center gap-2 text-green-400 bg-green-400/10 px-3 py-1 rounded-full text-sm font-medium">
            <CheckCircle2 size={16} />
            Simulation Complete
          </div>
        </div>
        
        <div className="flex-grow grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
          <div className="bg-slate-900/50 p-4 rounded-xl border border-slate-700">
            <div className="flex items-center gap-2 text-purple-400 mb-1">
              <TrendingUp size={16} />
              <span className="text-xs font-bold uppercase">Strongest Match</span>
            </div>
            <p className="text-lg font-bold text-white capitalize">{summary.most._archetype.replace(/_/g, ' ')}</p>
            <p className="text-sm text-slate-400">{summary.most.agent_metadata.agent_name}</p>
          </div>
          <div className="bg-slate-900/50 p-4 rounded-xl border border-slate-700">
            <div className="flex items-center gap-2 text-slate-500 mb-1">
              <TrendingDown size={16} />
              <span className="text-xs font-bold uppercase">Weakest Match</span>
            </div>
            <p className="text-lg font-bold text-white capitalize">{summary.least._archetype.replace(/_/g, ' ')}</p>
            <p className="text-sm text-slate-400">{summary.least.agent_metadata.agent_name}</p>
          </div>
        </div>
      </div>

      <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6">
        <div className="flex items-center gap-2 mb-6 text-slate-300 font-bold">
          <BarChart3 size={18} />
          <span>Archetype Spread</span>
        </div>
        <SortedBarChart results={evalResults} />
      </div>
    </div>
  );
};

export default SimulationSummary;