'use client';

import { pdfjs } from 'react-pdf';
import { TextItem } from './textExtraction';

export interface SearchResult {
  pageNumber: number;
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  context: string; // Surrounding text for context
}

export interface SearchMatch {
  startIndex: number;
  endIndex: number;
  text: string;
}

/**
 * Search for text across all pages of a PDF document
 */
export async function searchTextInPDF(
  pdfDocument: any,
  searchQuery: string,
  options: {
    caseSensitive?: boolean;
    wholeWords?: boolean;
    maxResults?: number;
  } = {}
): Promise<SearchResult[]> {
  const {
    caseSensitive = false,
    wholeWords = false,
    maxResults = 100
  } = options;

  const results: SearchResult[] = [];
  const numPages = pdfDocument.numPages;

  // Prepare search query
  const query = caseSensitive ? searchQuery : searchQuery.toLowerCase();
  const queryRegex = wholeWords
    ? new RegExp(`\\b${escapeRegExp(query)}\\b`, caseSensitive ? 'g' : 'gi')
    : new RegExp(escapeRegExp(query), caseSensitive ? 'g' : 'gi');

  console.log('Searching for:', query, 'across', numPages, 'pages');

  try {
    for (let pageNum = 1; pageNum <= numPages && results.length < maxResults; pageNum++) {
      const pageResults = await searchTextInPage(pdfDocument, pageNum, query, queryRegex, caseSensitive);
      results.push(...pageResults);

      if (results.length >= maxResults) {
        results.splice(maxResults);
        break;
      }
    }
  } catch (error) {
    console.error('Error searching PDF:', error);
  }

  console.log('Search completed. Found', results.length, 'results');
  return results;
}

/**
 * Search for text within a specific page
 */
async function searchTextInPage(
  pdfDocument: any,
  pageNumber: number,
  query: string,
  queryRegex: RegExp,
  caseSensitive: boolean
): Promise<SearchResult[]> {
  try {
    const page = await pdfDocument.getPage(pageNumber);
    const textContent = await page.getTextContent();
    const viewport = page.getViewport({ scale: 1 });

    const results: SearchResult[] = [];

    // Build complete page text with position tracking
    const textItems: Array<TextItem & { index: number }> = [];
    let fullText = '';
    let currentIndex = 0;

    textContent.items.forEach((item: any) => {
      if (item.str && item.str.trim()) {
        const itemX = item.transform[4];
        const itemY = item.transform[5];
        const itemWidth = item.width || (item.str.length * (item.transform[0] || 12) * 0.6);
        const itemHeight = item.height || (item.transform[0] || 12);

        textItems.push({
          str: item.str,
          x: itemX,
          y: itemY,
          width: itemWidth,
          height: itemHeight,
          fontName: item.fontName || '',
          fontSize: item.transform[0] || 12,
          index: currentIndex
        });

        fullText += item.str;
        currentIndex += item.str.length;

        // Add space between items if needed
        if (!item.str.endsWith(' ') && !item.str.match(/[.,!?;:]$/)) {
          fullText += ' ';
          currentIndex += 1;
        }
      }
    });

    // Search for matches in the full text
    const searchText = caseSensitive ? fullText : fullText.toLowerCase();
    let match;
    queryRegex.lastIndex = 0; // Reset regex state

    while ((match = queryRegex.exec(searchText)) !== null) {
      const matchStart = match.index;
      const matchEnd = match.index + match[0].length;

      // Find the text items that contain this match
      const boundingRect = getTextBoundingRect(textItems, matchStart, matchEnd, fullText);

      if (boundingRect) {
        // Get context (surrounding text)
        const contextStart = Math.max(0, matchStart - 50);
        const contextEnd = Math.min(fullText.length, matchEnd + 50);
        const context = fullText.substring(contextStart, contextEnd).trim();

        results.push({
          pageNumber,
          text: match[0],
          x: boundingRect.x,
          y: boundingRect.y,
          width: boundingRect.width,
          height: boundingRect.height,
          context
        });
      }

      // Prevent infinite loop on zero-length matches
      if (match[0].length === 0) {
        queryRegex.lastIndex++;
      }
    }

    return results;
  } catch (error) {
    console.error(`Error searching page ${pageNumber}:`, error);
    return [];
  }
}

/**
 * Get bounding rectangle for text between start and end indices
 */
function getTextBoundingRect(
  textItems: Array<TextItem & { index: number }>,
  startIndex: number,
  endIndex: number,
  fullText: string
): { x: number; y: number; width: number; height: number } | null {
  const matchingItems: Array<TextItem & { index: number }> = [];
  let currentTextIndex = 0;

  // Find items that overlap with our match indices
  for (const item of textItems) {
    const itemStart = currentTextIndex;
    const itemEnd = currentTextIndex + item.str.length;

    // Check if this item overlaps with our match
    if (itemStart < endIndex && itemEnd > startIndex) {
      matchingItems.push({
        ...item,
        index: itemStart
      });
    }

    currentTextIndex = itemEnd;
    // Account for added spaces
    if (!item.str.endsWith(' ') && !item.str.match(/[.,!?;:]$/)) {
      currentTextIndex += 1;
    }

    if (currentTextIndex > endIndex) break;
  }

  if (matchingItems.length === 0) return null;

  // Calculate bounding rectangle
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  matchingItems.forEach(item => {
    minX = Math.min(minX, item.x);
    minY = Math.min(minY, item.y);
    maxX = Math.max(maxX, item.x + item.width);
    maxY = Math.max(maxY, item.y + item.height);
  });

  // Ensure minimum height based on font size
  const avgFontSize = matchingItems.reduce((sum, item) => sum + item.fontSize, 0) / matchingItems.length;
  const minHeight = avgFontSize * 1.2; // Add 20% padding for line height
  const calculatedHeight = maxY - minY;
  const baseHeight = Math.max(calculatedHeight, minHeight);
  const finalHeight = baseHeight + 5; // Add 5px more to the height

  // Adjust Y position if we increased the height
  const heightDiff = finalHeight - calculatedHeight;
  const adjustedY = minY - (heightDiff / 2);

  console.log('Text bounding rect calculation:', {
    matchingItems: matchingItems.map(item => ({ str: item.str, x: item.x, y: item.y, width: item.width, height: item.height, fontSize: item.fontSize })),
    avgFontSize,
    calculatedHeight,
    minHeight,
    finalHeight,
    result: { x: minX, y: adjustedY, width: maxX - minX, height: finalHeight }
  });

  return {
    x: minX,
    y: adjustedY,
    width: maxX - minX,
    height: finalHeight
  };
}

/**
 * Escape special regex characters
 */
function escapeRegExp(string: string): string {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Highlight search term in text
 */
export function highlightSearchTerm(text: string, searchTerm: string, caseSensitive = false): string {
  if (!searchTerm.trim()) return text;

  const flags = caseSensitive ? 'g' : 'gi';
  const regex = new RegExp(`(${escapeRegExp(searchTerm)})`, flags);

  return text.replace(regex, '<mark>$1</mark>');
}

/**
 * Get search statistics
 */
export function getSearchStats(results: SearchResult[]): {
  totalMatches: number;
  pagesWithMatches: number;
  averageMatchesPerPage: number;
} {
  const uniquePages = new Set(results.map(r => r.pageNumber));

  return {
    totalMatches: results.length,
    pagesWithMatches: uniquePages.size,
    averageMatchesPerPage: uniquePages.size > 0 ? results.length / uniquePages.size : 0
  };
}
