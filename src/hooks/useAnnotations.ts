import { useState, useCallback, useEffect } from 'react';
import { Annotation, AnnotationCreate, AnnotationMode, DrawingState } from '@/types/annotations';
import { generateAnnotationId } from '@/utils/annotationUtils';
import { extractTextFromRegion } from '@/utils/textExtraction';

const STORAGE_KEY = 'pdf-annotations';

export function useAnnotations() {
  const [annotations, setAnnotations] = useState<Annotation[]>([]);
  const [mode, setMode] = useState<AnnotationMode>({
    isDrawing: false,
    isSelecting: false,
    selectedId: null,
    tool: 'rectangle',
  });
  const [drawingState, setDrawingState] = useState<DrawingState>({
    isDrawing: false,
    startPoint: null,
    currentRect: null,
  });

  // Load annotations from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        // Convert timestamp strings back to Date objects
        const annotationsWithDates = parsed.map((annotation: any) => ({
          ...annotation,
          timestamp: new Date(annotation.timestamp),
        }));
        setAnnotations(annotationsWithDates);
      }
    } catch (error) {
      console.error('Failed to load annotations from localStorage:', error);
    }
  }, []);

  // Save annotations to localStorage whenever they change
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(annotations));
    } catch (error) {
      console.error('Failed to save annotations to localStorage:', error);
    }
  }, [annotations]);

  const addAnnotation = useCallback((annotationData: AnnotationCreate) => {
    const newAnnotation: Annotation = {
      id: annotationData.id || generateAnnotationId(),
      timestamp: annotationData.timestamp || new Date(),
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
    setMode(prev => ({
      ...prev,
      selectedId: prev.selectedId === id ? null : prev.selectedId,
    }));
  }, []);

  const selectAnnotation = useCallback((id: string | null) => {
    setMode(prev => ({
      ...prev,
      selectedId: id,
      isSelecting: id !== null,
    }));
  }, []);

  const setTool = useCallback((tool: AnnotationMode['tool']) => {
    setMode(prev => ({
      ...prev,
      tool,
      isDrawing: tool === 'rectangle',
      isSelecting: tool === 'select',
    }));
  }, []);

  const startDrawing = useCallback((startPoint: { x: number; y: number }) => {
    setDrawingState({
      isDrawing: true,
      startPoint,
      currentRect: null,
    });
  }, []);

  const updateDrawing = useCallback((currentPoint: { x: number; y: number }) => {
    setDrawingState(prev => {
      if (!prev.startPoint) return prev;

      const width = currentPoint.x - prev.startPoint.x;
      const height = currentPoint.y - prev.startPoint.y;

      return {
        ...prev,
        currentRect: {
          x: prev.startPoint.x,
          y: prev.startPoint.y,
          width,
          height,
        },
      };
    });
  }, []);

  const finishDrawing = useCallback(async (
    pageNumber: number,
    scale: number,
    pageHeight: number,
    pdfDocument?: any
  ) => {
    if (!drawingState.currentRect || !drawingState.startPoint) {
      setDrawingState({
        isDrawing: false,
        startPoint: null,
        currentRect: null,
      });
      return null;
    }

    const { currentRect } = drawingState;
    
    // Normalize the rectangle (handle negative width/height)
    const normalizedRect = {
      x: Math.min(drawingState.startPoint.x, drawingState.startPoint.x + currentRect.width),
      y: Math.min(drawingState.startPoint.y, drawingState.startPoint.y + currentRect.height),
      width: Math.abs(currentRect.width),
      height: Math.abs(currentRect.height),
    };

    // Minimum size check
    if (normalizedRect.width < 10 || normalizedRect.height < 10) {
      setDrawingState({
        isDrawing: false,
        startPoint: null,
        currentRect: null,
      });
      return null;
    }

    // Convert to PDF coordinates
    // Note: PDF coordinate system has origin at bottom-left, canvas has origin at top-left
    const pdfX = normalizedRect.x / scale;
    const pdfY = pageHeight - (normalizedRect.y + normalizedRect.height) / scale;
    const pdfWidth = normalizedRect.width / scale;
    const pdfHeight = normalizedRect.height / scale;
    
    // For text extraction, we need to use the correct PDF coordinates
    // The annotation's pdfY is already converted, but for text extraction we need different coords
    const textExtractionRegion = {
      x: pdfX,
      y: pdfY,  // This is already in PDF coordinates (bottom-left origin)
      width: pdfWidth,
      height: pdfHeight,
    };

    // Extract text from the annotated region
    let extractedText = '';
    if (pdfDocument) {
      try {
        console.log('Extracting text from region:', textExtractionRegion);
        
        const textResult = await extractTextFromRegion(pdfDocument, pageNumber, textExtractionRegion);
        extractedText = textResult.text;
        
        console.log('Extracted text result:', extractedText);
      } catch (error) {
        console.error('Failed to extract text:', error);
      }
    } else {
      console.log('No PDF document available for text extraction');
    }

    const annotationId = addAnnotation({
      type: 'rectangle',
      pageNumber,
      x: pdfX,
      y: pdfY,
      width: pdfWidth,
      height: pdfHeight,
      color: '#3b82f6',
      strokeWidth: 2,
      author: 'User',
      extractedText,
    });

    setDrawingState({
      isDrawing: false,
      startPoint: null,
      currentRect: null,
    });

    return annotationId;
  }, [drawingState, addAnnotation]);

  const cancelDrawing = useCallback(() => {
    setDrawingState({
      isDrawing: false,
      startPoint: null,
      currentRect: null,
    });
  }, []);

  const getAnnotationsForPage = useCallback((pageNumber: number) => {
    return annotations.filter(annotation => annotation.pageNumber === pageNumber);
  }, [annotations]);

  const clearAllAnnotations = useCallback(() => {
    setAnnotations([]);
    setMode(prev => ({
      ...prev,
      selectedId: null,
      isSelecting: false,
    }));
  }, []);

  const exportAnnotations = useCallback(() => {
    return JSON.stringify(annotations, null, 2);
  }, [annotations]);

  const importAnnotations = useCallback((jsonData: string) => {
    try {
      const parsed = JSON.parse(jsonData);
      const annotationsWithDates = parsed.map((annotation: any) => ({
        ...annotation,
        timestamp: new Date(annotation.timestamp),
      }));
      setAnnotations(annotationsWithDates);
      return true;
    } catch (error) {
      console.error('Failed to import annotations:', error);
      return false;
    }
  }, []);

  return {
    annotations,
    mode,
    drawingState,
    addAnnotation,
    updateAnnotation,
    deleteAnnotation,
    selectAnnotation,
    setTool,
    startDrawing,
    updateDrawing,
    finishDrawing,
    cancelDrawing,
    getAnnotationsForPage,
    clearAllAnnotations,
    exportAnnotations,
    importAnnotations,
  };
}
