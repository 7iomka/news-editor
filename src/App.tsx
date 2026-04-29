/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { Newspaper, Globe, Save, HelpCircle, User } from 'lucide-react';
import RichTextEditor from './components/RichTextEditor';

const LANGUAGES = [
  { name: 'English', code: 'en' },
  { name: 'Russian', code: 'ru' },
  { name: 'Hindi', code: 'hi' },
  { name: 'Vietnamese', code: 'vi' },
  { name: 'French', code: 'fr' },
  { name: 'Arabic', code: 'ar' },
  { name: 'Spanish', code: 'es' },
  { name: 'Korean', code: 'ko' },
  { name: 'Japanese', code: 'ja' },
  { name: 'Bengali', code: 'bn' },
  { name: 'Chinese', code: 'zh' },
  { name: 'Portuguese', code: 'pt' },
  { name: 'Indonesian', code: 'id' },
  { name: 'Romanian', code: 'ro' },
];

export default function App() {
  const [langContents, setLangContents] = useState<Record<string, string>>({
    en: '<h2>International News</h2><p>Start drafting the global edition...</p>',
  });
  const [activeLang, setActiveLang] = useState('en');

  const handleContentChange = (newContent: string) => {
    setLangContents((prev) => ({
      ...prev,
      [activeLang]: newContent,
    }));
  };

  const currentContent = langContents[activeLang] || '';

  return (
    <div className="h-screen flex flex-col bg-[#0A0A0B] text-slate-300 font-sans overflow-hidden">
      {/* Header Section */}
      <header className="h-16 border-b border-white/10 flex items-center justify-between px-8 bg-[#0D0D0F] shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-indigo-600 rounded flex items-center justify-center shadow-lg shadow-indigo-600/20">
            <Newspaper className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-bold text-white tracking-tight leading-tight">
            NewsEditor
          </span>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="hidden md:flex items-center gap-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest mr-4">
            <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
            Global Sync Active
          </div>
          <button className="p-2 hover:bg-white/5 rounded-full transition-colors text-slate-500 hover:text-white">
            <HelpCircle size={20} />
          </button>
          <button className="p-2 hover:bg-white/5 rounded-full transition-colors text-slate-500 hover:text-white">
            <User size={20} />
          </button>
          <button className="ml-2 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md text-sm font-semibold transition-all active:scale-95 shadow-lg shadow-indigo-600/20 flex items-center gap-2">
            <Save size={16} />
            Publish All
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col overflow-hidden bg-[#0A0A0B]">
        
        {/* Language Tabs Selector */}
        <div className="h-12 bg-[#121214] border-b border-white/10 flex items-center px-4 overflow-x-auto scrollbar-none shrink-0">
          <div className="flex gap-1 h-full py-2">
            {LANGUAGES.map((lang) => (
              <button
                key={lang.code}
                onClick={() => setActiveLang(lang.code)}
                className={`flex items-center px-4 rounded-md text-[11px] font-bold transition-all whitespace-nowrap ${
                  activeLang === lang.code
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
                    : 'text-slate-500 hover:text-slate-300 hover:bg-white/5'
                }`}
              >
                {lang.name}
              </button>
            ))}
          </div>
        </div>

        {/* Editor Pane (Full Width) */}
        <div className="flex-1 flex flex-col overflow-hidden relative">
          <div className="absolute top-2 right-6 z-10 text-[9px] font-bold text-slate-600 uppercase tracking-widest pointer-events-none">
            LOCALE: {activeLang}
          </div>
          <RichTextEditor 
            initialValue={currentContent}
            onChange={handleContentChange}
            placeholder={`Drafting for ${activeLang} context...`}
            className="h-full"
          />
        </div>
      </main>

      {/* Footer Status Bar */}
      <footer className="h-10 border-t border-white/10 bg-[#0D0D0F] flex items-center px-6 justify-between text-[10px] font-bold tracking-wider shrink-0 uppercase">
        <div className="flex items-center gap-8 text-slate-500">
          <div className="flex items-center gap-2">
            <span className="text-slate-600">Active Locale:</span>
            <span className="text-indigo-400">{activeLang}</span>
          </div>
          <div className="hidden sm:flex items-center gap-2">
            <span className="text-slate-600">Sanitization:</span>
            <span className="text-indigo-400">Strict-HTML5</span>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-slate-600">
            Char Count: <span className="text-slate-300">{(currentContent.replace(/<[^>]*>/g, '').length / 1000).toFixed(1)}k</span>
          </span>
          <span className="text-slate-200 bg-white/5 px-2 py-0.5 rounded">UTF-8</span>
        </div>
      </footer>
    </div>
  );
}
