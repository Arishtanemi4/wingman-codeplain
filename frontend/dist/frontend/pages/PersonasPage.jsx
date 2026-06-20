import React, { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useWingman } from '../context/WingmanContext';
import { userKey } from '../services/auth';
import { Loader2, Users } from 'lucide-react';
import ArchetypeInsightCard from '../components/ArchetypeInsightCard';

/**
 * PersonasPage
 * Displays how the user's analyzed profile interacts with various female archetypes.
 */
const PersonasPage = () => {
  const { getInsights, insightsResult, insightsLoading, insightsError, evalResults } = useWingman();
  
  const profile = useMemo(() => {
    const saved = localStorage.getItem(userKey('profile'));
    try {
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      console.error("[PersonasPage] Failed to parse profile from localStorage", e);
      return null;
    }
  }, []);

  // Determine the most compatible archetype from simulation results
  const topArchetypeKey = useMemo(() => {
    if (!evalResults || evalResults.length === 0) return null;
    
    // Sort to find the highest score. _archetype is injected server-side.
    const sorted = [...evalResults].sort((a, b) => 
      (b.compatibility_score || 0) - (a.compatibility_score || 0)
    );
    return sorted[0]?._archetype || null;
  }, [evalResults]);

  useEffect(() => {
    // Only fetch insights if we have a valid profile and haven't loaded them yet
    if (profile?.hobbies?.length > 0 && !insightsResult && !insightsLoading) {
      getInsights(profile);
    }
  }, [profile, getInsights, insightsResult, insightsLoading]);

  // Guard clause for missing profile data
  if (!profile || !profile.hobbies || profile.hobbies.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center">
        <div className="bg-slate-800 border border-slate-700 rounded-3xl p-12">
          <Users size={48} className="mx-auto text-slate-600 mb-4" />
          <h1 className="text-2xl font-bold text-white mb-2">No Profile Found</h1>
          <p className="text-slate-400 mb-8">
            We need your profile details and hobbies to generate archetype compatibility insights.
          </p>
          <Link 
            to="/analyze" 
            className="inline-flex items-center px-6 py-3 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-xl transition-colors"
          >
            Complete Profile Analysis
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-white">Archetype Insights</h1>
        <p className="text-slate-400 mt-2">How your current profile resonates across all 12 female archetypes.</p>
      </header>

      {insightsLoading ? (
        <div className="flex flex-col items-center justify-center py-20">
          <Loader2 size={48} className="text-purple-500 animate-spin mb-4" />
          <p className="text-slate-400 animate-pulse">Simulating archetype reactions...</p>
        </div>
      ) : insightsError ? (
        <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-6 text-center">
          <p className="text-red-400">{insightsError}</p>
          <button 
            onClick={() => getInsights(profile)}
            className="mt-4 text-sm font-bold text-white underline"
          >
            Try Again
          </button>
        </div>
      ) : insightsResult ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
          {insightsResult.map((insight) => (
            <ArchetypeInsightCard 
              key={insight.archetype} 
              insight={insight} 
              isMostCompatible={insight.archetype === topArchetypeKey}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
};

export default PersonasPage;