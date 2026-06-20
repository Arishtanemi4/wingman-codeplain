import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { userKey } from '../services/auth';
import { performAnalysis, fetchInsights, streamEvaluation } from '../services/wingmanService';
import { extractErrorMessage } from '../services/api';

const WingmanContext = createContext();

/**
 * WingmanProvider
 * Manages profile analysis, simulation results, and archetype insights.
 * State is persisted to localStorage using username-scoped keys.
 */
export const WingmanProvider = ({ children, username }) => {
  // Persistence Keys
  const ANALYZE_KEY = userKey('analyze_result');
  const EVAL_RESULTS_KEY = userKey('eval_results');
  const INSIGHTS_KEY = userKey('insights_result');

  // Analyze State
  const [analyzeResult, setAnalyzeResult] = useState(() => {
    try {
      const saved = localStorage.getItem(ANALYZE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch (err) {
      console.error(`[WingmanContext] Failed to load analyzeResult for ${username}:`, err);
      return null;
    }
  });
  const [analyzeLoading, setAnalyzeLoading] = useState(false);
  const [analyzeError, setAnalyzeError] = useState(null);

  // Evaluate State
  const [evalResults, setEvalResults] = useState(() => {
    try {
      const saved = localStorage.getItem(EVAL_RESULTS_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch (err) {
      console.error(`[WingmanContext] Failed to load evalResults for ${username}:`, err);
      return [];
    }
  });
  const [evalStatus, setEvalStatus] = useState('idle'); 
  const [evalProgress, setEvalProgress] = useState({ done: 0, total: 0 });
  const [evalError, setEvalError] = useState(null);

  // Insights State
  const [insightsResult, setInsightsResult] = useState(() => {
    try {
      const saved = localStorage.getItem(INSIGHTS_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch (err) {
      console.error(`[WingmanContext] Failed to load insightsResult for ${username}:`, err);
      return null;
    }
  });
  const [insightsLoading, setInsightsLoading] = useState(false);
  const [insightsError, setInsightsError] = useState(null);

  const abortControllerRef = useRef(null);

  // Sync state to LocalStorage when updated
  useEffect(() => {
    if (analyzeResult) {
      localStorage.setItem(ANALYZE_KEY, JSON.stringify(analyzeResult));
    }
  }, [analyzeResult, ANALYZE_KEY]);

  useEffect(() => {
    if (evalResults && evalResults.length > 0) {
      localStorage.setItem(EVAL_RESULTS_KEY, JSON.stringify(evalResults));
    }
  }, [evalResults, EVAL_RESULTS_KEY]);

  useEffect(() => {
    if (insightsResult) {
      localStorage.setItem(INSIGHTS_KEY, JSON.stringify(insightsResult));
    }
  }, [insightsResult, INSIGHTS_KEY]);

  const runAnalyze = useCallback(async (profile) => {
    setAnalyzeLoading(true);
    setAnalyzeError(null);
    try {
      const data = await performAnalysis(profile);
      setAnalyzeResult(data);
    } catch (err) {
      const message = extractErrorMessage(err);
      setAnalyzeError(`Analysis failed: ${message}`);
    } finally {
      setAnalyzeLoading(false);
    }
  }, []);

  const getInsights = useCallback(async (profile) => {
    if (insightsResult) return;

    setInsightsLoading(true);
    setInsightsError(null);
    try {
      const data = await fetchInsights(profile);
      setInsightsResult(data);
    } catch (err) {
      const message = extractErrorMessage(err);
      setInsightsError(`Failed to load insights: ${message}`);
    } finally {
      setInsightsLoading(false);
    }
  }, [insightsResult]);

  const stopEvaluate = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setEvalStatus(prev => (prev === 'running' ? 'idle' : prev));
  }, []);

  const runEvaluate = useCallback(async (profile) => {
    stopEvaluate();
    
    setEvalResults([]);
    setEvalError(null);
    setEvalStatus('running');
    setEvalProgress({ done: 0, total: 12 });
    localStorage.removeItem(EVAL_RESULTS_KEY);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      await streamEvaluation(profile, controller.signal, (event) => {
        if (event.type === 'start') {
          setEvalProgress({ done: 0, total: event.total || 12 });
        } else if (event.type === 'result') {
          setEvalResults(prev => {
            const updated = [...prev, event.data];
            localStorage.setItem(EVAL_RESULTS_KEY, JSON.stringify(updated));
            return updated;
          });
          setEvalProgress(prev => ({ ...prev, done: event.index + 1 }));
        } else if (event.type === 'done') {
          setEvalStatus('done');
        }
      });
    } catch (err) {
      if (err.name === 'AbortError') {
        console.log("[WingmanContext:runEvaluate] Stream aborted.");
      } else {
        // streamEvaluation throws errors encountered during fetch or reading
        const message = err.message || "An error occurred during evaluation.";
        setEvalError(`Simulation error: ${message}`);
        setEvalStatus('error');
      }
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
    }
  }, [stopEvaluate, EVAL_RESULTS_KEY]);

  const value = {
    analyzeResult,
    analyzeLoading,
    analyzeError,
    runAnalyze,
    evalResults,
    evalStatus,
    evalProgress,
    evalError,
    runEvaluate,
    stopEvaluate,
    insightsResult,
    insightsLoading,
    insightsError,
    getInsights
  };

  return <WingmanContext.Provider value={value}>{children}</WingmanContext.Provider>;
};

export const useWingman = () => {
  const context = useContext(WingmanContext);
  if (!context) {
    throw new Error("useWingman must be used within a WingmanProvider");
  }
  return context;
};