
import React, { useEffect } from 'react';
import { type RecordInfo } from '../types';
import { type TranslationKey, type getTranslations } from '../utils/translations';


interface RecordCardProps {
  info: RecordInfo;
  onReset: () => void;
  onAddToCollection: () => void;
  isInCollection: boolean;
  isViewingFromCollection?: boolean;
  t: ReturnType<typeof getTranslations>;
  onAddCoverPhoto?: () => void;
  onAddLabelPhoto?: () => void;
  onAddSurfacePhoto?: () => void;
  onAddCoverUrl?: (url: string) => void;
  isSearchingWebAssets?: boolean;
}

// Blue Note inspired colors
const bnColors = [
    'bg-blue-700',
    'bg-orange-600',
    'bg-green-700',
    'bg-yellow-600',
    'bg-red-700',
    'bg-teal-700',
    'bg-indigo-700',
    'bg-pink-700',
];

interface BlueNoteCoverProps {
    title: string;
    artist: string;
    catalogNumber?: string;
    className?: string;
}

export const BlueNoteCover: React.FC<BlueNoteCoverProps> = ({ title, artist, catalogNumber, className }) => {
    // Deterministic color choice based on title characters
    const charCodeSum = title.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const colorClass = bnColors[charCodeSum % bnColors.length];

    return (
        <div className={`${colorClass} ${className} flex flex-col p-4 relative overflow-hidden transition-colors duration-300 shadow-inner`}>
            {/* Texture Overlay */}
            <div className="absolute inset-0 opacity-10 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] mix-blend-overlay"></div>
            
            {/* Top Bar Decoration */}
            <div className="absolute top-0 left-0 w-full h-1 bg-white/20"></div>

            <div className="flex-1 flex flex-col justify-center z-10 relative">
                {/* Artist */}
                <p className="text-white font-bold tracking-widest uppercase text-sm md:text-base mb-2 opacity-90 drop-shadow-md leading-tight">
                    {artist}
                </p>
                
                {/* Title - Adjusted clamp and leading to prevent overlap */}
                <h3 className="font-bold text-white leading-[0.9] tracking-tight uppercase break-words drop-shadow-lg" style={{ fontSize: 'clamp(0.8rem, 10cqw, 3rem)' }}>
                    {title}
                </h3>
            </div>

            {/* Catalog Number Badge */}
            {catalogNumber && (
                 <div className="absolute bottom-3 right-3 z-10">
                     <span className="text-white/90 text-xs font-mono font-bold border-2 border-white/50 px-2 py-1 tracking-widest">
                        {catalogNumber.replace('BLP', '').trim()}
                     </span>
                 </div>
            )}
            
            {/* Brand Mark */}
            <div className="absolute bottom-3 left-3 z-10">
                <span className="text-white/60 text-[0.6rem] font-bold tracking-widest uppercase">
                    BLUE NOTE
                </span>
            </div>

             {/* Abstract Geometric Decoration */}
            <div className="absolute -bottom-12 -left-12 w-40 h-40 bg-white/10 rounded-full blur-2xl mix-blend-soft-light pointer-events-none"></div>
            <div className="absolute -top-12 -right-12 w-32 h-32 bg-black/10 rounded-full blur-xl mix-blend-multiply pointer-events-none"></div>
        </div>
    );
};


