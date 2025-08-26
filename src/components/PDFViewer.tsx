'use client';

import React, { useState, useCallback, useRef } from 'react';
import { Document, Page } from 'react-pdf';
import { usePDFViewer } from '@/hooks/usePDFViewer';
import { useAnnotations } from '@/hooks/useAnnotations';
import AnnotationLayer from './AnnotationLayer';
import AnnotationToolbar from './AnnotationToolbar';
import SearchSection from './SearchSection';
import { searchTextInPDF, SearchResult } from '@/utils/textSearch';
import 'react-pdf/dist/esm/Page/AnnotationLayer.css';
import 'react-pdf/dist/esm/Page/TextLayer.css';

interface PDFViewerProps {
  file?: File | string;
  className?: string;
}

export default function PDFViewer({ file, className }: PDFViewerProps) {
  const [pdfFile, setPdfFile] = useState<File | string | null>(file || '/sample.pdf');
  const [pageHeight, setPageHeight] = useState<number>(0);
  const [pageWidth, setPageWidth] = useState<number>(0);
  const [pdfDocument, setPdfDocument] = useState<any>(null);
  const [searchResults, setSearchResults] = useState<{ total: number; current: number } | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [allSearchResults, setAllSearchResults] = useState<SearchResult[]>([]);
  const [currentSearchQuery, setCurrentSearchQuery] = useState<string>('');
  const pageRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const pdfViewer = usePDFViewer();
  const annotations = useAnnotations();

  const {
    scale,
    pageNumber,
    numPages,
    isLoading,
    error,
    zoomIn,
    zoomOut,
    resetZoom,
    setPageNumber,
    nextPage,
    previousPage,
    setNumPages,
    setLoading,
    setError,
    reset,
  } = pdfViewer;

  const onDocumentLoadSuccess = useCallback(
    (pdf: any) => {
      setNumPages(pdf.numPages);
      setPdfDocument(pdf);
      setLoading(false);
      setError(null);
    },
    [setNumPages, setLoading, setError]
  );

  const onDocumentLoadError = useCallback(
    (error: Error) => {
      setError(error.message);
      setLoading(false);
    },
    [setError, setLoading]
  );

  const onPageLoadSuccess = useCallback(
    (page: any) => {
      const viewport = page.getViewport({ scale: 1 });
      setPageHeight(viewport.height);
      setPageWidth(viewport.width);
    },
    []
  );

  const handleFileSelect = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.type === 'application/pdf') {
      setPdfFile(file);
      setPdfDocument(null);
      reset();
      setLoading(true);
    } else {
      setError('Please select a valid PDF file');
    }
  }, [reset, setLoading, setError]);

  const handleFileUploadClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  // Search handlers
  const handleSearch = useCallback(async (query: string) => {
    if (!pdfDocument || !query.trim()) return;
    
    setIsSearching(true);
    setCurrentSearchQuery(query);
    
    try {
      console.log('Searching for:', query);
      
      // Clear existing search annotations
      const searchAnnotations = annotations.annotations.filter(ann => ann.type === 'search');
      searchAnnotations.forEach(ann => annotations.deleteAnnotation(ann.id));
      
      // Search the PDF
      const results = await searchTextInPDF(pdfDocument, query, {
        caseSensitive: false,
        wholeWords: false,
        maxResults: 50
      });
      
      console.log('Search results:', results);
      setAllSearchResults(results);
      
      if (results.length > 0) {
        setSearchResults({ total: results.length, current: 1 });
        
        // Navigate to the first result and create annotation
        const firstResult = results[0];
        console.log('First search result details:', firstResult);
        setPageNumber(firstResult.pageNumber);
        
        // Create annotation rectangle for the first result
        await createSearchAnnotation(firstResult, 0);
      } else {
        setSearchResults({ total: 0, current: 0 });
      }
      
      setIsSearching(false);
    } catch (error) {
      console.error('Search error:', error);
      setIsSearching(false);
      setSearchResults(null);
    }
  }, [pdfDocument, annotations, setPageNumber]);

  const createSearchAnnotation = useCallback(async (result: SearchResult, index: number) => {
    try {
      console.log('Creating search annotation for result:', result);
      
      // The search result already has PDF coordinates (bottom-left origin)
      // We need to store them as PDF coordinates for the annotation system
      // The RectangleAnnotation component will handle the coordinate conversion
      
      const annotation = {
        id: `search-${index}-${Date.now()}`,
        type: 'search' as const,
        pageNumber: result.pageNumber,
        x: result.x,
        y: result.y, // Keep original PDF coordinates
        width: result.width,
        height: result.height,
        color: '#ffeb3b', // Yellow highlight
        strokeWidth: 2,
        comment: `Search result: "${result.text}"`,
        extractedText: result.text,
        searchQuery: currentSearchQuery,
        searchIndex: index
      };
      
      console.log('Adding annotation:', annotation);
      annotations.addAnnotation(annotation);
    } catch (error) {
      console.error('Error creating search annotation:', error);
    }
  }, [pdfDocument, annotations, currentSearchQuery]);

  const handleClearSearch = useCallback(() => {
    setSearchResults(null);
    setAllSearchResults([]);
    setCurrentSearchQuery('');
    
    // Remove all search annotations
    const searchAnnotations = annotations.annotations.filter(ann => ann.type === 'search');
    searchAnnotations.forEach(ann => annotations.deleteAnnotation(ann.id));
  }, [annotations]);

  const handleNextResult = useCallback(async () => {
    if (searchResults && searchResults.current < searchResults.total && allSearchResults.length > 0) {
      const newCurrent = searchResults.current + 1;
      setSearchResults(prev => prev ? { ...prev, current: newCurrent } : null);
      
      // Navigate to the next result
      const nextResult = allSearchResults[newCurrent - 1];
      setPageNumber(nextResult.pageNumber);
      
      // Clear previous search annotations and create new one
      const searchAnnotations = annotations.annotations.filter(ann => ann.type === 'search');
      searchAnnotations.forEach(ann => annotations.deleteAnnotation(ann.id));
      
      await createSearchAnnotation(nextResult, newCurrent - 1);
    }
  }, [searchResults, allSearchResults, setPageNumber, annotations, createSearchAnnotation]);

  const handlePreviousResult = useCallback(async () => {
    if (searchResults && searchResults.current > 1 && allSearchResults.length > 0) {
      const newCurrent = searchResults.current - 1;
      setSearchResults(prev => prev ? { ...prev, current: newCurrent } : null);
      
      // Navigate to the previous result
      const prevResult = allSearchResults[newCurrent - 1];
      setPageNumber(prevResult.pageNumber);
      
      // Clear previous search annotations and create new one
      const searchAnnotations = annotations.annotations.filter(ann => ann.type === 'search');
      searchAnnotations.forEach(ann => annotations.deleteAnnotation(ann.id));
      
      await createSearchAnnotation(prevResult, newCurrent - 1);
    }
  }, [searchResults, allSearchResults, setPageNumber, annotations, createSearchAnnotation]);

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent) => {
      if (event.key === 'ArrowLeft') {
        previousPage();
      } else if (event.key === 'ArrowRight') {
        nextPage();
      } else if (event.key === 'Escape') {
        annotations.cancelDrawing();
        annotations.selectAnnotation(null);
      }
    },
    [previousPage, nextPage, annotations]
  );

  return (
    <div 
      className={`flex flex-col h-screen bg-gray-100 ${className || ''}`}
      onKeyDown={handleKeyDown}
      tabIndex={0}
    >
      {/* Toolbar */}
      <AnnotationToolbar
        scale={scale}
        pageNumber={pageNumber}
        numPages={numPages}
        onZoomIn={zoomIn}
        onZoomOut={zoomOut}
        onResetZoom={resetZoom}
        onPageChange={setPageNumber}
        onFileUpload={handleFileUploadClick}
        tool={annotations.mode.tool}
        onToolChange={annotations.setTool}
        onExport={() => {
          const data = annotations.exportAnnotations();
          const blob = new Blob([data], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'annotations.json';
          a.click();
          URL.revokeObjectURL(url);
        }}
        onClearAll={annotations.clearAllAnnotations}
      />

      {/* Search Section */}
      <SearchSection
        onSearch={handleSearch}
        onClearSearch={handleClearSearch}
        searchResults={searchResults}
        onNextResult={handleNextResult}
        onPreviousResult={handlePreviousResult}
        isSearching={isSearching}
      />

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf"
        onChange={handleFileSelect}
        className="hidden"
      />

      {/* Main content area */}
      <div className="flex-1 flex items-center justify-center overflow-auto p-4">
        {!pdfFile ? (
          <div className="text-center">
            <div className="mb-4">
              <svg
                className="mx-auto h-12 w-12 text-gray-400"
                stroke="currentColor"
                fill="none"
                viewBox="0 0 48 48"
              >
                <path
                  d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No PDF loaded
            </h3>
            <p className="text-gray-500 mb-4">
              Select a PDF file to start annotating or a sample PDF will load automatically
            </p>
            <button
              onClick={handleFileUploadClick}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              Choose PDF File
            </button>
          </div>
        ) : (
          <div className="relative">
            {isLoading && (
              <div className="absolute inset-0 flex items-center justify-center bg-white bg-opacity-75 z-10">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              </div>
            )}
            
            {error && (
              <div className="absolute inset-0 flex items-center justify-center bg-white bg-opacity-75 z-10">
                <div className="text-center">
                  <div className="text-red-500 mb-2">Error loading PDF</div>
                  <div className="text-sm text-gray-600">{error}</div>
                </div>
              </div>
            )}

            <Document
              file={pdfFile}
              onLoadSuccess={onDocumentLoadSuccess}
              onLoadError={onDocumentLoadError}
              loading={
                <div className="flex items-center justify-center p-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                </div>
              }
            >
              <div 
                ref={pageRef}
                className="relative border border-gray-300 shadow-lg"
                style={{
                  width: pageWidth * scale,
                  height: pageHeight * scale,
                }}
              >
                <Page
                  pageNumber={pageNumber}
                  scale={scale}
                  onLoadSuccess={onPageLoadSuccess}
                  renderTextLayer={false}
                  renderAnnotationLayer={false}
                />
                
                {pageHeight > 0 && (
                  <AnnotationLayer
                    pageNumber={pageNumber}
                    scale={scale}
                    pageWidth={pageWidth}
                    pageHeight={pageHeight}
                    annotations={annotations.getAnnotationsForPage(pageNumber)}
                    mode={annotations.mode}
                    drawingState={annotations.drawingState}
                    pdfDocument={pdfDocument}
                    onStartDrawing={annotations.startDrawing}
                    onUpdateDrawing={annotations.updateDrawing}
                    onFinishDrawing={(pageNumber) =>
                      annotations.finishDrawing(pageNumber, scale, pageHeight, pdfDocument)
                    }
                    onSelectAnnotation={annotations.selectAnnotation}
                    onUpdateAnnotation={annotations.updateAnnotation}
                    onDeleteAnnotation={annotations.deleteAnnotation}
                  />
                )}
              </div>
            </Document>
          </div>
        )}
      </div>

      {/* Status bar */}
      {pdfFile && (
        <div className="bg-gray-50 border-t border-gray-200 px-4 py-2 flex items-center justify-between text-sm text-gray-600">
          <div>
            Page {pageNumber} of {numPages}
          </div>
          <div>
            Zoom: {Math.round(scale * 100)}%
          </div>
          <div>
            Annotations: {annotations.annotations.length}
          </div>
        </div>
      )}
    </div>
  );
}
