import React from 'react';

interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: React.ReactNode;
  disabled?: boolean;
  className?: string;
  ariaLabel?: string;
  size?: 'sm' | 'md';
}

const sizeClassMap = {
  sm: {
    track: 'h-4 w-8',
    knob: 'h-3 w-3',
    translate: { on: 'translate-x-5', off: 'translate-x-1' },
  },
  md: {
    track: 'h-5 w-9',
    knob: 'h-4 w-4',
    translate: { on: 'translate-x-5', off: 'translate-x-1' },
  },
};

export default function Switch({
  checked,
  onChange,
  label,
  disabled = false,
  className = '',
  ariaLabel,
  size = 'md',
}: SwitchProps) {
  const sizeClasses = sizeClassMap[size];

  return (
    <label className={`inline-flex items-center gap-2 cursor-pointer select-none group ${className}`}>
      {label && (
        <span className={`text-xs ${disabled ? 'text-gray-400 dark:text-gray-600' : 'text-gray-700 dark:text-gray-300'}`}>
          {label}
        </span>
      )}
      <input
        type="checkbox"
        className="sr-only peer focus-visible:outline-none"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        disabled={disabled}
        aria-label={typeof label === 'string' ? label : ariaLabel || 'Toggle setting'}
      />
      <span
        className={`relative inline-flex items-center rounded-full transition-colors duration-200 motion-safe:transition-colors ${
          checked
            ? `${sizeClasses.track} ${disabled ? 'bg-blue-300' : 'bg-blue-600 hover:bg-blue-500'}`
            : `${sizeClasses.track} ${disabled ? 'bg-gray-300 dark:bg-gray-700' : 'bg-gray-300 hover:bg-gray-400 dark:bg-gray-700 dark:hover:bg-gray-600'}`
        } ${disabled ? 'cursor-not-allowed opacity-70' : ''} peer-focus-visible:ring-2 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-blue-500 ring-offset-white dark:ring-offset-gray-900`}
        title={typeof label === 'string' ? label : undefined}
      >
        <span
          className={`inline-block transform rounded-full bg-white shadow transition-transform duration-200 motion-safe:transition-transform ${
            sizeClasses.knob
          } ${checked ? sizeClasses.translate.on : sizeClasses.translate.off} group-active:scale-95 ${
            disabled ? '' : 'peer-focus-visible:ring-2 peer-focus-visible:ring-blue-500 peer-focus-visible:ring-offset-1 ring-offset-white dark:ring-offset-gray-900'
          }`}
        />
      </span>
    </label>
  );
}


