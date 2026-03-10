import React from 'react';

interface AlbumIconProps {
    large?: boolean;
}

export const AlbumIcon: React.FC<AlbumIconProps> = ({ large = false }) => {
    if (large) {
        return (
            <svg xmlns="http://www.w3.org/2000/svg" className="h-24 w-24 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 4h16v16H4z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 12m-4 0a4 4 0 108 0 4 4 0 10-8 0" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 12m-0.5 0a0.5 0.5 0 101 0 0.5 0.5 0 10-1 0" />
            </svg>
        );
    }
    
    return (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 4h16v16H4z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 12m-4 0a4 4 0 108 0 4 4 0 10-8 0" />
        </svg>
    );
};