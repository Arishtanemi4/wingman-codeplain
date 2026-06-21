import { useState, useEffect } from 'react';
import { userKey } from '../services/auth';

/**
 * useProfileForm Hook
 * 
 * Logic for managing profile form state, validation, and persistence.
 */
export const useProfileForm = (onSubmit) => {
  const STORAGE_KEY = userKey('profile_form_draft');

  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [occupation, setOccupation] = useState('');
  const [bio, setBio] = useState('');
  const [hobbies, setHobbies] = useState([]);
  const [localError, setLocalError] = useState('');

  // Restore state on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        setName(parsed.name || '');
        setAge(parsed.age || '');
        setOccupation(parsed.occupation || '');
        setBio(parsed.bio || '');
        setHobbies(parsed.hobbies || []);
      }
    } catch (err) {
      console.error("[useProfileForm] Failed to restore form state:", err);
    }
  }, [STORAGE_KEY]);

  // Persist state on change
  useEffect(() => {
    const formData = { name, age, occupation, bio, hobbies };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(formData));
  }, [name, age, occupation, bio, hobbies, STORAGE_KEY]);

  const validateAndSubmit = async (e) => {
    if (e) e.preventDefault();
    setLocalError('');

    // Read the live values straight from the form DOM. This is the source of truth:
    // browser autofill / password managers can populate the inputs without firing
    // React's onChange, which would otherwise leave the hook state empty and trigger
    // a false "required fields" error even though the fields are visibly filled.
    let liveName = name, liveAge = age, liveBio = bio, liveOcc = occupation;
    if (e && e.target && typeof e.target.elements !== 'undefined') {
      const fd = new FormData(e.target);
      const pick = (k, fallback) => {
        const v = fd.get(k);
        return (v === null || v === undefined) ? fallback : v.toString();
      };
      liveName = pick('name', name);
      liveAge = pick('age', age);
      liveBio = pick('bio', bio);
      liveOcc = pick('occupation', occupation);
      // Sync back into state so the UI and persisted draft reflect the real values.
      if (liveName !== name) setName(liveName);
      if (liveAge !== age) setAge(liveAge);
      if (liveBio !== bio) setBio(liveBio);
      if (liveOcc !== occupation) setOccupation(liveOcc);
    }

    if (!liveName.trim() || !String(liveAge).trim() || !liveBio.trim()) {
      setLocalError("Name, Age, and Bio are required fields.");
      return;
    }

    if (!hobbies || hobbies.length === 0) {
      setLocalError("Please add at least one hobby to help the AI understand your lifestyle.");
      return;
    }

    const ageNum = parseInt(liveAge, 10);
    if (isNaN(ageNum) || ageNum < 18 || ageNum > 80) {
      setLocalError("Age must be a valid number between 18 and 80.");
      return;
    }

    const profile = {
      name: liveName.trim(),
      age: ageNum,
      occupation: liveOcc.trim(),
      bio: liveBio.trim(),
      hobbies: hobbies,
      image_analyses: []
    };

    try {
      await onSubmit(profile);
    } catch (err) {
      console.error(`[useProfileForm:validateAndSubmit] Submission triggered error flow:`, err);
    }
  };

  return {
    state: { name, age, occupation, bio, hobbies, localError },
    setters: { setName, setAge, setOccupation, setBio, setHobbies, setLocalError },
    validateAndSubmit
  };
};