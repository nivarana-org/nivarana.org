"use client";

import { useCallback, useLayoutEffect, useRef, useState } from "react";
import HTMLFlipBook from "react-pageflip";
import { Document, Page, pdfjs } from "react-pdf";

import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";

import styles from "./FlipbookViewer.module.css";
import type { FlipbookPdf } from "./types";

pdfjs.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs";

const BASE_WIDTH = 800;
const BASE_HEIGHT = 1100;
const MIN_WIDTH = 280;
const MAX_WIDTH = 800;
const ASPECT_RATIO = BASE_WIDTH / BASE_HEIGHT;

const DOCUMENT_OPTIONS = {
    cMapUrl: "/pdfjs/cmaps/",
    cMapPacked: true,
    standardFontDataUrl: "/pdfjs/standard_fonts/",
    wasmUrl: "/pdfjs/wasm/",
};

type PageSize = {
    width: number;
    height: number;
};

type FlipBookRef = {
    pageFlip: () => {
        flipPrev: () => void;
        flipNext: () => void;
        getCurrentPageIndex: () => number;
        getPageCount: () => number;
    };
};

/**
 * Mirrors how react-pageflip sizes a stretched book, so the PDF page we draw
 * is exactly the size of the page the flip animation turns.
 */
const measurePage = (blockWidth: number, blockHeight: number): PageSize => {
    if (blockWidth <= 0 || blockHeight <= 0) {
        return { width: BASE_WIDTH, height: BASE_HEIGHT };
    }

    const portrait = blockWidth < MIN_WIDTH * 2;
    let width = portrait ? blockWidth : blockWidth / 2;
    if (width > MAX_WIDTH) {
        width = MAX_WIDTH;
    }

    let height = width / ASPECT_RATIO;
    if (height > blockHeight) {
        height = blockHeight;
        width = height * ASPECT_RATIO;
    }

    return {
        width: Math.max(1, Math.floor(width)),
        height: Math.max(1, Math.floor(height)),
    };
};

const controlClass =
    "inline-flex h-9 min-w-9 items-center justify-center rounded-full px-3 text-sm font-medium text-white transition-colors hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-35";

/**
 * The actual PDF reader. It is loaded only for flipbook stories, so a normal
 * article never downloads PDF.js or the page-turn engine.
 */
export default function FlipbookViewer({ pdf }: { pdf: FlipbookPdf }) {
    const bookRef = useRef<FlipBookRef | null>(null);
    const bookAreaRef = useRef<HTMLDivElement | null>(null);
    const [numPages, setNumPages] = useState(0);
    const [currentPage, setCurrentPage] = useState(0);
    const [error, setError] = useState<string | null>(null);
    const [pageSize, setPageSize] = useState<PageSize>({
        width: BASE_WIDTH,
        height: BASE_HEIGHT,
    });

    useLayoutEffect(() => {
        const element = bookAreaRef.current;
        if (!element) {
            return;
        }

        let frame = 0;
        const update = () => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() => {
                const next = measurePage(
                    element.clientWidth,
                    element.clientHeight,
                );
                setPageSize((previous) =>
                    previous.width === next.width &&
                    previous.height === next.height
                        ? previous
                        : next,
                );
            });
        };

        update();
        const observer = new ResizeObserver(update);
        observer.observe(element);
        return () => {
            cancelAnimationFrame(frame);
            observer.disconnect();
        };
    }, []);

    const flip = useCallback(() => bookRef.current?.pageFlip(), []);

    const goPrev = useCallback(() => {
        flip()?.flipPrev();
    }, [flip]);

    const goNext = useCallback(() => {
        flip()?.flipNext();
    }, [flip]);

    const total = numPages;
    const isFirst = currentPage <= 0;
    const isLast = total === 0 || currentPage >= total - 1;

    return (
        <div className="flex h-full w-full flex-col">
            <div
                ref={bookAreaRef}
                className="relative min-h-0 flex-1 overflow-hidden px-2 py-2"
            >
                {error ? (
                    <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center text-sm text-white/80">
                        <p>This PDF could not be opened.</p>
                        <p className="text-white/50">{error}</p>
                        <a
                            href={pdf.url}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-full border border-white/30 px-4 py-2 text-white hover:bg-white/10"
                        >
                            Open the PDF directly
                        </a>
                    </div>
                ) : (
                    <Document
                        key={pdf.url}
                        file={pdf.url}
                        options={DOCUMENT_OPTIONS}
                        onLoadSuccess={({ numPages: loadedPages }) => {
                            setNumPages(loadedPages);
                            setCurrentPage(0);
                        }}
                        onLoadError={(loadError) => {
                            setError(loadError.message);
                        }}
                        loading={
                            <div className="flex h-full items-center justify-center text-sm text-white/70">
                                Loading PDF…
                            </div>
                        }
                        error={
                            <div className="flex h-full items-center justify-center text-sm text-white/70">
                                Could not load this PDF.
                            </div>
                        }
                    >
                        {numPages > 0 ? (
                            <div className="flex h-full items-center justify-center">
                                <HTMLFlipBook
                                    key={`${pdf.url}-${numPages}-${pageSize.width}-${pageSize.height}`}
                                    ref={bookRef}
                                    width={pageSize.width}
                                    height={pageSize.height}
                                    minWidth={MIN_WIDTH}
                                    maxWidth={MAX_WIDTH}
                                    minHeight={400}
                                    maxHeight={1600}
                                    size="fixed"
                                    drawShadow={true}
                                    flippingTime={700}
                                    usePortrait={true}
                                    startZIndex={1}
                                    autoSize={false}
                                    maxShadowOpacity={0.35}
                                    showCover={true}
                                    mobileScrollSupport={false}
                                    clickEventForward={false}
                                    useMouseEvents={true}
                                    swipeDistance={30}
                                    showPageCorners={true}
                                    disableFlipByClick={false}
                                    startPage={currentPage}
                                    className="mx-auto"
                                    style={{}}
                                    onFlip={(event: { data: number }) => {
                                        setCurrentPage(event.data);
                                    }}
                                >
                                    {Array.from(
                                        { length: numPages },
                                        (_, index) => (
                                            <div
                                                key={index}
                                                className={styles.page}
                                                data-density={
                                                    index === 0 ||
                                                    index === numPages - 1
                                                        ? "hard"
                                                        : "soft"
                                                }
                                            >
                                                <Page
                                                    pageNumber={index + 1}
                                                    width={pageSize.width}
                                                    className={styles.pdfPage}
                                                    loading={<span />}
                                                />
                                            </div>
                                        ),
                                    )}
                                </HTMLFlipBook>
                            </div>
                        ) : (
                            <div className="flex h-full items-center justify-center text-sm text-white/70">
                                Loading PDF…
                            </div>
                        )}
                    </Document>
                )}
            </div>
            <div className="flex shrink-0 items-center justify-center gap-1 border-t border-white/10 px-3 py-2">
                <button
                    type="button"
                    className={controlClass}
                    onClick={goPrev}
                    disabled={isFirst || error !== null}
                    aria-label="Previous page"
                >
                    ← Prev
                </button>
                <span className="min-w-24 text-center text-xs tabular-nums text-white/70">
                    {total > 0 ? `${currentPage + 1} / ${total}` : "—"}
                </span>
                <button
                    type="button"
                    className={controlClass}
                    onClick={goNext}
                    disabled={isLast || error !== null}
                    aria-label="Next page"
                >
                    Next →
                </button>
            </div>
        </div>
    );
}
