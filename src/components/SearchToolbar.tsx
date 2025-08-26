'use client';

import React, { useState, useCallback, useRef, useEffect } from 'react';
import { SearchResult } from '@/utils/textSearch';

export interface SearchToolbarProps {
  onSearch: (query: string, options: SearchOptions) => void;
  onClearSearch: () => void;
  onNavigateResult: (index: number) => void;
  searchResults: SearchResult[];
  currentResultIndex: number;
  isSearching: boolean;
  className?: string;
}

export interface SearchOptions {
  caseSensitive: boolean;
  wholeWords: boolean;
  maxResults: number;
}

export default function SearchToolbar({
  onSearch,
  onClearSearch,
  onNavigateResult,
  searchResults,
  currentResultIndex,
  isSearching,
  className = ''
}: SearchToolbarProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [showOptions, setShowOptions] = useState(false);
  const [options, setOptions] = useState<SearchOptions>({
    caseSensitive: false,
    wholeWords: false,
    maxResults: 100
  });
  
  const searchInputRef = useRef<HTMLInputElement>(null);
  const optionsRef = useRef<HTMLDivElement>(null);

  // Close options when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (optionsRef.current && !optionsRef.current.contains(event.target as Node)) {
        setShowOptions(false);
      }
    }

    if (showOptions) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showOptions]);

  const handleSearch = useCallback(() => {
    if (searchQuery.trim()) {
      onSearch(searchQuery.trim(), options);
    }
  }, [searchQuery, options, onSearch]);

  const handleClearSearch = useCallback(() => {
    setSearchQuery('');
    onClearSearch();
    searchInputRef.current?.focus();
  }, [onClearSearch]);

  const handleKeyDown = useCallback((event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      handleSearch();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      handleClearSearch();
    }
  }, [handleSearch, handleClearSearch]);

  const navigateToPrevious = useCallback(() => {
    if (searchResults.length > 0) {
      const newIndex = currentResultIndex > 0 ? currentResultIndex - 1 : searchResults.length - 1;
      onNavigateResult(newIndex);
    }
  }, [searchResults.length, currentResultIndex, onNavigateResult]);

  const navigateToNext = useCallback(() => {
    if (searchResults.length > 0) {
      const newIndex = currentResultIndex < searchResults.length - 1 ? currentResultIndex + 1 : 0;
      onNavigateResult(newIndex);
    }
  }, [searchResults.length, currentResultIndex, onNavigateResult]);

  const updateOption = useCallback((key: keyof SearchOptions, value: boolean | number) => {
    setOptions(prev => ({ ...prev, [key]: value }));
  }, []);

  return (
    <div className={`bg-white border-b border-gray-200 px-4 py-3 ${className}`}>
      <div className="flex items-center space-x-3">
        {/* Search input with icon */}
        <div className="relative flex-1 max-w-md">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <svg
              className="h-4 w-4 text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </div>
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search text in PDF..."
            className="block w-full pl-10 pr-10 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-blue-500 focus:border-blue-500 text-sm"
          />
          {searchQuery && (
            <button
              onClick={handleClearSearch}
              className="absolute inset-y-0 right-0 pr-3 flex items-center hover:text-gray-600"
              title="Clear search"
            >
              <svg className="h-4 w-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        {/* Search button */}
        <button
          onClick={handleSearch}
          disabled={!searchQuery.trim() || isSearching}
          className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSearching ? (
            <>
              <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Searching...
            </>
          ) : (
            'Search'
          )}
        </button>

        {/* Search options */}
        <div className="relative" ref={optionsRef}>
          <button
            onClick={() => setShowOptions(!showOptions)}
            className="inline-flex items-center px-3 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            title="Search options"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 100 4m0-4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 100 4m0-4v2m0-6V4" />
            </svg>
          </button>
          
          {showOptions && (
            <div className="absolute right-0 mt-2 w-64 bg-white rounded-md shadow-lg border border-gray-200 z-50">
              <div className="p-4 space-y-3">
                <h3 className="text-sm font-medium text-gray-900">Search Options</h3>
                
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={options.caseSensitive}
                    onChange={(e) => updateOption('caseSensitive', e.target.checked)}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <span className="ml-2 text-sm text-gray-700">Case sensitive</span>
                </label>
                
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={options.wholeWords}
                    onChange={(e) => updateOption('wholeWords', e.target.checked)}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <span className="ml-2 text-sm text-gray-700">Whole words only</span>
                </label>
                
                <div>
                  <label className="block text-sm text-gray-700 mb-1">Max results</label>
                  <select
                    value={options.maxResults}
                    onChange={(e) => updateOption('maxResults', parseInt(e.target.value))}
                    className="block w-full px-3 py-1 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                    <option value={200}>200</option>
                    <option value={500}>500</option>
                  </select>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Results navigation */}
        {searchResults.length > 0 && (
          <>
            <div className="text-sm text-gray-600">
              {searchResults.length > 0 ? (
                <>
                  {currentResultIndex + 1} of {searchResults.length}
                </>
              ) : (
                'No results'
              )}
            </div>
            
            <div className="flex items-center space-x-1">
              <button
                onClick={navigateToPrevious}
                disabled={searchResults.length === 0}
                className="inline-flex items-center p-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                title="Previous result"
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              
              <button
                onClick={navigateToNext}
                disabled={searchResults.length === 0}
                className="inline-flex items-center p-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                title="Next result"
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          </>
        )}

        {/* Clear all search results */}
        {searchResults.length > 0 && (
          <button
            onClick={handleClearSearch}
            className="inline-flex items-center px-3 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            title="Clear search results"
          >
            Clear
          </button>
        )}
      </div>
    </div>
  );
}
