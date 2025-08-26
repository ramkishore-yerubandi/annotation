'use client';

import React, { useCallback, useRef } from 'react';
import { Annotation, AnnotationMode, DrawingState } from '@/types/annotations';
import RectangleAnnotation from './RectangleAnnotation';

interface AnnotationLayerProps {
  pageNumber: number;
  scale: number;
  pageWidth: number;
  pageHeight: number;
  annotations: Annotation[];
  mode: AnnotationMode;
  drawingState: DrawingState;
  pdfDocument?: any;
  onStartDrawing: (point: { x: number; y: number }) => void;
  onUpdateDrawing: (point: { x: number; y: number }) => void;
  onFinishDrawing: (pageNumber: number) => void;
  onSelectAnnotation: (id: string | null) => void;
  onUpdateAnnotation: (id: string, updates: Partial<Annotation>) => void;
  onDeleteAnnotation: (id: string) => void;
}

export default function AnnotationLayer({
  pageNumber,
  scale,
  pageWidth,
  pageHeight,
  annotations,
  mode,
  drawingState,
  pdfDocument,
  onStartDrawing,
  onUpdateDrawing,
  onFinishDrawing,
  onSelectAnnotation,
  onUpdateAnnotation,
  onDeleteAnnotation,
}: AnnotationLayerProps) {
  const layerRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);

  const getRelativeCoordinates = useCallback((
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
  }, []);

  const pdfToCanvasCoordinates = useCallback((
    pdfCoords: { x: number; y: number },
    currentScale: number,
    currentPageHeight: number
  ): { x: number; y: number } => {
    return {
      x: pdfCoords.x * currentScale,
      y: (currentPageHeight - pdfCoords.y) * currentScale,
    };
  }, []);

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
  }, [scale, pageHeight, pdfToCanvasCoordinates]);

  const handleMouseDown = useCallback((event: React.MouseEvent) => {
    if (!layerRef.current) return;

    // Don't handle if clicking on a resize handle or close icon
    if ((event.target as HTMLElement).closest('.resize-handle') ||
        (event.target as HTMLElement).closest('.close-icon')) {
      return;
    }

    const point = getRelativeCoordinates(event.nativeEvent, layerRef.current);

    // Check if clicking on an existing annotation
    const clickedAnnotation = annotations.find(annotation =>
      isPointInAnnotation(point, annotation)
    );

    if (mode.tool === 'rectangle' && !clickedAnnotation) {
      onStartDrawing(point);
    } else if (mode.tool === 'select') {
      if (clickedAnnotation) {
        onSelectAnnotation(clickedAnnotation.id);
        isDraggingRef.current = true;
        dragStartRef.current = point;
      } else {
        onSelectAnnotation(null);
      }
    } else if (mode.tool === 'delete' && clickedAnnotation) {
      onDeleteAnnotation(clickedAnnotation.id);
    }
  }, [mode.tool, annotations, isPointInAnnotation, onStartDrawing, onSelectAnnotation, onDeleteAnnotation, getRelativeCoordinates]);

  const handleMouseMove = useCallback((event: React.MouseEvent) => {
    if (!layerRef.current) return;

    const point = getRelativeCoordinates(event.nativeEvent, layerRef.current);

    if (drawingState.isDrawing && mode.tool === 'rectangle') {
      onUpdateDrawing(point);
    } else if (isDraggingRef.current && mode.selectedId && dragStartRef.current) {
      const selectedAnnotation = annotations.find(a => a.id === mode.selectedId);
      if (selectedAnnotation) {
        const deltaX = (point.x - dragStartRef.current.x) / scale;
        const deltaY = -(point.y - dragStartRef.current.y) / scale;

        onUpdateAnnotation(mode.selectedId, {
          x: selectedAnnotation.x + deltaX,
          y: selectedAnnotation.y + deltaY,
        });

        dragStartRef.current = point;
      }
    }
  }, [drawingState.isDrawing, mode.tool, mode.selectedId, annotations, scale, onUpdateDrawing, onUpdateAnnotation, getRelativeCoordinates]);

  const handleMouseUp = useCallback(() => {
    if (drawingState.isDrawing && mode.tool === 'rectangle') {
      onFinishDrawing(pageNumber);
    }
    isDraggingRef.current = false;
    dragStartRef.current = null;
  }, [drawingState.isDrawing, mode.tool, pageNumber, onFinishDrawing]);

  const handleMouseLeave = useCallback(() => {
    if (drawingState.isDrawing) {
      onFinishDrawing(pageNumber);
    }
    isDraggingRef.current = false;
    dragStartRef.current = null;
  }, [drawingState.isDrawing, pageNumber, onFinishDrawing]);

  const getCursor = useCallback(() => {
    switch (mode.tool) {
      case 'rectangle':
        return 'crosshair';
      case 'select':
        return 'pointer';
      case 'delete':
        return 'pointer';
      default:
        return 'default';
    }
  }, [mode.tool]);

  return (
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
      {annotations.map((annotation) => (
        <RectangleAnnotation
          key={annotation.id}
          annotation={annotation}
          scale={scale}
          pageHeight={pageHeight}
          isSelected={mode.selectedId === annotation.id}
          onSelect={onSelectAnnotation}
          onDelete={onDeleteAnnotation}
        />
      ))}

      {/* Render current drawing rectangle */}
      {drawingState.isDrawing && drawingState.currentRect && (
        <div
          className="absolute border-2 border-blue-500 bg-blue-500 bg-opacity-20 pointer-events-none"
          style={{
            left: Math.min(
              drawingState.currentRect.x,
              drawingState.currentRect.x + drawingState.currentRect.width
            ),
            top: Math.min(
              drawingState.currentRect.y,
              drawingState.currentRect.y + drawingState.currentRect.height
            ),
            width: Math.abs(drawingState.currentRect.width),
            height: Math.abs(drawingState.currentRect.height),
          }}
        />
      )}
    </div>
  );
}