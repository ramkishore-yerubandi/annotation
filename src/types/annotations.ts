export interface Annotation {
  id: string;
  type: 'rectangle' | 'search';
  pageNumber: number;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  strokeWidth?: number;
  timestamp: Date;
  author?: string;
  comment?: string;
  text?: string;
  extractedText?: string;
  isSearchResult?: boolean;
  searchQuery?: string;
  searchIndex?: number;
  borderColor?: string;
  opacity?: number;
}

export interface AnnotationCreate extends Omit<Annotation, 'id' | 'timestamp'> {
  id?: string;
  timestamp?: Date;
}

export interface PDFViewerState {
  scale: number;
  pageNumber: number;
  numPages: number;
  isLoading: boolean;
  error: string | null;
}

export interface AnnotationMode {
  isDrawing: boolean;
  isSelecting: boolean;
  selectedId: string | null;
  tool: 'rectangle' | 'select' | 'delete';
}

export interface DrawingState {
  isDrawing: boolean;
  startPoint: { x: number; y: number } | null;
  currentRect: { x: number; y: number; width: number; height: number } | null;
}

export interface CanvasCoordinates {
  x: number;
  y: number;
}

export interface PDFCoordinates {
  x: number;
  y: number;
  pageNumber: number;
}
