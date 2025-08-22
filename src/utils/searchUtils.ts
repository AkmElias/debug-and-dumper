/**
 * Utility functions for text search and highlighting
 */

export interface HighlightMatch {
  text: string;
  isMatch: boolean;
}

/**
 * Highlights search matches in text
 */
export function highlightSearchMatches(
  text: string,
  searchQuery: string,
  caseSensitive: boolean = false,
  useRegex: boolean = false
): HighlightMatch[] {
  if (!searchQuery.trim()) {
    return [{ text, isMatch: false }];
  }

  try {
    let pattern: RegExp;
    
    if (useRegex) {
      pattern = new RegExp(`(${searchQuery})`, caseSensitive ? 'g' : 'gi');
    } else {
      // Escape special regex characters for literal search
      const escapedQuery = searchQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      pattern = new RegExp(`(${escapedQuery})`, caseSensitive ? 'g' : 'gi');
    }

    const parts = text.split(pattern);
    const result: HighlightMatch[] = [];

    for (let i = 0; i < parts.length; i++) {
      if (parts[i]) {
        const isMatch = i % 2 === 1; // Odd indices are matches due to split with capturing group
        result.push({
          text: parts[i],
          isMatch
        });
      }
    }

    return result.length > 0 ? result : [{ text, isMatch: false }];
  } catch (error) {
    // Invalid regex or other error, return original text
    return [{ text, isMatch: false }];
  }
}

/**
 * Checks if text contains search query
 */
export function textContainsSearch(
  text: string,
  searchQuery: string,
  caseSensitive: boolean = false,
  useRegex: boolean = false
): boolean {
  if (!searchQuery.trim()) return false;

  try {
    if (useRegex) {
      const pattern = new RegExp(searchQuery, caseSensitive ? 'g' : 'gi');
      return pattern.test(text);
    } else {
      const searchText = caseSensitive ? text : text.toLowerCase();
      const query = caseSensitive ? searchQuery : searchQuery.toLowerCase();
      return searchText.includes(query);
    }
  } catch (error) {
    // Invalid regex, fall back to string search
    const searchText = caseSensitive ? text : text.toLowerCase();
    const query = caseSensitive ? searchQuery : searchQuery.toLowerCase();
    return searchText.includes(query);
  }
}

/**
 * Extracts context around search matches for preview
 */
export function extractSearchContext(
  text: string,
  searchQuery: string,
  contextLength: number = 100,
  caseSensitive: boolean = false,
  useRegex: boolean = false
): string {
  if (!searchQuery.trim()) return text.slice(0, contextLength);

  try {
    let pattern: RegExp;
    
    if (useRegex) {
      pattern = new RegExp(searchQuery, caseSensitive ? 'i' : 'gi');
    } else {
      const escapedQuery = searchQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      pattern = new RegExp(escapedQuery, caseSensitive ? 'i' : 'gi');
    }

    const match = text.match(pattern);
    if (!match) return text.slice(0, contextLength);

    const matchIndex = text.indexOf(match[0]);
    const start = Math.max(0, matchIndex - contextLength / 2);
    const end = Math.min(text.length, matchIndex + match[0].length + contextLength / 2);

    let context = text.slice(start, end);
    
    // Add ellipsis if text is truncated
    if (start > 0) context = '...' + context;
    if (end < text.length) context = context + '...';

    return context;
  } catch (error) {
    return text.slice(0, contextLength);
  }
}
