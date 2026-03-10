import React, { useState } from 'react';
import { AlbumIcon } from './AlbumIcon';
import { type getTranslations } from '../utils/translations';

interface SearchFormProps {
    onSearch: (query: string) => void;
    onBack: () => void;
    t: ReturnType<typeof getTranslations>;
}

export const SearchForm: React.FC<SearchFormProps> = ({ onSearch, onBack, t }) => {
    const [query, setQuery] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (query.trim()) {
            onSearch(query.trim());
        }
    };

    return (
        <div className="w-full max-w-3xl mx-auto bg-gray-800/50 p-8 rounded-2xl border-2 border-gray-700 animate-fade-in grid md:grid-cols-2 gap-8 items-center">
            {/* Visual Element */}
            <div className="hidden md:flex flex-col items-center justify-center p-8 bg-gray-900/50 rounded-lg aspect-square">
                <AlbumIcon large />
                <p className="mt-4 text-gray-400 text-sm text-center">{t.findAnyRecord}</p>
            </div>
            
            {/* Search Form */}
            <div className="w-full">
                 <h2 className="text-3xl font-bold text-white text-center md:text-left">{t.manualSearch}</h2>
                 <p className="mt-2 mb-6 text-gray-400 text-center md:text-left">
                    {t.enterDetails}
                </p>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <input
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder={t.searchPlaceholder}
                        className="w-full px-4 py-3 bg-gray-700 text-white border-2 border-gray-600 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-colors"
                    />
                    <div className="flex flex-col md:flex-row gap-4">
                        <button
                            type="button"
                            onClick={onBack}
                            className="w-full md:w-auto px-8 py-3 bg-gray-700 hover:bg-gray-600 text-white font-bold rounded-lg transition-colors flex-1"
                        >
                            {t.back}
                        </button>
                        <button
                            type="submit"
                            className="w-full md:w-auto px-8 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg transition-transform transform hover:scale-105 flex-1"
                        >
                            {t.search}
                        </button>
                    </div>
                </form>
            </div>
             <style>{`
                @keyframes fade-in {
                    from { opacity: 0; transform: translateY(20px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                .animate-fade-in {
                    animation: fade-in 0.5s ease-out forwards;
                }
            `}</style>
        </div>
    );
};