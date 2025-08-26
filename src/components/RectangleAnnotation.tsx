'use client';

import React, { useCallback, useState } from 'react';
import { Annotation } from '@/types/annotations';

interface RectangleAnnotationProps {
  annotation: Annotation;
  scale: number;
  pageHeight: number;
  isSelected: boolean;
  onSelect: (id: string | null) => void;
  onDelete: (id: string) => void;
}

export default function RectangleAnnotation({
  annotation,
  scale,
  pageHeight,
  isSelected,
  onSelect,
  onDelete,
}: RectangleAnnotationProps) {
  const [isHovered, setIsHovered] = useState(false);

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

  const canvasCoords = pdfToCanvasCoordinates(
    { x: annotation.x, y: annotation.y },
    scale,
    pageHeight
  );
  
  const canvasWidth = annotation.width * scale;
  const canvasHeight = annotation.height * scale;
  const displayY = canvasCoords.y - canvasHeight;

  const handleClick = useCallback(() => {
    onSelect(annotation.id);
  }, [annotation.id, onSelect]);

  const handleDoubleClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    console.log('Double-click detected on annotation:', annotation.id);
    console.log('Extracted text:', annotation.extractedText);
    
    // Always show an alert to test if double-click works
    if (annotation.extractedText && annotation.extractedText.trim()) {
      alert(`Extracted Text:\n\n${annotation.extractedText}`);
    } else {
      alert(`No text found in this annotation area.\n\nAnnotation ID: ${annotation.id}\nPage: ${annotation.pageNumber}\nPosition: x=${annotation.x.toFixed(2)}, y=${annotation.y.toFixed(2)}\nSize: ${annotation.width.toFixed(2)} × ${annotation.height.toFixed(2)}`);
    }
  }, [annotation]);

  const handleDelete = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete(annotation.id);
  }, [annotation.id, onDelete]);

  const handleMouseEnter = useCallback(() => {
    setIsHovered(true);
  }, []);

  const handleMouseLeave = useCallback(() => {
    setIsHovered(false);
  }, []);

  return (
    <div key={annotation.id}>
      {/* Main annotation rectangle */}
      <div
        className={`absolute border-2 transition-all duration-150 ${
          isSelected
            ? 'border-blue-500 bg-blue-500 bg-opacity-20'
            : annotation.type === 'search'
            ? 'border-yellow-500 hover:border-yellow-600 bg-yellow-300 bg-opacity-40'
            : 'border-gray-400 hover:border-blue-400 bg-transparent'
        }`}
        style={{
          left: canvasCoords.x,
          top: displayY,
          width: canvasWidth,
          height: canvasHeight,
          borderColor: isSelected ? '#3b82f6' : annotation.color,
          borderWidth: isSelected ? 2 : (annotation.strokeWidth || 2),
          cursor: isSelected ? 'move' : 'pointer',
          backgroundColor: annotation.type === 'search' ? 'rgba(255, 235, 59, 0.4)' : undefined,
        }}
        onClick={handleClick}
        onDoubleClick={handleDoubleClick}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        title={
          annotation.type === 'search' 
            ? `Search result: "${annotation.extractedText || annotation.comment}"` 
            : annotation.extractedText 
            ? 'Double-click to view extracted text' 
            : 'No text in this area'
        }
      />

      {/* Text indicator icon */}
      {annotation.extractedText && (
        <div
          className="absolute bg-blue-500 text-white rounded-full shadow-md z-10 flex items-center justify-center"
          style={{
            left: canvasCoords.x + 5,
            top: displayY + 5,
            width: 16,
            height: 16,
          }}
          title="Contains extracted text - double-click to view"
        >
          <svg
            className="w-2 h-2"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path d="M17 3H3a1 1 0 000 2h14a1 1 0 100-2zM3 7a1 1 0 000 2h14a1 1 0 100-2H3zM3 11a1 1 0 100 2h14a1 1 0 100-2H3zM3 15a1 1 0 100 2h6a1 1 0 100-2H3z" />
          </svg>
        </div>
      )}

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
          onClick={handleDelete}
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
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
}