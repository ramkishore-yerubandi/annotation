# PDF Annotation App Demo

## Quick Start Demo

1. **Open the application**: The app will automatically load a sample PDF for testing
2. **Draw annotations**: 
   - Select the Rectangle tool (or press `R`)
   - Click and drag on the PDF to create rectangle annotations
3. **Edit annotations**:
   - Select the Select tool (or press `S`) 
   - Click on annotations to select them
   - Drag to move, use handles to resize
4. **Navigate**: Use zoom controls and page navigation
5. **Persistence**: Annotations are automatically saved and will persist on page reload

## Testing Features

### Drawing Rectangles
1. Click the Rectangle tool in the toolbar
2. Click and drag on any area of the PDF
3. Release to create the annotation
4. Try creating multiple annotations

### Selecting and Editing
1. Switch to the Select tool
2. Click on any annotation to select it
3. Notice the blue border and 8 resize handles (corners + edges)
4. **Moving**: Drag the annotation body to move it around
5. **Resizing**: Drag any resize handle to change dimensions:
   - **Corner handles**: Resize diagonally (width and height simultaneously)
   - **Top/Bottom handles**: Resize height only (Y-axis)
   - **Left/Right handles**: Resize width only (X-axis)
   - All handles work correctly with PDF coordinate system conversion
   - Proper cursor indicators and hover effects
6. **Deleting**: Hover over any annotation to see a red close icon in the top-right corner - click to delete

### Keyboard Shortcuts
- `R` - Switch to Rectangle tool
- `S` - Switch to Select tool  
- `D` - Switch to Delete tool
- `ESC` - Cancel current action or deselect
- `Delete` - Remove selected annotation
- Arrow keys - Navigate pages (when available)

### Zoom and Navigation
- Use the zoom buttons to zoom in/out
- Click the percentage to reset zoom to 100%
- Use page navigation controls for multi-page PDFs

### Persistence Testing
1. Create several annotations
2. Refresh the page
3. Verify annotations are still there
4. Export annotations using the Export button
5. Clear all annotations and import them back

### Mobile Testing
- Test touch drawing on mobile devices
- Verify responsive toolbar layout
- Test pinch-to-zoom functionality

## Sample PDF Features

The included sample PDF is minimal but sufficient for testing:
- Single page with simple text
- Standard PDF format
- Lightweight for quick loading

## Loading Your Own PDFs

1. Click "Open PDF" in the toolbar
2. Select any PDF file from your computer
3. The viewer will load and display your PDF
4. All annotation features work with any PDF

## Troubleshooting

### PDF Not Loading
- Check browser console for errors
- Ensure PDF is not corrupted
- Try a different PDF file

### Annotations Not Working
- Ensure JavaScript is enabled
- Check that localStorage is available
- Try clearing browser cache

### Performance Issues
- Reduce zoom level for large PDFs
- Use smaller PDF files for testing
- Check available browser memory

## Development Testing

For developers wanting to test the application:

1. **Install dependencies**: `npm install`
2. **Start dev server**: `npm run dev`
3. **Open browser**: Navigate to `http://localhost:3000`
4. **Test features**: Follow the demo steps above
5. **Check console**: Monitor for any errors or warnings

## Production Deployment

For production deployment:

1. **Build**: `npm run build`
2. **Start**: `npm start`
3. **Deploy**: Use your preferred hosting platform (Vercel, Netlify, etc.)

The application is optimized for production with:
- Static asset optimization
- Code splitting
- Efficient rendering
- Responsive design

## Browser Compatibility

Tested and working on:
- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

## Feature Limitations

Current version limitations:
- Rectangle annotations only
- Single-user (no collaboration)
- localStorage persistence only
- Basic editing features

Future enhancements planned:
- Text annotations
- Collaborative editing
- Cloud storage
- Advanced editing tools
