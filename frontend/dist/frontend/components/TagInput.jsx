import React, { useState } from 'react';
import { X } from 'lucide-react';

/**
 * TagInput Component
 * 
 * A reusable input component for managing a list of string tags.
 * Supports adding via Enter/Comma and removing via click.
 * 
 * @param {Object} props
 * @param {string[]} props.tags - Current list of tags
 * @param {function} props.onChange - Callback fired when tags list changes
 * @param {string} props.placeholder - Input placeholder text
 */
const TagInput = ({ tags = [], onChange, placeholder = "Add a hobby..." }) => {
  const [inputValue, setInputValue] = useState('');

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag();
    }
  };

  const addTag = () => {
    const trimmedValue = inputValue.trim().replace(/,$/, '');
    
    if (trimmedValue && !tags.includes(trimmedValue)) {
      const updatedTags = [...tags, trimmedValue];
      onChange(updatedTags);
      setInputValue('');
    } else if (trimmedValue === '') {
      // Clear input if user just typed a comma or spaces
      setInputValue('');
    }
  };

  const removeTag = (indexToRemove) => {
    const updatedTags = tags.filter((_, index) => index !== indexToRemove);
    onChange(updatedTags);
  };

  return (
    <div className="w-full">
      <div className="flex flex-wrap gap-2 p-2 bg-slate-900 border border-slate-700 rounded-lg focus-within:border-purple-500 transition-colors">
        {tags.map((tag, index) => (
          <span 
            key={`${tag}-${index}`}
            className="flex items-center gap-1 bg-purple-600/20 text-purple-300 border border-purple-500/30 px-2 py-1 rounded-md text-sm"
          >
            {tag}
            <button
              type="button"
              onClick={() => removeTag(index)}
              className="hover:text-purple-100 transition-colors"
              aria-label={`Remove ${tag}`}
            >
              <X size={14} />
            </button>
          </span>
        ))}
        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={addTag}
          className="flex-1 min-w-[120px] bg-transparent outline-none text-white text-sm py-1"
          placeholder={tags.length === 0 ? placeholder : ""}
        />
      </div>
      <p className="text-[10px] text-slate-500 mt-1 ml-1">
        Press Enter or comma to add
      </p>
    </div>
  );
};

export default TagInput;