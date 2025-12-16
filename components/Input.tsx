import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  icon?: React.ReactNode;
  containerClassName?: string;
}

export const Input: React.FC<InputProps> = ({ label, error, icon, className = '', containerClassName = 'mb-5', ...props }) => {
  return (
    <div className={containerClassName}>
      <label className="block text-sm font-semibold text-gray-700 mb-1.5 ml-1">
        {label}
      </label>
      <div className="relative">
        <input
          className={`w-full px-4 py-2.5 bg-gray-50 border rounded-xl transition-all duration-200
            focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 text-gray-900 placeholder-gray-400
            ${error ? 'border-red-300 bg-red-50' : 'border-gray-200 hover:border-gray-300'} 
            ${icon ? 'pl-10' : ''} ${className}`}
          {...props}
        />
        {icon && (
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
            {icon}
          </div>
        )}
      </div>
      {error && <p className="mt-1.5 ml-1 text-xs font-medium text-red-500 flex items-center gap-1">
        <span className="inline-block w-1 h-1 rounded-full bg-red-500"></span>
        {error}
      </p>}
    </div>
  );
};