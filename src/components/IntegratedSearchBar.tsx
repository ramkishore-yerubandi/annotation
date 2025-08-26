'use client';

import React, { useState, useCallback, useRef, useEffect } from 'react';
import { SearchResult } from '@/utils/textSearch';
import { SearchSuggestion, SmartSearchState } from '@/utils/smartSearch';

export interface IntegratedSearchBarProps {
  onSearch: (query: string) => void;
  onClearSearch: () => void;
  onNavigateResult: (index: number) => void;
  onSuggestionSelect: (suggestion: string) => void;
  searchState: SmartSearchState;
  className?: string;
  placeholder?: string;
}

export default function IntegratedSearchBar({
  onSearch,
  onClearSearch,
  onNavigateResult,
  onSuggestionSelect,
  searchState,
  className = '',
  placeholder = 'Search in PDF...'
}: IntegratedSearchBarProps) {
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedSuggestionIndex, setSelectedSuggestionIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);

  const handleInputChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    onSearch(value);
    setShowSuggestions(value.length > 1 && searchState.suggestions.length > 0);
    setSelectedSuggestionIndex(-1);
  }, [onSearch, searchState.suggestions.length]);

  const handleKeyDown = useCallback((event: React.KeyboardEvent<HTMLInputElement>) => {
    const { suggestions } = searchState;
    
    if (event.key === 'Escape') {
      setShowSuggestions(false);
      setSelectedSuggestionIndex(-1);
      if (searchState.query) {
        onClearSearch();
      } else {
        inputRef.current?.blur();
      }
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (showSuggestions && suggestions.length > 0) {
        setSelectedSuggestionIndex(prev => 
          prev < suggestions.length - 1 ? prev + 1 : 0
        );
      }
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (showSuggestions && suggestions.length > 0) {
        setSelectedSuggestionIndex(prev => 
          prev > 0 ? prev - 1 : suggestions.length - 1
        );
      }
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (showSuggestions && selectedSuggestionIndex >= 0) {
        const suggestion = suggestions[selectedSuggestionIndex];
        onSuggestionSelect(suggestion.text);
        setShowSuggestions(false);
        setSelectedSuggestionIndex(-1);
      } else if (searchState.query.trim()) {
        onSearch(searchState.query);
      }
    } else if (event.key === 'F3') {
      event.preventDefault();
      if (searchState.results.length > 0) {
        const nextIndex = event.shiftKey
          ? (searchState.currentIndex > 0 ? searchState.currentIndex - 1 : searchState.results.length - 1)
          : (searchState.currentIndex < searchState.results.length - 1 ? searchState.currentIndex + 1 : 0);
        onNavigateResult(nextIndex);
      }
    }
  }, [searchState, showSuggestions, selectedSuggestionIndex, onSearch, onClearSearch, onSuggestionSelect, onNavigateResult]);

  const handleSuggestionClick = useCallback((suggestion: SearchSuggestion) => {
    onSuggestionSelect(suggestion.text);
    setShowSuggestions(false);
    setSelectedSuggestionIndex(-1);
    inputRef.current?.focus();
  }, [onSuggestionSelect]);

  const handleClear = useCallback(() => {
    onClearSearch();
    setShowSuggestions(false);
    setSelectedSuggestionIndex(-1);
    inputRef.current?.focus();
  }, [onClearSearch]);

  // Close suggestions when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (suggestionsRef.current && !suggestionsRef.current.contains(event.target as Node) &&
          inputRef.current && !inputRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
        setSelectedSuggestionIndex(-1);
      }
    }

    if (showSuggestions) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showSuggestions]);

  // Update suggestions visibility when searchState changes
  useEffect(() => {
    if (searchState.query.length > 1 && searchState.suggestions.length > 0) {
      setShowSuggestions(true);
    } else {
      setShowSuggestions(false);
    }
  }, [searchState.suggestions, searchState.query]);

  const navigateToPrevious = useCallback(() => {
    if (searchState.results.length > 0) {
      const newIndex = searchState.currentIndex > 0 
        ? searchState.currentIndex - 1 
        : searchState.results.length - 1;
      onNavigateResult(newIndex);
    }
  }, [searchState.results.length, searchState.currentIndex, onNavigateResult]);

  const navigateToNext = useCallback(() => {
    if (searchState.results.length > 0) {
      const newIndex = searchState.currentIndex < searchState.results.length - 1 
        ? searchState.currentIndex + 1 
        : 0;
      onNavigateResult(newIndex);
    }
  }, [searchState.results.length, searchState.currentIndex, onNavigateResult]);

  return (
    <div className={`relative flex items-center ${className}`}>
      {/* Search Input */}
      <div className="relative flex-1 max-w-sm">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          {searchState.isSearching ? (
            <svg className="animate-spin h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          ) : (
            <svg className="h-4 w-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          )}
        </div>
        
        <input
          ref={inputRef}
          type="text"
          value={searchState.query}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="block w-full pl-10 pr-10 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-blue-500 focus:border-blue-500 text-sm"
        />
        
        {searchState.query && (
          <button
            onClick={handleClear}
            className="absolute inset-y-0 right-0 pr-3 flex items-center hover:text-gray-600"
            title="Clear search"
          >
            <svg className="h-4 w-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}

        {/* Search Suggestions Dropdown */}
        {showSuggestions && searchState.suggestions.length > 0 && (
          <div
            ref={suggestionsRef}
            className="absolute z-50 w-full mt-1 bg-white rounded-md shadow-lg border border-gray-200 max-h-60 overflow-y-auto"
          >
            {searchState.suggestions.map((suggestion, index) => (
              <div
                key={suggestion.text}
                className={`px-4 py-2 cursor-pointer text-sm ${
                  index === selectedSuggestionIndex
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
                onClick={() => handleSuggestionClick(suggestion)}
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium">{suggestion.text}</span>
                  <div className="flex items-center space-x-2 text-xs text-gray-500">
                    <span>{suggestion.frequency} matches</span>
                    <span>•</span>
                    <span>{suggestion.pages.length} pages</span>
                  </div>
                </div>
                {suggestion.preview && (
                  <div className="text-xs text-gray-500 mt-1 truncate">
                    ...{suggestion.preview}...
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Search Results Navigation */}
      {searchState.results.length > 0 && (
        <div className="flex items-center ml-3 space-x-2">
          <div className="text-sm text-gray-600 whitespace-nowrap">
            {searchState.currentIndex + 1} of {searchState.totalMatches}
          </div>
          
          <div className="flex items-center space-x-1">
            <button
              onClick={navigateToPrevious}
              disabled={searchState.results.length === 0}
              className="inline-flex items-center p-1 border border-gray-300 text-sm font-medium rounded text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
              title="Previous result (Shift+F3)"
            >
              <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            
            <button
              onClick={navigateToNext}
              disabled={searchState.results.length === 0}
              className="inline-flex items-center p-1 border border-gray-300 text-sm font-medium rounded text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
              title="Next result (F3)"
            >
              <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* Search Stats */}
      {searchState.searchTime > 0 && (
        <div className="ml-2 text-xs text-gray-500 whitespace-nowrap">
          {searchState.searchTime}ms
        </div>
      )}
    </div>
  );
}
