'use client';

import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Document, Page } from 'react-pdf';
import 'react-pdf/dist/esm/Page/AnnotationLayer.css';
import 'react-pdf/dist/esm/Page/TextLayer.css';

// Configure PDF.js worker
import { pdfjs } from 'react-pdf';
if (typeof window !== 'undefined') {
  pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.js`;
}

// Types
interface Annotation {
  id: string;
  type: 'rectangle';
  pageNumber: number;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  strokeWidth: number;
  timestamp: Date;
  author?: string;
  comment?: string;
}

interface PDFAnnotationViewerProps {
  file?: File | string;
  className?: string;
  onAnnotationsChange?: (annotations: Annotation[]) => void;
  initialAnnotations?: Annotation[];
}

const STORAGE_KEY = 'pdf-annotations';

export default function PDFAnnotationViewer({
  file,
  className,
  onAnnotationsChange,
  initialAnnotations = [],
}: PDFAnnotationViewerProps) {
  // PDF Viewer State
  const [pdfFile, setPdfFile] = useState<File | string | null>(file || '/sample.pdf');
  const [scale, setScale] = useState(1);
  const [pageNumber, setPageNumber] = useState(1);
  const [numPages, setNumPages] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pageHeight, setPageHeight] = useState<number>(0);
  const [pageWidth, setPageWidth] = useState<number>(0);

  // Annotation State
  const [annotations, setAnnotations] = useState<Annotation[]>(initialAnnotations);
  const [selectedAnnotationId, setSelectedAnnotationId] = useState<string | null>(null);
  const [tool, setTool] = useState<'rectangle' | 'select' | 'delete'>('rectangle');
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawStart, setDrawStart] = useState<{ x: number; y: number } | null>(null);
  const [currentRect, setCurrentRect] = useState<{ x: number; y: number; width: number; height: number } | null>(null);
  const [hoveredAnnotationId, setHoveredAnnotationId] = useState<string | null>(null);

  // Refs
  const pageRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);

  // Load annotations from localStorage on mount
  useEffect(() => {
    if (initialAnnotations.length === 0) {
      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          const annotationsWithDates = parsed.map((annotation: any) => ({
            ...annotation,
            timestamp: new Date(annotation.timestamp),
          }));
          setAnnotations(annotationsWithDates);
        }
      } catch (error) {
        console.error('Failed to load annotations from localStorage:', error);
      }
    }
  }, [initialAnnotations]);

  // Save annotations to localStorage whenever they change
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(annotations));
      onAnnotationsChange?.(annotations);
    } catch (error) {
      console.error('Failed to save annotations to localStorage:', error);
    }
  }, [annotations, onAnnotationsChange]);

  // Utility Functions
  const clampScale = (newScale: number): number => {
    return Math.max(0.1, Math.min(5, newScale));
  };

  const getRelativeCoordinates = (
    event: MouseEvent | React.MouseEvent | Touch,
    element: HTMLElement
  ): { x: number; y: number } => {
    const rect = element.getBoundingClientRect();
    const clientX = 'clientX' in event ? event.clientX : (event as Touch).pageX;
    const clientY = 'clientY' in event ? event.clientY : (event as Touch).pageY;
    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  };

  const pdfToCanvasCoordinates = (
    pdfCoords: { x: number; y: number },
    currentScale: number,
    currentPageHeight: number
  ): { x: number; y: number } => {
    return {
      x: pdfCoords.x * currentScale,
      y: (currentPageHeight - pdfCoords.y) * currentScale,
    };
  };

  const canvasToPDFCoordinates = (
    canvasCoords: { x: number; y: number },
    currentScale: number,
    currentPageHeight: number
  ): { x: number; y: number } => {
    return {
      x: canvasCoords.x / currentScale,
      y: currentPageHeight - (canvasCoords.y / currentScale),
    };
  };

  const generateAnnotationId = (): string => {
    return `annotation-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  };

  const isPointInAnnotation = useCallback((
    point: { x: number; y: number },
    annotation: Annotation
  ): boolean => {
    const canvasCoords = pdfToCanvasCoordinates(
      { x: annotation.x, y: annotation.y },
      scale,
      pageHeight
    );

    const canvasWidth = annotation.width * scale;
    const canvasHeight = annotation.height * scale;
    const displayY = canvasCoords.y - canvasHeight;

    return (
      point.x >= canvasCoords.x &&
      point.x <= canvasCoords.x + canvasWidth &&
      point.y >= displayY &&
      point.y <= displayY + canvasHeight
    );
  }, [scale, pageHeight]);

  // PDF Event Handlers
  const onDocumentLoadSuccess = useCallback(async (pdf: any) => {
    setNumPages(pdf.numPages);
    setIsLoading(false);
    setError(null);
  }, []);

  const onDocumentLoadError = useCallback((error: Error) => {
    setError(error.message);
    setIsLoading(false);
  }, []);

  const onPageLoadSuccess = useCallback((page: any) => {
    const viewport = page.getViewport({ scale: 1 });
    setPageHeight(viewport.height);
    setPageWidth(viewport.width);
  }, []);

  // Navigation Functions
  const zoomIn = useCallback(() => {
    setScale(prev => clampScale(prev * 1.2));
  }, []);

  const zoomOut = useCallback(() => {
    setScale(prev => clampScale(prev / 1.2));
  }, []);

  const resetZoom = useCallback(() => {
    setScale(1);
  }, []);

  const nextPage = useCallback(() => {
    setPageNumber(prev => Math.min(prev + 1, numPages));
  }, [numPages]);

  const previousPage = useCallback(() => {
    setPageNumber(prev => Math.max(prev - 1, 1));
  }, []);

  const handlePageChange = useCallback((page: number) => {
    setPageNumber(Math.max(1, Math.min(page, numPages)));
  }, [numPages]);

  // File Handling
  const handleFileSelect = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.type === 'application/pdf') {
      setPdfFile(file);
      setPageNumber(1);
      setIsLoading(true);
    } else {
      setError('Please select a valid PDF file');
    }
  }, []);

  const handleFileUploadClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  // Annotation Functions
  const addAnnotation = useCallback((annotationData: Omit<Annotation, 'id' | 'timestamp'>) => {
    const newAnnotation: Annotation = {
      id: generateAnnotationId(),
      timestamp: new Date(),
      ...annotationData,
    };
    setAnnotations(prev => [...prev, newAnnotation]);
    return newAnnotation.id;
  }, []);

  const updateAnnotation = useCallback((id: string, updates: Partial<Annotation>) => {
    setAnnotations(prev =>
      prev.map(annotation =>
        annotation.id === id
          ? { ...annotation, ...updates, timestamp: new Date() }
          : annotation
      )
    );
  }, []);

  const deleteAnnotation = useCallback((id: string) => {
    setAnnotations(prev => prev.filter(annotation => annotation.id !== id));
    if (selectedAnnotationId === id) {
      setSelectedAnnotationId(null);
    }
  }, [selectedAnnotationId]);

  const getAnnotationsForPage = useCallback((page: number) => {
    return annotations.filter(annotation => annotation.pageNumber === page);
  }, [annotations]);

  const clearAllAnnotations = useCallback(() => {
    setAnnotations([]);
    setSelectedAnnotationId(null);
  }, []);

  // Drawing Functions
  const startDrawing = useCallback((point: { x: number; y: number }) => {
    if (tool === 'rectangle') {
      setIsDrawing(true);
      setDrawStart(point);
      setCurrentRect(null);
    }
  }, [tool]);

  const updateDrawing = useCallback((point: { x: number; y: number }) => {
    if (!isDrawing || !drawStart) return;

    const width = point.x - drawStart.x;
    const height = point.y - drawStart.y;

    setCurrentRect({
      x: drawStart.x,
      y: drawStart.y,
      width,
      height,
    });
  }, [isDrawing, drawStart]);

  const finishDrawing = useCallback(() => {
    if (!isDrawing || !drawStart || !currentRect) {
      setIsDrawing(false);
      setDrawStart(null);
      setCurrentRect(null);
      return;
    }

    // Normalize the rectangle
    const normalizedRect = {
      x: Math.min(drawStart.x, drawStart.x + currentRect.width),
      y: Math.min(drawStart.y, drawStart.y + currentRect.height),
      width: Math.abs(currentRect.width),
      height: Math.abs(currentRect.height),
    };

    // Minimum size check
    if (normalizedRect.width < 10 || normalizedRect.height < 10) {
      setIsDrawing(false);
      setDrawStart(null);
      setCurrentRect(null);
      return;
    }

    // Convert to PDF coordinates
    const pdfCoords = canvasToPDFCoordinates(
      { x: normalizedRect.x, y: normalizedRect.y + normalizedRect.height },
      scale,
      pageHeight
    );
    const pdfWidth = normalizedRect.width / scale;
    const pdfHeight = normalizedRect.height / scale;

    addAnnotation({
      type: 'rectangle',
      pageNumber,
      x: pdfCoords.x,
      y: pdfCoords.y,
      width: pdfWidth,
      height: pdfHeight,
      color: '#3b82f6',
      strokeWidth: 2,
      author: 'User',
    });

    setIsDrawing(false);
    setDrawStart(null);
    setCurrentRect(null);
  }, [isDrawing, drawStart, currentRect, scale, pageHeight, pageNumber, addAnnotation]);

  // Mouse Event Handlers
  const handleMouseDown = useCallback((event: React.MouseEvent) => {
    if (!layerRef.current) return;

    // Don't handle if clicking on a resize handle or close icon
    if ((event.target as HTMLElement).closest('.resize-handle') ||
      (event.target as HTMLElement).closest('.close-icon')) {
      return;
    }

    const point = getRelativeCoordinates(event.nativeEvent, layerRef.current);

    // Check if clicking on an existing annotation
    const clickedAnnotation = getAnnotationsForPage(pageNumber).find(annotation =>
      isPointInAnnotation(point, annotation)
    );

    if (tool === 'rectangle' && !clickedAnnotation) {
      startDrawing(point);
    } else if (tool === 'select') {
      if (clickedAnnotation) {
        setSelectedAnnotationId(clickedAnnotation.id);
        isDraggingRef.current = true;
        dragStartRef.current = point;
      } else {
        setSelectedAnnotationId(null);
      }
    } else if (tool === 'delete' && clickedAnnotation) {
      deleteAnnotation(clickedAnnotation.id);
    }
  }, [tool, pageNumber, getAnnotationsForPage, isPointInAnnotation, startDrawing, deleteAnnotation]);

  const handleMouseMove = useCallback((event: React.MouseEvent) => {
    if (!layerRef.current) return;

    const point = getRelativeCoordinates(event.nativeEvent, layerRef.current);

    if (isDrawing && tool === 'rectangle') {
      updateDrawing(point);
    } else if (isDraggingRef.current && selectedAnnotationId && dragStartRef.current) {
      const selectedAnnotation = annotations.find(a => a.id === selectedAnnotationId);
      if (selectedAnnotation) {
        const deltaX = (point.x - dragStartRef.current.x) / scale;
        const deltaY = -(point.y - dragStartRef.current.y) / scale;

        updateAnnotation(selectedAnnotationId, {
          x: selectedAnnotation.x + deltaX,
          y: selectedAnnotation.y + deltaY,
        });

        dragStartRef.current = point;
      }
    }
  }, [isDrawing, tool, selectedAnnotationId, annotations, scale, updateDrawing, updateAnnotation]);

  const handleMouseUp = useCallback(() => {
    if (isDrawing && tool === 'rectangle') {
      finishDrawing();
    }
    isDraggingRef.current = false;
    dragStartRef.current = null;
  }, [isDrawing, tool, finishDrawing]);

  const handleMouseLeave = useCallback(() => {
    if (isDrawing) {
      finishDrawing();
    }
    isDraggingRef.current = false;
    dragStartRef.current = null;
  }, [isDrawing, finishDrawing]);

  // Keyboard Handler
  const handleKeyDown = useCallback((event: React.KeyboardEvent) => {
    if (event.key === 'ArrowLeft') {
      previousPage();
    } else if (event.key === 'ArrowRight') {
      nextPage();
    } else if (event.key === 'Escape') {
      setIsDrawing(false);
      setDrawStart(null);
      setCurrentRect(null);
      setSelectedAnnotationId(null);
    } else if (event.key === 'Delete' && selectedAnnotationId) {
      deleteAnnotation(selectedAnnotationId);
    }
  }, [previousPage, nextPage, selectedAnnotationId, deleteAnnotation]);

  // Export/Import Functions
  const exportAnnotations = useCallback(() => {
    const data = JSON.stringify(annotations, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'annotations.json';
    a.click();
    URL.revokeObjectURL(url);
  }, [annotations]);

  // Render Individual Annotation
  const renderAnnotation = useCallback((annotation: Annotation) => {
    const canvasCoords = pdfToCanvasCoordinates(
      { x: annotation.x, y: annotation.y },
      scale,
      pageHeight
    );

    const canvasWidth = annotation.width * scale;
    const canvasHeight = annotation.height * scale;
    const displayY = canvasCoords.y - canvasHeight;
    const isSelected = selectedAnnotationId === annotation.id;
    const isHovered = hoveredAnnotationId === annotation.id;

    return (
      <div key={annotation.id}>
        {/* Main annotation rectangle */}
        <div
          className={`absolute border-2 transition-all duration-150 ${isSelected
              ? 'border-blue-500 bg-blue-500 bg-opacity-20'
              : 'border-gray-400 hover:border-blue-400 bg-transparent'
            }`}
          style={{
            left: canvasCoords.x,
            top: displayY,
            width: canvasWidth,
            height: canvasHeight,
            borderColor: isSelected ? '#3b82f6' : annotation.color,
            borderWidth: isSelected ? 2 : annotation.strokeWidth,
            cursor: isSelected ? 'move' : 'pointer',
          }}
          onClick={() => setSelectedAnnotationId(annotation.id)}
          onMouseEnter={() => setHoveredAnnotationId(annotation.id)}
          onMouseLeave={() => setHoveredAnnotationId(null)}
        />

        {/* Close icon on hover */}
        {(isSelected || isHovered) && (
          <div
            className="close-icon absolute bg-red-500 hover:bg-red-600 text-white rounded-full shadow-lg cursor-pointer transition-all duration-150 z-20 flex items-center justify-center hover:scale-110"
            style={{
              left: canvasCoords.x + canvasWidth,
              top: displayY,
              width: 20,
              height: 20,
              transform: 'translate(-50%, -50%)',
            }}
            onClick={(e) => {
              e.stopPropagation();
              deleteAnnotation(annotation.id);
            }}
            onMouseEnter={() => setHoveredAnnotationId(annotation.id)}
            onMouseLeave={() => setHoveredAnnotationId(null)}
            title="Delete annotation"
          >
            <svg
              className="w-3 h-3"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2.5}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </div>
        )}

        {/* Selection indicator */}
        {isSelected && (
          <div
            className="absolute border border-blue-500 border-dashed pointer-events-none"
            style={{
              left: canvasCoords.x - 2,
              top: displayY - 2,
              width: canvasWidth + 4,
              height: canvasHeight + 4,
            }}
          />
        )}
      </div>
    );
  }, [scale, pageHeight, selectedAnnotationId, hoveredAnnotationId, deleteAnnotation, setHoveredAnnotationId, setSelectedAnnotationId]);

  // Get cursor based on tool
  const getCursor = useCallback(() => {
    switch (tool) {
      case 'rectangle':
        return 'crosshair';
      case 'select':
        return 'pointer';
      case 'delete':
        return 'pointer';
      default:
        return 'default';
    }
  }, [tool]);

  return (
    <div
      className={`flex flex-col bg-white border border-gray-300 rounded-lg shadow-lg overflow-hidden ${className || ''}`}
      style={{ height: '95vh', width: '95vw', margin: 'auto' }}
      onKeyDown={handleKeyDown}
      tabIndex={0}
    >
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-4 py-3 shadow-sm rounded-t-lg">
        <h1 className="text-xl font-semibold text-gray-900">PDF Annotation Viewer</h1>
      </div>

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf"
        onChange={handleFileSelect}
        className="hidden"
      />

      {/* Main content area */}
      <div className="flex-1 flex overflow-hidden bg-gray-50">
        {/* Left Column - Controls and Information */}
        <div className="w-80 bg-white border-r border-gray-200 p-4 overflow-y-auto">
          {/* File Information */}
          {pdfFile && (
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-3">Document Info</h3>
              <div className="space-y-2 text-sm text-gray-600">
                <div className="flex justify-between">
                  <span>Pages:</span>
                  <span className="font-medium">{numPages}</span>
                </div>
                <div className="flex justify-between">
                  <span>Current Page:</span>
                  <span className="font-medium">{pageNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span>Zoom:</span>
                  <span className="font-medium">{Math.round(scale * 100)}%</span>
                </div>
                <div className="flex justify-between">
                  <span>Annotations:</span>
                  <span className="font-medium">{annotations.length}</span>
                </div>
              </div>
            </div>
          )}

          {/* Quick Actions */}
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Quick Actions</h3>
            <div className="space-y-2">
              <button
                onClick={handleFileUploadClick}
                className="w-full inline-flex items-center justify-center px-3 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
                Open PDF
              </button>
              
              <button
                onClick={exportAnnotations}
                disabled={numPages === 0}
                className="w-full inline-flex items-center justify-center px-3 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                Export Annotations
              </button>

              <button
                onClick={clearAllAnnotations}
                disabled={numPages === 0}
                className="w-full inline-flex items-center justify-center px-3 py-2 border border-red-300 shadow-sm text-sm font-medium rounded-md text-red-700 bg-white hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                Clear All
              </button>
            </div>
          </div>

          {/* Tools */}
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Tools</h3>
            <div className="space-y-2">
              <button
                onClick={() => setTool('rectangle')}
                className={`w-full inline-flex items-center justify-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${tool === 'rectangle'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-gray-700 hover:bg-gray-100 border border-gray-300'
                  }`}
                title="Rectangle Tool (R)"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2" strokeWidth={2} />
                </svg>
                Rectangle
              </button>

              <button
                onClick={() => setTool('select')}
                className={`w-full inline-flex items-center justify-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${tool === 'select'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-gray-700 hover:bg-gray-100 border border-gray-300'
                  }`}
                title="Select Tool (S)"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122" />
                </svg>
                Select
              </button>

              <button
                onClick={() => setTool('delete')}
                className={`w-full inline-flex items-center justify-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${tool === 'delete'
                    ? 'bg-red-600 text-white shadow-sm'
                    : 'text-gray-700 hover:bg-gray-100 border border-gray-300'
                  }`}
                title="Delete Tool (D)"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                Delete
              </button>
            </div>
          </div>

          {/* Page Navigation */}
          {numPages > 0 && (
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-3">Navigation</h3>
              <div className="space-y-3">
                <div className="flex items-center space-x-2">
                  <button
                    onClick={previousPage}
                    disabled={pageNumber <= 1}
                    className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                  </button>

                  <div className="flex-1 flex items-center justify-center">
                    <input
                      type="number"
                      min="1"
                      max={numPages}
                      value={pageNumber}
                      onChange={(e) => handlePageChange(parseInt(e.target.value))}
                      className="w-16 px-2 py-1 text-sm border border-gray-300 rounded-md text-center focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <span className="text-sm text-gray-500 ml-2">of {numPages}</span>
                  </div>

                  <button
                    onClick={nextPage}
                    disabled={pageNumber >= numPages}
                    className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Zoom Controls */}
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Zoom</h3>
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <button
                  onClick={zoomOut}
                  disabled={scale <= 0.1}
                  className="flex-1 inline-flex items-center justify-center px-3 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM13 10H7" />
                  </svg>
                </button>

                <button
                  onClick={resetZoom}
                  className="flex-1 px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  {Math.round(scale * 100)}%
                </button>

                <button
                  onClick={zoomIn}
                  disabled={scale >= 5}
                  className="flex-1 inline-flex items-center justify-center px-3 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" />
                  </svg>
                </button>
              </div>
            </div>
          </div>

          {/* Instructions */}
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Instructions</h3>
            <div className="text-sm text-gray-600 space-y-2">
              <p><strong>Rectangle Tool:</strong> Click and drag to create annotations</p>
              <p><strong>Select Tool:</strong> Click to select and drag to move annotations</p>
              <p><strong>Delete Tool:</strong> Click on annotations to delete them</p>
              <p><strong>Keyboard:</strong> Use arrow keys to navigate pages, Delete to remove selected</p>
            </div>
          </div>
        </div>

        {/* Right Column - PDF Viewer */}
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

                  {/* Annotation Layer */}
                  {pageHeight > 0 && (
                    <div
                      ref={layerRef}
                      className="absolute inset-0 pointer-events-auto"
                      style={{
                        cursor: getCursor(),
                        width: pageWidth * scale,
                        height: pageHeight * scale,
                      }}
                      onMouseDown={handleMouseDown}
                      onMouseMove={handleMouseMove}
                      onMouseUp={handleMouseUp}
                      onMouseLeave={handleMouseLeave}
                    >
                      {/* Render existing annotations */}
                      {getAnnotationsForPage(pageNumber).map(renderAnnotation)}

                      {/* Render current drawing rectangle */}
                      {isDrawing && currentRect && (
                        <div
                          className="absolute border-2 border-blue-500 bg-blue-500 bg-opacity-20 pointer-events-none"
                          style={{
                            left: Math.min(
                              currentRect.x,
                              currentRect.x + currentRect.width
                            ),
                            top: Math.min(
                              currentRect.y,
                              currentRect.y + currentRect.height
                            ),
                            width: Math.abs(currentRect.width),
                            height: Math.abs(currentRect.height),
                          }}
                        />
                      )}
                    </div>
                  )}
                </div>
              </Document>
            </div>
          )}
        </div>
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
            Annotations: {annotations.length}
          </div>
        </div>
      )}
    </div>
  );
}
