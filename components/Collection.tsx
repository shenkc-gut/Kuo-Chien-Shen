
import React, { useState, useMemo } from 'react';
import { type CollectionRecord } from '../types';
import { type Language, type getTranslations } from '../utils/translations';
import { TotalValue } from './TotalValue';
import { LanguageSwitcher } from './LanguageSwitcher';
import { calculateAverageValue } from '../utils/sorting';
import { BlueNoteCover } from './RecordCard';

const CollectionItem: React.FC<{ 
    record: CollectionRecord, 
    onViewDetails: (record: CollectionRecord) => void,
    onRemove: (id: number) => void,
    isEditing: boolean
}> = ({ record, onViewDetails, onRemove, isEditing }) => (
    <div 
        className={`flex items-center gap-4 p-2 ${!isEditing ? 'cursor-pointer hover:bg-gray-800/50 rounded-lg' : ''}`}
        onClick={isEditing ? undefined : () => onViewDetails(record)}
        role="button"
        tabIndex={0}
        onKeyPress={(e) => !isEditing && e.key === 'Enter' && onViewDetails(record)}
    >
        {record.coverImageUrl ? (
            <img src={record.coverImageUrl} alt={record.title} className="w-20 h-20 rounded-md object-cover flex-shrink-0" />
        ) : (
            <div className="w-20 h-20 flex-shrink-0" style={{ containerType: 'inline-size' }}>
                <BlueNoteCover 
                    artist={record.artist} 
                    title={record.title} 
                    className="w-full h-full rounded-md text-[0.5rem]" 
                />
            </div>
        )}
        <div className="flex-1 min-w-0 border-b border-gray-700 pb-3">
            <p className="text-xs text-gray-400 truncate">{record.format}</p>
            <p className="font-bold text-white truncate text-lg">{record.title}</p>
            <p className="text-sm text-gray-300 truncate">{record.artist}</p>
            <p className="text-sm text-gray-400 mt-1 font-semibold">{record.year}</p>
            <p className="text-xs text-gray-500 mt-1">{record.label} - {record.catalogNumber}</p>
            <p className="text-md font-bold text-green-400 mt-1 truncate">{record.value}</p>
        </div>
        {isEditing ? (
            <button 
                onClick={(e) => {
                    e.stopPropagation(); // Prevent any parent onClick handlers from firing
                    onRemove(record.id);
                }}
                className="p-2 text-red-500 hover:text-red-400 flex-shrink-0 mr-2 rounded-full hover:bg-red-500/10 transition-colors"
                aria-label={`Delete ${record.title}`}
            >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
            </button>
        ) : (
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-red-500 flex-shrink-0 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
        )}
    </div>
);


interface CollectionProps {
  records: CollectionRecord[];
  onRemove: (id: number) => void;
  onBack: () => void;
  onViewDetails: (record: CollectionRecord) => void;
  t: ReturnType<typeof getTranslations>;
  language: Language;
  setLanguage: (lang: Language) => void;
}

type SortKey = 'artist' | 'title' | 'year' | 'value';

