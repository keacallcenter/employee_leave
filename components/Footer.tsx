import React from 'react';

export const Footer = ({ className = '' }: { className?: string }) => (
  <footer className={`py-8 px-8 border-t border-gray-200/60 bg-white/50 backdrop-blur-sm mt-auto ${className}`}>
    <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4 text-xs font-medium text-gray-400">
      <div className="flex items-center gap-2">
        <span>© 2025 ELM Systems</span>
        <span className="w-1 h-1 rounded-full bg-gray-300"></span>
        <span>Employee Leave Management</span>
      </div>
      <div className="flex gap-6">
        <button className="hover:text-indigo-600 transition-colors">Privacy Policy</button>
        <button className="hover:text-indigo-600 transition-colors">Terms of Service</button>
        <button className="hover:text-indigo-600 transition-colors">Support</button>
      </div>
    </div>
  </footer>
);