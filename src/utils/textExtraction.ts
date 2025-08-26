'use client';

import { pdfjs } from 'react-pdf';

export interface TextItem {
  str: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fontName: string;
  fontSize: number;
}

export interface ExtractedText {
  text: string;
  items: TextItem[];
}

/**
 * Extract text content from a PDF page within a specific region
 */
export async function extractTextFromRegion(
  pdfDocument: any,
  pageNumber: number,
  region: { x: number; y: number; width: number; height: number }
): Promise<ExtractedText> {
  try {
    console.log('Getting page and text content for page:', pageNumber);
    const page = await pdfDocument.getPage(pageNumber);
    const textContent = await page.getTextContent();
    const viewport = page.getViewport({ scale: 1 });
    
    console.log('Page viewport:', { width: viewport.width, height: viewport.height });
    console.log('Found text items:', textContent.items.length);
    console.log('Region to search:', region);
    
    const extractedItems: TextItem[] = [];
    let extractedText = '';
    
    // Create a more generous search region to account for coordinate system differences
    const searchRegion = {
      x: Math.max(0, region.x - 10), // Add some padding
      y: Math.max(0, region.y - 10),
      width: region.width + 20,
      height: region.height + 20
    };
    
    console.log('Search region with padding:', searchRegion);
    
    // Filter text items that fall within the annotation region
    textContent.items.forEach((item: any, index: number) => {
      if (item.str && item.str.trim()) {
        const itemX = item.transform[4];
        const itemY = item.transform[5];
        const itemWidth = item.width || 10; // Default width if not provided
        const itemHeight = item.height || 12; // Default height if not provided
        
        if (index < 10) { // Log first 10 items for debugging
          console.log(`Text item ${index}:`, {
            text: item.str,
            x: itemX,
            y: itemY,
            width: itemWidth,
            height: itemHeight
          });
        }
        
        // Check if text item intersects with the annotation region
        // Try both original region and padded region
        if (isTextInRegion(itemX, itemY, itemWidth, itemHeight, region) ||
            isTextInRegion(itemX, itemY, itemWidth, itemHeight, searchRegion)) {
          console.log('Text item intersects with region:', item.str);
          const textItem: TextItem = {
            str: item.str,
            x: itemX,
            y: itemY,
            width: itemWidth,
            height: itemHeight,
            fontName: item.fontName || '',
            fontSize: item.transform[0] || 12,
          };
          
          extractedItems.push(textItem);
          extractedText += item.str;
          
          // Add space between words, but not if the current item ends with space
          // or the next character starts with punctuation
          if (!item.str.endsWith(' ') && !item.str.match(/[.,!?;:]$/)) {
            extractedText += ' ';
          }
        }
      }
    });
    
    console.log('Final extracted text:', extractedText.trim());
    console.log('Number of extracted items:', extractedItems.length);
    
    return {
      text: extractedText.trim(),
      items: extractedItems,
    };
  } catch (error) {
    console.error('Error extracting text from region:', error);
    return { text: '', items: [] };
  }
}

/**
 * Check if a text item intersects with the annotation region
 */
function isTextInRegion(
  textX: number,
  textY: number,
  textWidth: number,
  textHeight: number,
  region: { x: number; y: number; width: number; height: number }
): boolean {
  // Convert annotation coordinates to PDF coordinates if needed
  const regionRight = region.x + region.width;
  const regionBottom = region.y + region.height;
  const textRight = textX + textWidth;
  const textBottom = textY + textHeight;
  
  console.log('Checking intersection:', {
    text: { x: textX, y: textY, width: textWidth, height: textHeight },
    region: { x: region.x, y: region.y, width: region.width, height: region.height },
    textRight,
    textBottom,
    regionRight,
    regionBottom
  });
  
  // Check for intersection
  const intersects = !(
    textX > regionRight ||
    textRight < region.x ||
    textY > regionBottom ||
    textBottom < region.y
  );
  
  console.log('Intersection result:', intersects);
  return intersects;
}

/**
 * Get text content for an entire page
 */
export async function getPageTextContent(
  pdfDocument: any,
  pageNumber: number
): Promise<TextItem[]> {
  try {
    const page = await pdfDocument.getPage(pageNumber);
    const textContent = await page.getTextContent();
    
    return textContent.items.map((item: any) => ({
      str: item.str || '',
      x: item.transform[4],
      y: item.transform[5],
      width: item.width,
      height: item.height,
      fontName: item.fontName || '',
      fontSize: item.transform[0] || 12,
    }));
  } catch (error) {
    console.error('Error getting page text content:', error);
    return [];
  }
}

/**
 * Extract text from multiple regions on a page
 */
export async function extractTextFromMultipleRegions(
  pdfDocument: any,
  pageNumber: number,
  regions: Array<{ x: number; y: number; width: number; height: number }>
): Promise<ExtractedText[]> {
  const results: ExtractedText[] = [];
  
  for (const region of regions) {
    const extracted = await extractTextFromRegion(pdfDocument, pageNumber, region);
    results.push(extracted);
  }
  
  return results;
}