export const RecordCard: React.FC<RecordCardProps> = ({ info, onReset, onAddToCollection, isInCollection, isViewingFromCollection, t, onAddCoverPhoto, onAddLabelPhoto, onAddSurfacePhoto, onAddCoverUrl, isSearchingWebAssets = false }) => {
  // Helper to handle image error and fallback
  const [imageError, setImageError] = React.useState(false);
  const [isSpinning, setIsSpinning] = React.useState(true);

  // Reset error state when the cover URL changes (e.g. user takes a photo)
  useEffect(() => {
      setImageError(false);
  }, [info.coverImageUrl]);

  const isUsingPlaceholder = !info.coverImageUrl || imageError;

  return (
    <div className="bg-gray-800 text-white rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden animate-fade-in flex flex-col md:flex-row">
      <div 
        className={`w-full md:w-1/3 flex-shrink-0 aspect-square relative group`} 
        style={{ containerType: 'inline-size' }}
      >
         {!isUsingPlaceholder ? (
            <img 
                src={info.coverImageUrl} 
                alt={`${info.title} album cover`} 
                className="w-full h-full object-cover" 
                onError={() => setImageError(true)}
            />
         ) : (
            <>
                <BlueNoteCover 
                    artist={info.artist} 
                    title={info.title} 
                    catalogNumber={info.catalogNumber}
                    className="w-full h-full" 
                />
                {/* Persistent prompt overlay for placeholder mode */}
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/10">
                    {isSearchingWebAssets ? (
                        <div className="bg-black/60 backdrop-blur-md px-6 py-4 rounded-2xl border border-white/20 flex flex-col items-center gap-3">
                            <div className="w-8 h-8 border-4 border-red-600 border-t-transparent rounded-full animate-spin"></div>
                            <span className="text-sm font-bold text-white tracking-wide animate-pulse">{t.searchingWebAssets || 'Searching for web assets...'}</span>
                        </div>
                    ) : (
                        <>
                            {onAddCoverPhoto && (
                                <button 
                                    onClick={() => onAddCoverPhoto()}
                                    className="bg-black/40 hover:bg-black/60 text-white/90 px-4 py-2 rounded-full backdrop-blur-md flex items-center gap-2 border border-white/20 shadow-lg transition-all transform hover:scale-105"
                                >
                                     <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                        <path fillRule="evenodd" d="M4 5a2 2 0 00-2 2v8a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-1.586a1 1 0 01-.707-.293l-1.121-1.121A2 2 0 0011.172 3H8.828a2 2 0 00-1.414.586L6.293 4.707A1 1 0 015.586 5H4zm6 9a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" />
                                     </svg>
                                     <span className="text-sm font-bold tracking-wide">{t.scanCover}</span>
                                </button>
                            )}
                            {onAddCoverUrl && (
                                <button 
                                    onClick={() => {
                                        const url = prompt(t.enterCoverUrl);
                                        if (url) onAddCoverUrl(url);
                                    }}
                                    className="bg-black/40 hover:bg-black/60 text-white/90 px-4 py-2 rounded-full backdrop-blur-md flex items-center gap-2 border border-white/20 shadow-lg transition-all transform hover:scale-105"
                                >
                                     <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                        <path fillRule="evenodd" d="M12.586 4.586a2 2 0 112.828 2.828l-3 3a2 2 0 01-2.828 0 1 1 0 00-1.414 1.414 4 4 0 005.656 0l3-3a4 4 0 00-5.656-5.656l-1.5 1.5a1 1 0 101.414 1.414l1.5-1.5zm-5 5a2 2 0 012.828 0 1 1 0 101.414-1.414 4 4 0 00-5.656 0l-3 3a4 4 0 105.656 5.656l1.5-1.5a1 1 0 10-1.414-1.414l-1.5 1.5a2 2 0 11-2.828-2.828l3-3z" clipRule="evenodd" />
                                     </svg>
                                     <span className="text-sm font-bold tracking-wide">{t.addCoverUrl}</span>
                                </button>
                            )}
                        </>
                    )}
                </div>
            </>
         )}
         
         {/* Hover Overlay Button (Only shows on hover if we already have a valid image) */}
         {!isUsingPlaceholder && (onAddCoverPhoto || onAddCoverUrl) && (
             <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-3 z-20">
                 {onAddCoverPhoto && (
                    <button 
                        className="bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded-full flex items-center gap-2 transform hover:scale-105 transition-transform w-48 justify-center"
                        onClick={(e) => {
                            e.stopPropagation();
                            onAddCoverPhoto();
                        }}
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M4 5a2 2 0 00-2 2v8a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-1.586a1 1 0 01-.707-.293l-1.121-1.121A2 2 0 0011.172 3H8.828a2 2 0 00-1.414.586L6.293 4.707A1 1 0 015.586 5H4zm6 9a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" />
                        </svg>
                        {t.scanCover}
                    </button>
                 )}
                 {onAddCoverUrl && (
                    <button 
                        className="bg-gray-800 hover:bg-gray-700 text-white font-bold py-2 px-4 rounded-full flex items-center gap-2 transform hover:scale-105 transition-transform w-48 justify-center border border-white/20"
                        onClick={(e) => {
                            e.stopPropagation();
                            const url = prompt(t.enterCoverUrl);
                            if (url) onAddCoverUrl(url);
                        }}
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M12.586 4.586a2 2 0 112.828 2.828l-3 3a2 2 0 01-2.828 0 1 1 0 00-1.414 1.414 4 4 0 005.656 0l3-3a4 4 0 00-5.656-5.656l-1.5 1.5a1 1 0 101.414 1.414l1.5-1.5zm-5 5a2 2 0 012.828 0 1 1 0 101.414-1.414 4 4 0 00-5.656 0l-3 3a4 4 0 105.656 5.656l1.5-1.5a1 1 0 10-1.414-1.414l-1.5 1.5a2 2 0 11-2.828-2.828l3-3z" clipRule="evenodd" />
                        </svg>
                        {t.addCoverUrl}
                    </button>
                 )}
             </div>
         )}
      </div>
      <div className="p-8 flex flex-col justify-between flex-grow">
        <div>
            <div className="flex flex-col md:flex-row md:justify-between md:items-start mb-6">
                <div className="mb-4 md:mb-0">
                    <p className="text-lg font-medium text-gray-400">{info.artist} • {info.year}</p>
                    <h2 className="text-3xl lg:text-4xl font-bold tracking-tight leading-snug">{info.title}</h2>
                    <p className="mt-1 text-lg font-bold text-red-400 font-mono">{info.catalogNumber}</p>
                </div>
                <div className="text-left md:text-right flex-shrink-0 md:ml-4">
                     <p className="text-3xl font-bold text-green-400 leading-tight">{info.value}</p>
                     <p className="text-xs text-gray-500 mt-1">{t.valueSource}</p>
                </div>
            </div>
            
            <div className="space-y-4 max-h-[40vh] md:max-h-full overflow-y-auto pr-2">
                <div className="bg-gray-700/50 p-4 rounded-lg">
                    <h3 className="font-semibold text-lg mb-2 text-gray-200">{t.historyAndStory}</h3>
                    <p className="text-gray-300 text-sm leading-relaxed">{info.history}</p>
                </div>

                <div className="bg-gray-700/50 p-4 rounded-lg">
                    <h3 className="font-semibold text-lg mb-2 text-gray-200">{t.appraiserNotes}</h3>
                    <p className="text-gray-300 text-sm leading-relaxed flex-1">{info.notes}</p>
                </div>
                
                {/* User's scanned label section */}
                <div className="bg-gray-700/50 p-4 rounded-lg relative">
                    <h3 className="font-semibold text-lg mb-2 text-gray-200 flex justify-between items-center">
                        {info.userLabelImage && info.userLabelImage.startsWith('data:') ? t.yourLabelScan : t.labelReference}
                        {onAddLabelPhoto && (
                            <button onClick={onAddLabelPhoto} className="text-xs text-red-400 hover:text-red-300 underline">
                                {info.userLabelImage ? t.edit : t.scanLabel}
                            </button>
                        )}
                    </h3>
                    <div className="flex justify-center items-center min-h-[8rem]">
                        {info.userLabelImage ? (
                            <img 
                                src={info.userLabelImage} 
                                alt="Record label" 
                                onClick={() => setIsSpinning(!isSpinning)}
                                title={isSpinning ? "Click to pause" : "Click to resume"}
                                className={`w-32 h-32 rounded-full object-cover border-4 border-gray-600 shadow-lg hover:border-red-500 transition-colors cursor-pointer animate-spin-record ${!isSpinning ? 'pause-spin' : ''}`} 
                            />
                        ) : isSearchingWebAssets ? (
                            <div className="w-32 h-32 rounded-full border-4 border-gray-600 flex flex-col items-center justify-center text-gray-400 bg-gray-800/50">
                                <div className="w-6 h-6 border-2 border-red-600 border-t-transparent rounded-full animate-spin mb-2"></div>
                                <span className="text-[10px] font-bold uppercase animate-pulse">{t.searching || 'Searching...'}</span>
                            </div>
                        ) : (
                            <div className="w-32 h-32 rounded-full border-4 border-dashed border-gray-600 flex flex-col items-center justify-center text-gray-400">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                                </svg>
                                <span className="text-xs font-bold uppercase">{t.noLabel}</span>
                            </div>
                        )}
                    </div>
                </div>

                {/* Surface Grading Section */}
                <div className="bg-gray-700/50 p-4 rounded-lg relative">
                    <h3 className="font-semibold text-lg mb-2 text-gray-200 flex justify-between items-center">
                        {info.surfaceImageUrl ? t.yourSurfaceScan : t.surfaceReference}
                        {onAddSurfacePhoto && (
                            <button onClick={onAddSurfacePhoto} className="text-xs text-red-400 hover:text-red-300 underline">
                                {info.surfaceImageUrl ? t.edit : t.scanSurface}
                            </button>
                        )}
                    </h3>
                    <div className="flex flex-col gap-4">
                        {info.surfaceImageUrl ? (
                            <div className="flex flex-col sm:flex-row gap-4 items-start">
                                <img 
                                    src={info.surfaceImageUrl} 
                                    alt="Vinyl surface" 
                                    className="w-32 h-32 rounded-lg object-cover border-2 border-gray-600 shadow-md flex-shrink-0" 
                                />
                                <div className="flex-1">
                                    <p className="text-lg font-bold text-white mb-1">
                                        {t.condition}: <span className="text-red-400">{info.condition}</span>
                                    </p>
                                    <p className="text-sm text-gray-300 leading-relaxed">
                                        <span className="font-semibold text-gray-400">{t.gradingNotes}:</span> {info.gradingNotes}
                                    </p>
                                </div>
                            </div>
                        ) : (
                            <div className="flex flex-col items-center justify-center py-6 text-gray-400 border-2 border-dashed border-gray-600 rounded-lg">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                </svg>
                                <span className="text-sm text-center px-4">{t.scanSurfacePrompt}</span>
                            </div>
                        )}
                    </div>
                </div>

            </div>
        </div>
        
        <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center">
            <button
              onClick={onReset}
              className="w-full sm:w-auto px-8 py-3 bg-gray-700 hover:bg-gray-600 text-white font-bold rounded-lg transition-colors"
            >
              {isViewingFromCollection ? t.backToCollection : t.appraiseAnother}
            </button>
            {!isInCollection && (
               <button
                onClick={onAddToCollection}
                className="w-full sm:w-auto px-8 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg transition-transform transform hover:scale-105"
              >
                {t.addToCollection}
              </button>
            )}
        </div>
      </div>
       <style>{`
        @keyframes fade-in {
            from { opacity: 0; transform: scale(0.95) translateY(10px); }
            to { opacity: 1; transform: scale(1) translateY(0); }
        }
        @keyframes spin-record {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
        }
        .animate-spin-record {
            animation: spin-record 4s linear infinite;
        }
        .pause-spin {
            animation-play-state: paused;
        }
        .animate-fade-in {
            animation: fade-in 0.5s ease-out forwards;
        }
        .line-clamp-2 {
            overflow: hidden;
            display: -webkit-box;
            -webkit-box-orient: vertical;
            -webkit-line-clamp: 2;
        }
        .line-clamp-3 {
            overflow: hidden;
            display: -webkit-box;
            -webkit-box-orient: vertical;
            -webkit-line-clamp: 3;
        }
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
    `}</style>
    </div>
  );
};
