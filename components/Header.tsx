import React from 'react';
import { Briefcase, Layers } from 'lucide-react';

export const Header = () => (
  <header className="fixed top-0 left-0 right-0 h-16 bg-white/80 backdrop-blur-xl border-b border-gray-100 z-50 flex items-center justify-between px-6 md:px-10 transition-all">
    <div className="flex items-center gap-3">
      <div className="w-9 h-9 bg-gradient-to-br from-indigo-600 via-primary-600 to-violet-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-200 transform transition-transform hover:scale-105">
         <Layers size={18} strokeWidth={2.5} />
      </div>
      <div className="flex flex-col">
        <span className="font-bold text-gray-900 tracking-tight text-lg leading-none">ELM <span className="text-indigo-600">Portal</span></span>
        <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest leading-tight">System v2.0</span>
      </div>
    </div>
    <div className="text-xs font-medium text-gray-400 hidden md:flex items-center gap-2 bg-gray-50 px-3 py-1.5 rounded-full border border-gray-100">
       <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
       Systems Operational
    </div>
  </header>
);