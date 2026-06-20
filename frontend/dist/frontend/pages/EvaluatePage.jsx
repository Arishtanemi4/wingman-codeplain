import React, { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useWingman } from '../context/WingmanContext';
import { userKey } from '../services/auth';
import { Play, Square, UserPlus, AlertTriangle } from 'lucide-react';
import EvaluationCard from '../components/EvaluationCard';
import SimulationSummary from '../components/SimulationSummary';

const EvaluatePage = () => {
  const { 
    runEvaluate, 
    stopEvaluate, 
    evalResults, 
    evalStatus, 
    evalProgress, 
    evalError 
  } = useWingman();

  const [profile, setProfile] = useState(null);

  useEffect(() => {
    const key = userKey('profile_form_draft');
    const saved = localStorage.getItem(key);
    if (saved) {
      try {
        setProfile(JSON.parse(saved));
      } catch (err) {
        console.error("[EvaluatePage] Failed to parse profile draft:", err);
      }
    }
  }, []);

  const handleStart = () => {
    if (profile) {
      runEvaluate(profile);
    }
  };

  // Summary Logic
  const summary = useMemo(() => {
    if (!evalResults || evalResults.length === 0) return null;
    
    const scores = evalResults.map(r => r.agent_metadata.compatibility_score);
    const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
    
    const sorted = [...evalResults].sort((a, b) => 
      b.agent_metadata.compatibility_score - a.agent_metadata.compatibility_score
    );

    return {
      avg: avg.toFixed(1),
      most: sorted[0],
      least: sorted[sorted.length - 1]
    };
  }, [evalResults]);

  if (!profile) {
    return (
      <div className="max-w-2xl mx-auto p-12 text-center">
        <div className="bg-slate-800 border border-slate-700 rounded-3xl p-10 shadow-2xl">
          <UserPlus size={48} className="mx-auto text-slate-600 mb-4" />
          <h2 className="text-2xl font-bold text-white mb-2">No Profile Found</h2>
          <p className="text-slate-400 mb-8">You need to analyze your profile first before we can run the archetype simulations.</p>
          <Link to="/analyze" className="inline-flex items-center gap-2 bg-purple-600 hover:bg-purple-500 text-white font-bold px-8 py-3 rounded-xl transition-all">
            Go to Analyze
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6 pb-20">
      <header className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-4xl font-black text-white tracking-tight">Archetype Simulation</h1>
          <p className="text-slate-400 mt-2 max-w-xl">
            Watch in real-time as 12 distinct female archetypes evaluate your profile. Discover who swipes right and why.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {evalStatus === 'running' ? (
            <button 
              onClick={stopEvaluate}
              className="flex items-center gap-2 bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 font-bold px-6 py-3 rounded-xl transition-all"
            >
              <Square size={18} fill="currentColor" /> Stop Simulation
            </button>
          ) : (
            <button 
              onClick={handleStart}
              className="flex items-center gap-2 bg-purple-600 hover:bg-purple-500 text-white font-bold px-8 py-3 rounded-xl shadow-lg shadow-purple-900/20 transition-all active:scale-95"
            >
              <Play size={18} fill="currentColor" /> {evalResults.length > 0 ? 'Restart Simulation' : 'Start Simulation'}
            </button>
          )}
        </div>
      </header>

      {/* Simulation Summary Section */}
      {summary && (evalStatus === 'done' || evalResults.length === 12) && (
        <SimulationSummary summary={summary} evalResults={evalResults} />
      )}

      {/* Progress Bar Area */}
      {evalStatus !== 'idle' && evalStatus !== 'done' && evalResults.length < 12 && (
        <div className="mb-10 bg-slate-800 border border-slate-700 rounded-2xl p-4">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-bold text-slate-300">
              {evalStatus === 'running' ? 'Simulating Interactions...' : 'Simulation Halted'}
            </span>
            <span className="text-sm font-black text-purple-400">{evalProgress.done} / {evalProgress.total}</span>
          </div>
          <div className="w-full bg-slate-900 rounded-full h-3 overflow-hidden border border-slate-700">
            <div 
              className={`h-full transition-all duration-500 ${evalStatus === 'error' ? 'bg-red-500' : 'bg-purple-500'}`}
              style={{ width: `${evalProgress.total > 0 ? (evalProgress.done / evalProgress.total) * 100 : 0}%` }}
            ></div>
          </div>
          {evalError && (
            <p className="mt-2 text-sm text-red-400 flex items-center gap-1">
              <AlertTriangle size={14} /> {evalError}
            </p>
          )}
        </div>
      )}

      {/* Results Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {evalResults.map((res, idx) => (
          <div key={`${res._archetype}-${idx}`} className="animate-in fade-in zoom-in-95 duration-500">
            <EvaluationCard result={res} />
          </div>
        ))}

        {evalStatus === 'running' && evalResults.length < evalProgress.total && (
          <div className="bg-slate-800/30 border-2 border-dashed border-slate-700 rounded-2xl flex flex-col items-center justify-center p-10 text-slate-500 animate-pulse">
            <div className="w-12 h-12 rounded-full border-4 border-slate-700 border-t-purple-500 animate-spin mb-4"></div>
            <p className="text-sm font-medium">Modeling next archetype...</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default EvaluatePage;