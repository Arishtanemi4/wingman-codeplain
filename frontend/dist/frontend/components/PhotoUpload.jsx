import React, { useState } from 'react';
import { Camera, Loader2, X, AlertCircle } from 'lucide-react';
import { photoStrength } from '../services/photoScore';
import { fileToBase64, downscaleImage } from '../services/imageUtils';
import { slowApi } from '../services/api';

const PhotoUpload = ({ analyses = [], onAnalysisAdded, onAnalysisRemoved, onUploadStatusChange }) => {
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState(null);
  const stats = photoStrength(analyses);

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError("Please upload an image file (JPEG/PNG).");
      return;
    }

    setIsUploading(true);
    if (onUploadStatusChange) onUploadStatusChange(true);
    setError(null);

    try {
      // 1. Get high-res base64 for the vision model
      const base64 = await fileToBase64(file);
      
      // 2. Generate small thumbnail for frontend preview/avatar
      const thumbnail = await downscaleImage(file);
      
      // 3. Request analysis from the vision model endpoint
      const response = await slowApi.post('/image/describe', {
        image_base64: base64
      });

      // Attach the thumbnail to the result object
      const resultWithPreview = {
        ...response.data,
        preview_url: thumbnail
      };

      onAnalysisAdded(resultWithPreview);
    } catch (err) {
      const msg = err.response?.data?.detail || "Failed to analyze photo. Ensure the image is clear.";
      setError(msg);
      console.error("[PhotoUpload:handleFileChange] Error:", err);
    } finally {
      setIsUploading(false);
      if (onUploadStatusChange) onUploadStatusChange(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 shadow-lg">
        <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
          <Camera size={20} className="text-purple-400" />
          Profile Photos
        </h3>

        <label className={`
          flex flex-col items-center justify-center w-full h-32 
          border-2 border-dashed rounded-lg cursor-pointer 
          transition-all duration-200
          ${isUploading ? 'bg-slate-900 border-slate-700' : 'bg-slate-900/50 border-slate-700 hover:border-purple-500/50 hover:bg-slate-900'}
        `}>
          <div className="flex flex-col items-center justify-center pt-5 pb-6">
            {isUploading ? (
              <>
                <Loader2 className="animate-spin text-purple-500 mb-2" size={24} />
                <p className="text-sm text-slate-400 font-medium">Vision AI is scoring...</p>
              </>
            ) : (
              <>
                <Camera className="text-slate-500 mb-2" size={24} />
                <p className="text-sm text-slate-400"><span className="font-bold">Click to upload</span></p>
                <p className="text-xs text-slate-500 mt-1">JPG, PNG up to 5MB</p>
              </>
            )}
          </div>
          <input 
            type="file" 
            className="hidden" 
            accept="image/*" 
            onChange={handleFileChange} 
            disabled={isUploading}
          />
        </label>

        {error && (
          <div className="mt-3 flex items-center gap-2 text-xs text-red-400 bg-red-400/10 p-2 rounded border border-red-400/20">
            <AlertCircle size={14} />
            <span>{error}</span>
          </div>
        )}

        <div className="mt-6 space-y-3">
          {analyses.map((analysis, idx) => (
            <div key={analysis.image_hash || idx} className="flex items-center justify-between bg-slate-900/80 p-3 rounded-lg border border-slate-700">
              <div className="flex items-center gap-3">
                {analysis.preview_url ? (
                  <img src={analysis.preview_url} alt="Thumbnail" className="w-8 h-8 rounded object-cover border border-slate-700" />
                ) : (
                  <div className="w-8 h-8 rounded bg-purple-900/30 flex items-center justify-center text-xs font-bold text-purple-400">
                    #{idx + 1}
                  </div>
                )}
                <div>
                  <p className="text-sm font-medium text-white">Score: {analysis.overall}/10</p>
                  <p className="text-[10px] text-slate-500 uppercase tracking-wider">{analysis.cached ? 'From Cache' : 'New Analysis'}</p>
                </div>
              </div>
              <button 
                onClick={() => onAnalysisRemoved(idx)}
                className="p-1 hover:bg-red-500/20 text-slate-500 hover:text-red-400 rounded transition-colors"
              >
                <X size={16} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {stats && stats.count > 1 && (
        <div className="bg-slate-800 border border-purple-500/30 rounded-xl p-6 shadow-lg animate-in fade-in zoom-in-95 duration-300">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-xl font-bold text-white">Profile Strength</h3>
            <span className="text-3xl font-black text-purple-400">{stats.strength}/10</span>
          </div>
          
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="bg-slate-900/50 p-3 rounded-lg">
              <p className="text-slate-400">Best Photo</p>
              <p className="text-green-400 font-semibold">{stats.best.toFixed(1)}</p>
            </div>
            <div className="bg-slate-900/50 p-3 rounded-lg">
              <p className="text-slate-400">Weakest Link</p>
              <p className="text-red-400 font-semibold">#{stats.weakestIndex + 1} ({stats.weakestScore.toFixed(1)})</p>
            </div>
          </div>

          <div className="mt-4 w-full bg-slate-700 rounded-full h-2">
            <div 
              className="bg-purple-500 h-2 rounded-full transition-all duration-500" 
              style={{ width: `${stats.strength * 10}%` }}
            ></div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PhotoUpload;