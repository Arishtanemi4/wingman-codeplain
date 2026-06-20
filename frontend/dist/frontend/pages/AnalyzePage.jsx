import React, { useEffect, useState } from 'react';
import { useWingman } from '../context/WingmanContext';
import { currentUsername } from '../services/auth';
import ProfileForm from '../components/ProfileForm';
import PhotoUpload from '../components/PhotoUpload';
import AnalysisDisplay from '../components/AnalysisDisplay';
import { CheckCircle2, Info, Loader2 } from 'lucide-react';

const AnalyzePage = () => {
  const { 
    runAnalyze, 
    analyzeLoading, 
    analyzeError, 
    analyzeResult 
  } = useWingman();

  const username = currentUsername() || 'User';
  const initial = username.charAt(0).toUpperCase();

  const [photoAnalyses, setPhotoAnalyses] = useState([]);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);

  useEffect(() => {
    if (analyzeResult) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [analyzeResult]);

  const handleAddAnalysis = (analysis) => {
    setPhotoAnalyses(prev => [...prev, analysis]);
  };

  const handleRemoveAnalysis = (index) => {
    setPhotoAnalyses(prev => prev.filter((_, i) => i !== index));
  };

  const handleFormSubmit = async (profileData) => {
    const fullProfile = {
      ...profileData,
      image_analyses: photoAnalyses
    };
    await runAnalyze(fullProfile);
  };

  // Determine avatar content: Loading Spinner, first photo, or initial
  const renderAvatarContent = () => {
    if (isUploadingPhoto) {
      return <Loader2 className="animate-spin text-purple-400" size={32} />;
    }
    
    if (photoAnalyses.length > 0 && photoAnalyses[0].preview_url) {
      return <img src={photoAnalyses[0].preview_url} alt="Profile" className="w-full h-full object-cover" />;
    }

    return <span className="text-3xl font-black text-purple-400">{initial}</span>;
  };

  return (
    <div className="max-w-4xl mx-auto p-6 pb-20">
      <header className="mb-8 flex flex-col md:flex-row md:items-center gap-6">
        {/* Avatar Circle */}
        <div className="relative shrink-0">
          <div className="w-20 h-20 rounded-full bg-slate-800 border-2 border-purple-500 flex items-center justify-center overflow-hidden shadow-xl shadow-purple-500/10">
            {renderAvatarContent()}
          </div>
          <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-green-500 border-4 border-slate-900 rounded-full"></div>
        </div>

        <div>
          <h1 className="text-3xl font-bold text-white">Profile Analyzer</h1>
          <p className="text-slate-400 mt-1">
            Refine your presentation. Submit your profile details and photos to see how you resonate with different personality archetypes.
          </p>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <ProfileForm 
            onSubmit={handleFormSubmit} 
            isLoading={analyzeLoading} 
            serverError={analyzeError} 
          />
        </div>

        <div className="space-y-6">
          <PhotoUpload 
            analyses={photoAnalyses} 
            onAnalysisAdded={handleAddAnalysis}
            onAnalysisRemoved={handleRemoveAnalysis}
            onUploadStatusChange={setIsUploadingPhoto}
          />
          
          {!analyzeResult && photoAnalyses.length === 0 && (
            <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-6">
              <div className="flex items-start gap-3 text-blue-400">
                <Info size={20} className="shrink-0 mt-0.5" />
                <p className="text-sm leading-relaxed">
                  <strong>Pro Tip:</strong> Adding clear photos allows our AI to score your visual presentation and provide better archetype compatibility.
                </p>
              </div>
            </div>
          )}

          {analyzeResult && (
            <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-6 shadow-sm animate-in fade-in slide-in-from-right-4">
              <div className="flex items-center gap-2 text-green-400 mb-3">
                <CheckCircle2 size={22} />
                <h3 className="font-bold text-lg">Analysis Complete</h3>
              </div>
              <p className="text-sm leading-relaxed text-slate-300">
                {analyzeResult.summary}
              </p>
            </div>
          )}
        </div>
      </div>

      {analyzeResult && (
        <AnalysisDisplay result={analyzeResult} />
      )}
    </div>
  );
};

export default AnalyzePage;