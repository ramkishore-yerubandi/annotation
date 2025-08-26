import { Annotation, CanvasCoordinates, PDFCoordinates } from '@/types/annotations';

/**
 * Convert canvas coordinates to PDF coordinates
 * @param canvasCoords - Canvas coordinates
 * @param scale - Current scale factor
 * @param pageHeight - PDF page height in points
 * @returns PDF coordinates
 */
export function canvasToPDFCoordinates(
  canvasCoords: CanvasCoordinates,
  scale: number,
  pageHeight: number
): PDFCoordinates {
  return {
    x: canvasCoords.x / scale,
    y: pageHeight - (canvasCoords.y / scale),
    pageNumber: 1, // Will be set by caller
  };
}

/**
 * Convert PDF coordinates to canvas coordinates
 * @param pdfCoords - PDF coordinates
 * @param scale - Current scale factor
 * @param pageHeight - PDF page height in points
 * @returns Canvas coordinates
 */
export function pdfToCanvasCoordinates(
  pdfCoords: PDFCoordinates,
  scale: number,
  pageHeight: number
): CanvasCoordinates {
  return {
    x: pdfCoords.x * scale,
    y: (pageHeight - pdfCoords.y) * scale,
  };
}

/**
 * Check if a point is inside an annotation rectangle
 * @param point - Point to check
 * @param annotation - Annotation to check against
 * @returns True if point is inside the annotation
 */
export function isPointInAnnotation(
  point: CanvasCoordinates,
  annotation: Annotation,
  scale: number,
  pageHeight: number
): boolean {
  const canvasCoords = pdfToCanvasCoordinates(
    { x: annotation.x, y: annotation.y, pageNumber: annotation.pageNumber },
    scale,
    pageHeight
  );
  
  const canvasWidth = annotation.width * scale;
  const canvasHeight = annotation.height * scale;
  
  return (
    point.x >= canvasCoords.x &&
    point.x <= canvasCoords.x + canvasWidth &&
    point.y >= canvasCoords.y - canvasHeight &&
    point.y <= canvasCoords.y
  );
}

/**
 * Generate a unique ID for annotations
 * @returns Unique ID string
 */
export function generateAnnotationId(): string {
  return `annotation-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Normalize rectangle coordinates to ensure positive width and height
 * @param x - X coordinate
 * @param y - Y coordinate
 * @param width - Width
 * @param height - Height
 * @returns Normalized rectangle
 */
export function normalizeRectangle(
  x: number,
  y: number,
  width: number,
  height: number
): { x: number; y: number; width: number; height: number } {
  const normalizedX = width < 0 ? x + width : x;
  const normalizedY = height < 0 ? y + height : y;
  const normalizedWidth = Math.abs(width);
  const normalizedHeight = Math.abs(height);
  
  return {
    x: normalizedX,
    y: normalizedY,
    width: normalizedWidth,
    height: normalizedHeight,
  };
}

/**
 * Check if two rectangles overlap
 * @param rect1 - First rectangle
 * @param rect2 - Second rectangle
 * @returns True if rectangles overlap
 */
export function rectanglesOverlap(
  rect1: { x: number; y: number; width: number; height: number },
  rect2: { x: number; y: number; width: number; height: number }
): boolean {
  return !(
    rect1.x > rect2.x + rect2.width ||
    rect2.x > rect1.x + rect1.width ||
    rect1.y > rect2.y + rect2.height ||
    rect2.y > rect1.y + rect1.height
  );
}

/**
 * Get the bounds for resizing handles
 * @param annotation - Annotation to get handles for
 * @param scale - Current scale factor
 * @param pageHeight - PDF page height
 * @returns Array of handle positions
 */
export function getResizeHandles(
  annotation: Annotation,
  scale: number,
  pageHeight: number
): Array<{ x: number; y: number; cursor: string; handle: string }> {
  const canvasCoords = pdfToCanvasCoordinates(
    { x: annotation.x, y: annotation.y, pageNumber: annotation.pageNumber },
    scale,
    pageHeight
  );
  
  const canvasWidth = annotation.width * scale;
  const canvasHeight = annotation.height * scale;
  
  // Adjust for PDF coordinate system (Y is flipped)
  const displayY = canvasCoords.y - canvasHeight;
  
  return [
    {
      x: canvasCoords.x,
      y: displayY,
      cursor: 'nw-resize',
      handle: 'top-left',
    },
    {
      x: canvasCoords.x + canvasWidth / 2,
      y: displayY,
      cursor: 'n-resize',
      handle: 'top-center',
    },
    {
      x: canvasCoords.x + canvasWidth,
      y: displayY,
      cursor: 'ne-resize',
      handle: 'top-right',
    },
    {
      x: canvasCoords.x + canvasWidth,
      y: displayY + canvasHeight / 2,
      cursor: 'e-resize',
      handle: 'middle-right',
    },
    {
      x: canvasCoords.x + canvasWidth,
      y: displayY + canvasHeight,
      cursor: 'se-resize',
      handle: 'bottom-right',
    },
    {
      x: canvasCoords.x + canvasWidth / 2,
      y: displayY + canvasHeight,
      cursor: 's-resize',
      handle: 'bottom-center',
    },
    {
      x: canvasCoords.x,
      y: displayY + canvasHeight,
      cursor: 'sw-resize',
      handle: 'bottom-left',
    },
    {
      x: canvasCoords.x,
      y: displayY + canvasHeight / 2,
      cursor: 'w-resize',
      handle: 'middle-left',
    },
  ];
}
