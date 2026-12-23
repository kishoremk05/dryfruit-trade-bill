import React from 'react';

export const BrandIcon: React.FC<{ className?: string }> = ({ className = 'w-8 h-8' }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Stem & Leaf */}
    <path
      d="M16 4C16 4 17.5 2 20 2.5C21.5 2.8 22 4.5 20.5 5.5C19 6.5 16 6 16 6V8"
      stroke="#4ADE80"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M16 6C14 4 11.5 4.5 11.5 6C11.5 7.5 14 8 16 6Z"
      fill="#4ADE80"
      fillOpacity="0.85"
    />
    {/* Raisin / Grape Cluster */}
    <circle cx="13" cy="11.5" r="2.7" fill="#FBBF24" />
    <circle cx="19" cy="11.5" r="2.7" fill="#F59E0B" />
    <circle cx="10.5" cy="16.5" r="2.7" fill="#F59E0B" />
    <circle cx="16" cy="16.5" r="2.7" fill="#FBBF24" />
    <circle cx="21.5" cy="16.5" r="2.7" fill="#D97706" />
    <circle cx="13" cy="21.5" r="2.7" fill="#D97706" />
    <circle cx="19" cy="21.5" r="2.7" fill="#F59E0B" />
    <circle cx="16" cy="26" r="2.5" fill="#B45309" />
  </svg>
);
