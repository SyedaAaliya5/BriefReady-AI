import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { inputClassName } from './FormField';
import { cn } from '../utils/cn';

/**
 * Reusable custom tag/chip adder with duplicate prevention and optional suggestions.
 * Used for custom technical skills and tools & technologies.
 */
export function TagInput({
  id,
  label,
  placeholder = 'Add an item...',
  selectedItems = [],
  onAdd,
  onRemove,
  suggestions = [],
  helperText,
}) {
  const [draft, setDraft] = useState('');
  const [localError, setLocalError] = useState('');

  const handleAdd = () => {
    const cleaned = draft.trim();
    if (!cleaned) {
      setLocalError('Please type a name before adding.');
      return;
    }

    const exists = selectedItems.some(
      (item) => item.toLowerCase() === cleaned.toLowerCase()
    );
    if (exists) {
      setLocalError(`"${cleaned}" is already added.`);
      return;
    }

    onAdd(cleaned);
    setDraft('');
    setLocalError('');
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      handleAdd();
    }
  };

  const availableSuggestions = suggestions.filter(
    (s) => !selectedItems.some((item) => item.toLowerCase() === s.toLowerCase())
  );

  return (
    <div className="space-y-3">
      {label && (
        <label
          htmlFor={id}
          className="block text-sm font-medium text-navy-900"
        >
          {label}
        </label>
      )}

      <div className="flex gap-2">
        <input
          id={id}
          type="text"
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            if (localError) setLocalError('');
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className={cn(inputClassName(Boolean(localError)), 'flex-1')}
        />
        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex h-[42px] shrink-0 items-center gap-1.5 rounded-xl bg-navy-900 px-4 text-sm font-medium text-white transition-colors hover:bg-navy-800 cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add
        </button>
      </div>

      {localError && (
        <p role="alert" className="text-xs font-medium text-rose-600">
          {localError}
        </p>
      )}
      {helperText && !localError && (
        <p className="text-xs text-slate-500">{helperText}</p>
      )}

      {availableSuggestions.length > 0 && (
        <div className="pt-1">
          <p className="mb-2 text-xs font-medium text-slate-500">
            Quick add suggestions:
          </p>
          <div className="flex flex-wrap gap-2">
            {availableSuggestions.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => {
                  onAdd(item);
                  setLocalError('');
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-dashed border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:border-teal-600 hover:bg-teal-50/70 hover:text-teal-700 cursor-pointer"
              >
                <Plus className="h-3 w-3" aria-hidden="true" />
                {item}
              </button>
            ))}
          </div>
        </div>
      )}

      {selectedItems.length > 0 && (
        <div className="flex flex-wrap gap-2 pt-1">
          {selectedItems.map((item) => (
            <span
              key={item}
              className="inline-flex items-center gap-1.5 rounded-full border border-teal-600/20 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800"
            >
              {item}
              <button
                type="button"
                onClick={() => onRemove(item)}
                aria-label={`Remove ${item}`}
                className="flex h-4 w-4 items-center justify-center rounded-full text-teal-700 transition-colors hover:bg-teal-600 hover:text-white cursor-pointer"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
