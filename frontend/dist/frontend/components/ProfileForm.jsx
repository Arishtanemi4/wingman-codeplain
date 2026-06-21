import React from 'react';
import { AlertCircle, Loader2, Send } from 'lucide-react';
import TagInput from './TagInput';
import { useProfileForm } from '../hooks/useProfileForm';

/**
 * ProfileForm Component
 * 
 * Handles the data entry and validation for the profile analysis.
 * Displays server errors (including HTTP 500) in a styled error block.
 * 
 * @param {Object} props
 * @param {Function} props.onSubmit - Callback function to trigger analysis
 * @param {boolean} props.isLoading - Loading state from context
 * @param {string} props.serverError - Error message from context
 */
const ProfileForm = ({ onSubmit, isLoading, serverError }) => {
  const { state, setters, validateAndSubmit } = useProfileForm(onSubmit);
  const { name, age, occupation, bio, hobbies, localError } = state;
  const { setName, setAge, setOccupation, setBio, setHobbies } = setters;

  return (
    <form 
      onSubmit={validateAndSubmit} 
      className="bg-slate-800 border border-slate-700 rounded-xl p-6 shadow-xl space-y-5"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1">
          <label className="block text-sm font-semibold text-slate-300">Name *</label>
          <input
            type="text"
            name="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all"
            placeholder="e.g. Alex"
            disabled={isLoading}
          />
        </div>
        <div className="space-y-1">
          <label className="block text-sm font-semibold text-slate-300">Age *</label>
          <input
            type="number"
            name="age"
            value={age}
            onChange={(e) => setAge(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all"
            placeholder="25"
            disabled={isLoading}
          />
        </div>
      </div>

      <div className="space-y-1">
        <label className="block text-sm font-semibold text-slate-300">Occupation</label>
        <input
          type="text"
          name="occupation"
          value={occupation}
          onChange={(e) => setOccupation(e.target.value)}
          className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all"
          placeholder="What do you do for a living?"
          disabled={isLoading}
        />
      </div>

      <div className="space-y-1">
        <label className="block text-sm font-semibold text-slate-300">Hobbies *</label>
        <TagInput 
          tags={hobbies} 
          onChange={setHobbies} 
          placeholder="Type a hobby and press Enter..." 
        />
      </div>

      <div className="space-y-1">
        <label className="block text-sm font-semibold text-slate-300">Bio *</label>
        <textarea
          name="bio"
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          rows={5}
          className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all resize-none"
          placeholder="Write your dating app bio here..."
          disabled={isLoading}
        />
      </div>

      {/* Styled Error Block for Local Validation and HTTP 500 Server Errors */}
      {(localError || serverError) && (
        <div className="flex items-start gap-3 p-4 bg-red-500/10 border border-red-500/50 rounded-lg text-red-400 text-sm animate-in fade-in slide-in-from-top-1">
          <AlertCircle size={20} className="shrink-0" />
          <div className="flex-1">
            <p className="font-bold">Analysis Error</p>
            <p className="mt-0.5 whitespace-pre-wrap">
              {localError || serverError}
            </p>
          </div>
        </div>
      )}

      <button
        type="submit"
        disabled={isLoading}
        className="w-full flex items-center justify-center gap-2 bg-purple-600 hover:bg-purple-500 disabled:bg-slate-700 disabled:text-slate-400 disabled:cursor-not-allowed text-white font-bold py-3.5 rounded-lg transition-all shadow-lg shadow-purple-900/20 active:scale-[0.98]"
      >
        {isLoading ? (
          <>
            <Loader2 className="animate-spin" size={20} />
            <span>Analyzing Profile...</span>
          </>
        ) : (
          <>
            <Send size={18} />
            <span>Start Analysis</span>
          </>
        )}
      </button>
    </form>
  );
};

export default ProfileForm;