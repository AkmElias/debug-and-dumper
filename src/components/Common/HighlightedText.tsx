import React from 'react';
import { HighlightMatch } from '../../utils/searchUtils';

interface HighlightedTextProps {
  text: string;
  matches: HighlightMatch[];
  className?: string;
}

export const HighlightedText: React.FC<HighlightedTextProps> = ({ text, matches, className = '' }) => {
  if (matches.length === 0 || matches.every(match => !match.isMatch)) {
    return <span className={className}>{text}</span>;
  }

  return (
    <span className={className}>
      {matches.map((match, index) => (
        match.isMatch ? (
          <mark
            key={index}
            className="bg-yellow-200 dark:bg-yellow-600 text-gray-900 dark:text-gray-100 rounded-sm px-1"
          >
            {match.text}
          </mark>
        ) : (
          <span key={index}>{match.text}</span>
        )
      ))}
    </span>
  );
};

export default HighlightedText;