export const Collection: React.FC<CollectionProps> = ({ records, onRemove, onBack, onViewDetails, t, language, setLanguage }) => {
  const [sortKey, setSortKey] = useState<SortKey>('artist');
  const [sortDirection, setSortDirection] =useState<'asc' | 'desc'>('asc');
  const [isEditing, setIsEditing] = useState(false);
  
 const { groupedRecords, sortedGroupKeys } = useMemo(() => {
    const groups: { [key: string]: CollectionRecord[] } = {};

    records.forEach(record => {
      // Ensure values are strings to prevent crashes on legacy numeric data
      let key: string;
      switch (sortKey) {
        case 'artist':
          key = (String(record.artist)?.[0] || '#').toUpperCase();
          break;
        case 'title':
          key = (String(record.title)?.[0] || '#').toUpperCase();
          break;
        case 'year':
          key = String(record.year || 'Unknown');
          break;
        case 'value':
            const avgValue = calculateAverageValue(record.value);
            if (avgValue <= 50) key = '$0 - $50';
            else if (avgValue <= 100) key = '$51 - $100';
            else if (avgValue <= 250) key = '$101 - $250';
            else if (avgValue <= 500) key = '$251 - $500';
            else if (avgValue <= 1000) key = '$501 - $1000';
            else key = '$1000+';
            break;
        default:
          key = (String(record.artist)?.[0] || '#').toUpperCase();
          break;
      }
      if (!groups[key]) {
        groups[key] = [];
      }
      groups[key].push(record);
    });

    // Sort items within each group
    for (const key in groups) {
      groups[key].sort((a, b) => {
        let comparison = 0;
        const artistA = String(a.artist || '');
        const artistB = String(b.artist || '');
        const titleA = String(a.title || '');
        const titleB = String(b.title || '');
        const yearA = String(a.year || '0');
        const yearB = String(b.year || '0');

        switch (sortKey) {
          case 'artist':
            comparison = yearA.localeCompare(yearB);
            if (comparison === 0) {
              comparison = titleA.localeCompare(titleB);
            }
            break;
          case 'title':
            comparison = artistA.localeCompare(artistB);
            if (comparison === 0) {
              comparison = yearA.localeCompare(yearB);
            }
            break;
          case 'value':
            comparison = calculateAverageValue(a.value) - calculateAverageValue(b.value);
            if (comparison === 0) {
                comparison = artistA.localeCompare(artistB);
            }
            break;
          case 'year':
          default:
            comparison = artistA.localeCompare(artistB);
            if (comparison === 0) {
              comparison = titleA.localeCompare(titleB);
            }
            break;
        }
        return sortDirection === 'asc' ? comparison : -comparison;
      });
    }

    const sortedKeys = Object.keys(groups).sort((a, b) => {
      if (sortKey === 'year') {
        const yearA = a === 'Unknown' ? (sortDirection === 'asc' ? Infinity : -Infinity) : parseInt(a, 10);
        const yearB = b === 'Unknown' ? (sortDirection === 'asc' ? Infinity : -Infinity) : parseInt(b, 10);
        return sortDirection === 'asc' ? yearA - yearB : yearB - yearA;
      }
      if (sortKey === 'value') {
        const valueOrder = [
            '$0 - $50',
            '$51 - $100',
            '$101 - $250',
            '$251 - $500',
            '$501 - $1000',
            '$1000+'
        ];
        const indexA = valueOrder.indexOf(a);
        const indexB = valueOrder.indexOf(b);
        return sortDirection === 'asc' ? indexA - indexB : indexB - indexA;
      }
      return sortDirection === 'asc' ? a.localeCompare(b) : b.localeCompare(a);
    });

    return { groupedRecords: groups, sortedGroupKeys: sortedKeys };
  }, [records, sortKey, sortDirection]);

  const SortPill: React.FC<{ sortValue: SortKey, children: React.ReactNode }> = ({ sortValue, children }) => (
      <button 
        onClick={() => setSortKey(sortValue)}
        className={`px-4 py-2 text-sm font-semibold rounded-full transition-colors whitespace-nowrap ${sortKey === sortValue ? 'bg-white text-red-600' : 'bg-red-900/50 hover:bg-red-800/80 text-white'}`}
    >
        {children}
    </button>
  );

  return (
    <div className="w-full h-full bg-black text-white flex flex-col absolute inset-0">
        {/* Style tag for custom utilities */}
        <style>{`
            .text-xxs {
                font-size: 0.625rem; /* 10px */
                line-height: 0.875rem; /* 14px */
            }
            .line-clamp-1 {
                overflow: hidden;
                display: -webkit-box;
                -webkit-box-orient: vertical;
                -webkit-line-clamp: 1;
            }
            .line-clamp-2 {
                overflow: hidden;
                display: -webkit-box;
                -webkit-box-orient: vertical;
                -webkit-line-clamp: 2;
            }
        `}</style>
        {/* Header - Static, flex-shrink-0 ensures it doesn't shrink */}
        <header className="bg-red-600 p-2 flex items-center justify-between flex-shrink-0 z-20 shadow-md">
            <button onClick={onBack} className="p-2">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
            </button>
            <div className="text-center">
                 <h2 className="text-lg font-bold flex items-center gap-2">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" /></svg>
                    {t.collectionTitle}
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" /></svg>
                </h2>
                <p className="text-xs text-red-200">{records.length} {t.titles}</p>
            </div>
            <div className="flex items-center gap-2">
                <button onClick={() => setIsEditing(prev => !prev)} className="font-semibold text-sm p-2">
                    {isEditing ? t.done : t.edit}
                </button>
                 <LanguageSwitcher language={language} setLanguage={setLanguage} />
            </div>
        </header>

        {/* Filter Pills - Static, flex-shrink-0 */}
        <div className="p-2 bg-black overflow-x-auto no-scrollbar flex-shrink-0 border-b border-gray-800 z-10">
            <div className="flex items-center gap-2">
                <SortPill sortValue="artist">{t.artist}</SortPill>
                <SortPill sortValue="title">{t.title}</SortPill>
                <SortPill sortValue="year">{t.year}</SortPill>
                <SortPill sortValue="value">{t.value}</SortPill>
                <div className="flex-grow"></div>
                <button 
                    onClick={() => setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc')}
                    className="p-2 rounded-full bg-red-900/50 hover:bg-red-800/80"
                >
                     <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 transition-transform duration-300 ${sortDirection === 'desc' ? 'transform rotate-180' : ''}`} viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M14.707 10.293a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 111.414-1.414L9 12.586V5a1 1 0 012 0v7.586l2.293-2.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                </button>
            </div>
        </div>

        {/* Record List - Flex grow to fill remaining space, internal scrolling */}
        <div className="flex-grow overflow-y-auto px-2 pb-4">
            {records.length > 0 ? (
                <>
                    <TotalValue records={records} t={t} />
                    {sortedGroupKeys.map(groupKey => (
                        <div key={groupKey} className="my-2">
                            <div className="flex justify-between items-center bg-gray-900 p-2 rounded-t-lg sticky top-0 z-5 shadow-sm">
                                 <h3 className="font-bold text-lg text-gray-200">{groupKey}</h3>
                                 <span className="text-sm font-semibold text-gray-500 bg-gray-800 px-2 py-0.5 rounded-full">{groupedRecords[groupKey].length}</span>
                            </div>
                            <div className="bg-gray-900/50 rounded-b-lg">
                               {groupedRecords[groupKey].map(record => (
                                    <CollectionItem 
                                        key={record.id} 
                                        record={record} 
                                        onViewDetails={onViewDetails}
                                        isEditing={isEditing}
                                        onRemove={onRemove} 
                                    />
                               ))}
                            </div>
                        </div>
                    ))}
                </>
            ) : (
                <div className="text-center py-16">
                    <p className="text-gray-400">{t.collectionEmpty}</p>
                    <p className="text-sm text-gray-500">{t.addRecordPrompt}</p>
                </div>
            )}
        </div>
    </div>
  );
};
