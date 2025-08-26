import { useState, useCallback } from 'react';
import { PDFViewerState } from '@/types/annotations';
import { clampScale } from '@/utils/pdfUtils';

export function usePDFViewer() {
  const [state, setState] = useState<PDFViewerState>({
    scale: 1,
    pageNumber: 1,
    numPages: 0,
    isLoading: false,
    error: null,
  });

  const setScale = useCallback((scale: number) => {
    setState(prev => ({
      ...prev,
      scale: clampScale(scale),
    }));
  }, []);

  const zoomIn = useCallback(() => {
    setState(prev => ({
      ...prev,
      scale: clampScale(prev.scale * 1.2),
    }));
  }, []);

  const zoomOut = useCallback(() => {
    setState(prev => ({
      ...prev,
      scale: clampScale(prev.scale / 1.2),
    }));
  }, []);

  const resetZoom = useCallback(() => {
    setState(prev => ({
      ...prev,
      scale: 1,
    }));
  }, []);

  const setPageNumber = useCallback((pageNumber: number) => {
    setState(prev => ({
      ...prev,
      pageNumber: Math.max(1, Math.min(pageNumber, prev.numPages)),
    }));
  }, []);

  const nextPage = useCallback(() => {
    setState(prev => ({
      ...prev,
      pageNumber: Math.min(prev.pageNumber + 1, prev.numPages),
    }));
  }, []);

  const previousPage = useCallback(() => {
    setState(prev => ({
      ...prev,
      pageNumber: Math.max(prev.pageNumber - 1, 1),
    }));
  }, []);

  const setNumPages = useCallback((numPages: number) => {
    setState(prev => ({
      ...prev,
      numPages,
      pageNumber: Math.min(prev.pageNumber, numPages),
    }));
  }, []);

  const setLoading = useCallback((isLoading: boolean) => {
    setState(prev => ({
      ...prev,
      isLoading,
    }));
  }, []);

  const setError = useCallback((error: string | null) => {
    setState(prev => ({
      ...prev,
      error,
    }));
  }, []);

  const reset = useCallback(() => {
    setState({
      scale: 1,
      pageNumber: 1,
      numPages: 0,
      isLoading: false,
      error: null,
    });
  }, []);

  return {
    ...state,
    setScale,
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
  };
}
