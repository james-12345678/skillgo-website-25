import { useState, useEffect, useRef, useCallback } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

// Set up the worker from local node_modules
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

interface PDFViewerProps {
  data: ArrayBuffer;
  fileName: string;
  height?: string;
}

export const PDFViewer = ({ data, fileName, height = "50vh" }: PDFViewerProps) => {
  const [numPages, setNumPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [renderError, setRenderError] = useState<string | null>(null);
  const scale = 1.2;
  const pdfDocRef = useRef<any>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [isDocumentLoaded, setIsDocumentLoaded] = useState(false);
  const canvasRefs = useRef<{ [key: number]: HTMLCanvasElement | null }>({});
  const renderTasksRef = useRef<{ [key: number]: any }>({});
  const observerRef = useRef<IntersectionObserver | null>(null);
  const renderedPagesRef = useRef<Set<number>>(new Set());

  // Load PDF
  useEffect(() => {
    const loadPdf = async () => {
      try {
        setLoading(true);
        setRenderError(null);
        setIsDocumentLoaded(false);
        renderedPagesRef.current.clear();

        if (!data || data.byteLength === 0) {
          throw new Error('No PDF data provided or file is empty');
        }

        // Verify it's a valid PDF by checking header
        const bytes = new Uint8Array(data);
        const header = String.fromCharCode(...bytes.slice(0, 5));
        if (header !== '%PDF-') {
          console.warn('Warning: File header does not match PDF format, attempting to load anyway...');
        }

        const pdf = await pdfjsLib.getDocument({ data }).promise;

        // Verify we got a valid PDF
        if (!pdf || !pdf.numPages || pdf.numPages < 1) {
          throw new Error('Invalid PDF or no pages found');
        }

        pdfDocRef.current = pdf;
        setNumPages(pdf.numPages);
        setIsDocumentLoaded(true);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        console.error('Error loading PDF:', error);
        setRenderError(`Failed to load PDF: ${errorMessage}`);
        setIsDocumentLoaded(false);
        setNumPages(0);
      } finally {
        setLoading(false);
      }
    };

    if (data && data.byteLength > 0) {
      loadPdf();
    }

    return () => {
      if (pdfDocRef.current) {
        try {
          pdfDocRef.current.destroy();
        } catch (e) {
          // Ignore errors on cleanup
        }
      }
      setIsDocumentLoaded(false);
    };
  }, [data]);

  // Render a single page
  const renderPage = useCallback(async (pageNum: number) => {
    if (!pdfDocRef.current) return;
    if (!canvasRefs.current[pageNum]) return;
    if (renderedPagesRef.current.has(pageNum)) return;

    try {
      const canvas = canvasRefs.current[pageNum];
      if (!canvas || !canvas.parentElement) return;

      // Get the page - add safety checks
      let page;
      try {
        page = await pdfDocRef.current.getPage(pageNum);
      } catch (e) {
        console.error(`Failed to get page ${pageNum}:`, e);
        return;
      }

      if (!page) {
        console.warn(`Page ${pageNum} is null`);
        return;
      }

      const viewport = page.getViewport({ scale });
      if (!viewport) {
        console.warn(`Could not get viewport for page ${pageNum}`);
        return;
      }

      canvas.width = viewport.width;
      canvas.height = viewport.height;

      const context = canvas.getContext('2d');
      if (!context) {
        console.warn(`Could not get 2d context for page ${pageNum}`);
        return;
      }

      // Cancel previous render task if exists
      if (renderTasksRef.current[pageNum]) {
        try {
          renderTasksRef.current[pageNum].cancel();
        } catch (e) {
          // Ignore cancel errors
        }
      }

      const renderTask = page.render({
        canvasContext: context,
        viewport: viewport,
      });

      renderTasksRef.current[pageNum] = renderTask;

      try {
        await renderTask.promise;
        renderedPagesRef.current.add(pageNum);
      } catch (renderError) {
        if (renderError instanceof Error && renderError.message === 'Rendering cancelled') {
          // This is expected when navigation occurs
          return;
        }
        console.error(`Error in render promise for page ${pageNum}:`, renderError);
      }
    } catch (error) {
      console.error(`Unexpected error rendering page ${pageNum}:`, error);
    }
  }, []);

  // Setup intersection observer for lazy rendering
  useEffect(() => {
    if (!isDocumentLoaded || numPages === 0) return;

    // Create intersection observer to render pages as they come into view
    observerRef.current = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const pageNum = parseInt((entry.target as HTMLElement).getAttribute('data-page-num') || '0', 10);
            if (pageNum > 0 && pageNum <= numPages) {
              // Add small delay to prevent concurrent rendering issues
              setTimeout(() => {
                renderPage(pageNum);
              }, 0);
            }
          }
        });
      },
      {
        root: scrollContainerRef.current,
        rootMargin: '150px', // Start rendering 150px before page is visible
        threshold: 0.01,
      }
    );

    // Observe all page elements - ensure they exist first
    setTimeout(() => {
      const pageElements = scrollContainerRef.current?.querySelectorAll('[data-page-num]');
      if (pageElements) {
        pageElements.forEach((element) => {
          if (observerRef.current) {
            observerRef.current.observe(element);
          }
        });
      }
    }, 0);

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, [isDocumentLoaded, numPages, renderPage]);

  if (loading) {
    return (
      <div className="w-full flex items-center justify-center bg-slate-50 rounded-xl" style={{ height }}>
        <div className="flex flex-col items-center gap-4">
          <div className="w-8 h-8 border-3 border-logo-gold border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-500 font-bold text-xs animate-pulse">Loading PDF...</p>
        </div>
      </div>
    );
  }

  if (renderError) {
    return (
      <div className="w-full flex items-center justify-center bg-red-50 rounded-xl border border-red-200" style={{ height }}>
        <div className="flex flex-col items-center gap-4 p-6 text-center">
          <p className="text-red-600 font-bold text-sm">{renderError}</p>
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="flex flex-col w-full bg-slate-50 rounded-xl border border-slate-100 shadow-sm overflow-hidden" style={{ height }}>
      {/* Scrollable Canvas Container */}
      <div ref={scrollContainerRef} className="w-full overflow-y-auto overflow-x-hidden flex flex-col items-center gap-4 p-4 bg-slate-50 flex-1">
        {isDocumentLoaded ? (
          <>
            {Array.from({ length: numPages }, (_, i) => i + 1).map((pageNum) => (
              <div key={pageNum} data-page-num={pageNum} className="w-full flex flex-col items-center">
                <canvas
                  ref={(el) => {
                    if (el) canvasRefs.current[pageNum] = el;
                  }}
                  className="max-w-full shadow-lg rounded-lg border border-slate-200"
                />
              </div>
            ))}
          </>
        ) : (
          <div className="text-center">
            <p className="text-slate-400 font-semibold text-sm">PDF could not be loaded</p>
          </div>
        )}
      </div>
    </div>
  );
};
