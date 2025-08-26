'use client';

import { searchTextInPDF, SearchResult } from './textSearch';
import { debounce } from './pdfUtils';

export interface SmartSearchOptions {
  caseSensitive?: boolean;
  wholeWords?: boolean;
  maxResults?: number;
  enableAutoSearch?: boolean;
  searchDelay?: number;
  minSearchLength?: number;
}

export interface SearchSuggestion {
  text: string;
  frequency: number;
  pages: number[];
  preview: string;
}

export interface SmartSearchState {
  query: string;
  results: SearchResult[];
  suggestions: SearchSuggestion[];
  isSearching: boolean;
  currentIndex: number;
  totalMatches: number;
  searchTime: number;
}

export class SmartSearchManager {
  private pdfDocument: any = null;
  private searchCache = new Map<string, SearchResult[]>();
  private wordFrequency = new Map<string, { count: number; pages: Set<number>; contexts: string[] }>();
  private isInitialized = false;
  private debouncedSearch: (query: string, options: SmartSearchOptions) => void;
  
  constructor(
    private onStateChange: (state: Partial<SmartSearchState>) => void,
    private options: SmartSearchOptions = {}
  ) {
    this.debouncedSearch = debounce(
      this.performSearch.bind(this),
      options.searchDelay || 300
    );
  }

  async initialize(pdfDocument: any) {
    this.pdfDocument = pdfDocument;
    this.searchCache.clear();
    this.wordFrequency.clear();
    
    if (pdfDocument) {
      await this.buildWordIndex();
      this.isInitialized = true;
    }
  }

  private async buildWordIndex() {
    if (!this.pdfDocument) return;

    const wordMap = new Map<string, { count: number; pages: Set<number>; contexts: string[] }>();
    
    try {
      for (let pageNum = 1; pageNum <= this.pdfDocument.numPages; pageNum++) {
        const page = await this.pdfDocument.getPage(pageNum);
        const textContent = await page.getTextContent();
        
        const pageText = textContent.items
          .map((item: any) => item.str || '')
          .join(' ')
          .toLowerCase();
        
        // Extract words (alphanumeric sequences)
        const words = pageText.match(/\b\w{2,}\b/g) || [];
        
        words.forEach((word: string) => {
          if (word.length >= 2) {
            if (!wordMap.has(word)) {
              wordMap.set(word, { count: 0, pages: new Set(), contexts: [] });
            }
            const entry = wordMap.get(word)!;
            entry.count++;
            entry.pages.add(pageNum);
            
            // Store context (surrounding text)
            const wordIndex = pageText.indexOf(word);
            const contextStart = Math.max(0, wordIndex - 30);
            const contextEnd = Math.min(pageText.length, wordIndex + word.length + 30);
            const context = pageText.substring(contextStart, contextEnd).trim();
            
            if (entry.contexts.length < 3) {
              entry.contexts.push(context);
            }
          }
        });
      }
      
      this.wordFrequency = wordMap;
    } catch (error) {
      console.error('Error building word index:', error);
    }
  }

  search(query: string, options: SmartSearchOptions = {}) {
    const mergedOptions = { ...this.options, ...options };
    
    if (!query.trim() || query.length < (mergedOptions.minSearchLength || 1)) {
      this.onStateChange({
        query,
        results: [],
        suggestions: [],
        currentIndex: 0,
        totalMatches: 0
      });
      return;
    }

    if (mergedOptions.enableAutoSearch) {
      this.debouncedSearch(query, mergedOptions);
    } else {
      this.performSearch(query, mergedOptions);
    }
  }

  private async performSearch(query: string, options: SmartSearchOptions) {
    if (!this.pdfDocument) return;

    this.onStateChange({ isSearching: true, query });
    const startTime = Date.now();

    try {
      // Check cache first
      const cacheKey = `${query}_${JSON.stringify(options)}`;
      let results: SearchResult[];

      if (this.searchCache.has(cacheKey)) {
        results = this.searchCache.get(cacheKey)!;
      } else {
        results = await searchTextInPDF(this.pdfDocument, query, {
          caseSensitive: options.caseSensitive || false,
          wholeWords: options.wholeWords || false,
          maxResults: options.maxResults || 100
        });
        
        // Cache results for future use
        this.searchCache.set(cacheKey, results);
      }

      const searchTime = Date.now() - startTime;
      const suggestions = this.generateSuggestions(query);

      this.onStateChange({
        results,
        suggestions,
        currentIndex: 0,
        totalMatches: results.length,
        searchTime,
        isSearching: false
      });

    } catch (error) {
      console.error('Smart search error:', error);
      this.onStateChange({
        results: [],
        suggestions: [],
        isSearching: false,
        searchTime: Date.now() - startTime
      });
    }
  }

  private generateSuggestions(query: string): SearchSuggestion[] {
    if (!this.isInitialized || query.length < 2) return [];

    const normalizedQuery = query.toLowerCase();
    const suggestions: SearchSuggestion[] = [];

    // Find matching words
    this.wordFrequency.forEach((data, word) => {
      if (word.includes(normalizedQuery) || normalizedQuery.includes(word)) {
        suggestions.push({
          text: word,
          frequency: data.count,
          pages: Array.from(data.pages),
          preview: data.contexts[0] || ''
        });
      }
    });

    // Sort by relevance (exact matches first, then by frequency)
    suggestions.sort((a, b) => {
      const aExact = a.text === normalizedQuery ? 1 : 0;
      const bExact = b.text === normalizedQuery ? 1 : 0;
      
      if (aExact !== bExact) return bExact - aExact;
      
      const aStarts = a.text.startsWith(normalizedQuery) ? 1 : 0;
      const bStarts = b.text.startsWith(normalizedQuery) ? 1 : 0;
      
      if (aStarts !== bStarts) return bStarts - aStarts;
      
      return b.frequency - a.frequency;
    });

    return suggestions.slice(0, 10); // Return top 10 suggestions
  }

  getSuggestions(query: string): SearchSuggestion[] {
    return this.generateSuggestions(query);
  }

  clearCache() {
    this.searchCache.clear();
  }

  getStats() {
    return {
      cacheSize: this.searchCache.size,
      wordCount: this.wordFrequency.size,
      isInitialized: this.isInitialized
    };
  }
}

// Smart search with fuzzy matching
export function fuzzyMatch(query: string, text: string, threshold = 0.6): boolean {
  if (query.length === 0) return true;
  if (text.length === 0) return false;

  // Simple fuzzy matching algorithm
  const queryLower = query.toLowerCase();
  const textLower = text.toLowerCase();

  if (textLower.includes(queryLower)) return true;

  // Calculate edit distance ratio
  const editDistance = calculateEditDistance(queryLower, textLower);
  const maxLength = Math.max(queryLower.length, textLower.length);
  const similarity = 1 - (editDistance / maxLength);

  return similarity >= threshold;
}

function calculateEditDistance(str1: string, str2: string): number {
  const matrix = Array(str2.length + 1).fill(null).map(() => Array(str1.length + 1).fill(null));

  for (let i = 0; i <= str1.length; i++) matrix[0][i] = i;
  for (let j = 0; j <= str2.length; j++) matrix[j][0] = j;

  for (let j = 1; j <= str2.length; j++) {
    for (let i = 1; i <= str1.length; i++) {
      const indicator = str1[i - 1] === str2[j - 1] ? 0 : 1;
      matrix[j][i] = Math.min(
        matrix[j][i - 1] + 1,     // deletion
        matrix[j - 1][i] + 1,     // insertion
        matrix[j - 1][i - 1] + indicator // substitution
      );
    }
  }

  return matrix[str2.length][str1.length];
}
