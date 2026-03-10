import React from 'react';
import { type CollectionRecord } from '../types';
import { parseValueRange } from '../utils/sorting';
import { type getTranslations } from '../utils/translations';

interface TotalValueProps {
    records: CollectionRecord[];
    t: ReturnType<typeof getTranslations>;
}

export const TotalValue: React.FC<TotalValueProps> = ({ records, t }) => {
    const { totalLow, totalHigh } = React.useMemo(() => {
        return records.reduce((acc, record) => {
            const [low, high] = parseValueRange(record.value);
            acc.totalLow += low;
            acc.totalHigh += high;
            return acc;
        }, { totalLow: 0, totalHigh: 0 });
    }, [records]);

    return (
        <div className="text-center p-4">
            <h3 className="text-lg font-semibold text-gray-300">{t.totalEstValue}</h3>
            <p className="text-2xl font-bold text-green-400">
                ${totalLow.toLocaleString()} - ${totalHigh.toLocaleString()} USD
            </p>
            <p className="text-xs text-gray-500 mt-1">{t.totalValueNote}</p>
        </div>
    );
};