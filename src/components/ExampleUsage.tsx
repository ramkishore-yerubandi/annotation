'use client';

import React, { useState } from 'react';
import PDFAnnotationViewer from './PDFAnnotationViewer';

// Example showing how to use the PDFAnnotationViewer component
export default function ExampleUsage() {
  const [annotations, setAnnotations] = useState<any[]>([]);

  const handleAnnotationsChange = (newAnnotations: any[]) => {
    console.log('Annotations changed:', newAnnotations);
    setAnnotations(newAnnotations);
  };

  return (
    <div className="w-full h-screen">
      {/* Basic usage - just pass a PDF file */}
      <PDFAnnotationViewer 
        file="/sample.pdf"
        onAnnotationsChange={handleAnnotationsChange}
      />
      
      {/* 
      Advanced usage examples:
      
      // With custom initial annotations
      <PDFAnnotationViewer 
        file={myPdfFile}
        initialAnnotations={existingAnnotations}
        onAnnotationsChange={handleAnnotationsChange}
        className="custom-styles"
      />
      
      // Loading from URL
      <PDFAnnotationViewer 
        file="https://example.com/document.pdf"
        onAnnotationsChange={handleAnnotationsChange}
      />
      
      // With File object from input
      <PDFAnnotationViewer 
        file={selectedFile}
        onAnnotationsChange={handleAnnotationsChange}
      />
      */}
    </div>
  );
}
