import { api, slowApi } from './api';
import { stripPreviews } from './imageUtils';

/**
 * Service to handle API interactions for the Wingman application.
 */

const API_BASE = import.meta.env.VITE_API_URL;

/**
 * Runs the profile analysis.
 */
export const performAnalysis = async (profile) => {
  if (!profile.name || !profile.age || !profile.bio) {
    throw new Error("Missing required profile fields (name, age, bio).");
  }

  const sanitizedProfile = {
    ...profile,
    image_analyses: profile.image_analyses ? stripPreviews(profile.image_analyses) : []
  };

  const response = await slowApi.post('/api/analyze', sanitizedProfile);
  return response.data;
};

/**
 * Fetches insights for a specific profile.
 */
export const fetchInsights = async (profile) => {
  const sanitizedProfile = {
    ...profile,
    image_analyses: profile.image_analyses ? stripPreviews(profile.image_analyses) : []
  };

  const response = await slowApi.post('/api/evaluate/insights', sanitizedProfile);
  return response.data;
};

/**
 * Fetches specific persona details by name.
 */
export const fetchPersona = async (name) => {
  const response = await api.get(`/personas/${name}`);
  return response.data;
};

/**
 * Sends a message to a specific persona and gets a reply.
 */
export const sendMessage = async (personaName, message, profile) => {
  const sanitizedProfile = {
    ...profile,
    image_analyses: profile.image_analyses ? stripPreviews(profile.image_analyses) : []
  };

  const response = await api.post(`/chat/${personaName}`, {
    message,
    profile: sanitizedProfile
  });
  return response.data;
};

/**
 * Handles the Server-Sent Events (SSE) stream for profile evaluation.
 */
export const streamEvaluation = async (profile, signal, onEvent) => {
  const submissionData = {
    ...profile,
    image_analyses: profile.image_analyses ? stripPreviews(profile.image_analyses) : []
  };

  const response = await fetch(`${API_BASE}/evaluate/stream`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(submissionData),
    signal,
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`HTTP ${response.status}: ${errorText || 'Failed to connect to simulation stream'}`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop();

      for (const line of lines) {
        const trimmedLine = line.trim();
        if (!trimmedLine || !trimmedLine.startsWith('data:')) continue;

        const jsonStr = trimmedLine.replace(/^data:\s*/, '');
        try {
          const event = JSON.parse(jsonStr);
          onEvent(event);
        } catch (parseErr) {
          console.error("[wingmanService:streamEvaluation] Failed to parse SSE chunk:", parseErr, jsonStr);
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
};