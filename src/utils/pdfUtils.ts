import { pdfjs } from 'react-pdf';

// Configure PDF.js worker
if (typeof window !== 'undefined') {
  pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.js`;
}

/**
 * Get the dimensions of a PDF page
 * @param page - PDF page object
 * @param scale - Scale factor
 * @returns Page dimensions
 */
export function getPageDimensions(page: any, scale: number = 1) {
  const viewport = page.getViewport({ scale });
  return {
    width: viewport.width,
    height: viewport.height,
  };
}

/**
 * Calculate the optimal scale for a PDF page to fit within container
 * @param pageWidth - PDF page width
 * @param pageHeight - PDF page height
 * @param containerWidth - Container width
 * @param containerHeight - Container height
 * @returns Optimal scale
 */
export function calculateOptimalScale(
  pageWidth: number,
  pageHeight: number,
  containerWidth: number,
  containerHeight: number
): number {
  const scaleX = containerWidth / pageWidth;
  const scaleY = containerHeight / pageHeight;
  return Math.min(scaleX, scaleY, 2); // Cap at 2x zoom
}

/**
 * Clamp scale value within reasonable bounds
 * @param scale - Scale value to clamp
 * @returns Clamped scale value
 */
export function clampScale(scale: number): number {
  return Math.max(0.1, Math.min(5, scale));
}

/**
 * Get the bounding box of a PDF page element
 * @param element - DOM element
 * @returns Bounding box
 */
export function getElementBounds(element: HTMLElement) {
  const rect = element.getBoundingClientRect();
  return {
    left: rect.left,
    top: rect.top,
    width: rect.width,
    height: rect.height,
  };
}

/**
 * Convert mouse event coordinates to relative coordinates within an element
 * @param event - Mouse event or Touch event
 * @param element - Target element
 * @returns Relative coordinates
 */
export function getRelativeCoordinates(
  event: MouseEvent | Touch,
  element: HTMLElement
): { x: number; y: number } {
  const rect = element.getBoundingClientRect();
  // Handle both Mouse and Touch events
  const clientX = 'clientX' in event ? event.clientX : (event as Touch).pageX;
  const clientY = 'clientY' in event ? event.clientY : (event as Touch).pageY;
  return {
    x: clientX - rect.left,
    y: clientY - rect.top,
  };
}

/**
 * Format file size for display
 * @param bytes - File size in bytes
 * @returns Formatted file size string
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

/**
 * Validate if a file is a PDF
 * @param file - File object
 * @returns True if file is a PDF
 */
export function isPDFFile(file: File): boolean {
  return file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
}

/**
 * Create a debounced function
 * @param func - Function to debounce
 * @param wait - Wait time in milliseconds
 * @returns Debounced function
 */
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout;
  
  return function executedFunction(...args: Parameters<T>) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}
