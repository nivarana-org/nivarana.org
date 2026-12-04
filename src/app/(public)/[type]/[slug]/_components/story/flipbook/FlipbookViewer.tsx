"use client";

import {
    useCallback,
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
} from "react";
import type {
    PointerEvent as ReactPointerEvent,
    SyntheticEvent,
    TouchEvent as ReactTouchEvent,
} from "react";
import HTMLFlipBook from "react-pageflip";
import { Document, Page, pdfjs } from "react-pdf";

import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";

import { ChevronLeftIcon, ChevronRightIcon } from "./icons";
import { MIN_ZOOM, clampZoom } from "./constants";
import usePageTurnSound from "./usePageTurnSound";

import styles from "./FlipbookViewer.module.css";
import type { FlipbookPdf } from "./types";

pdfjs.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs";

const BASE_WIDTH = 800;
const BASE_HEIGHT = 1100;
const MIN_WIDTH = 280;
const MAX_WIDTH = 800;
const ASPECT_RATIO = BASE_WIDTH / BASE_HEIGHT;
const TAP_DISTANCE = 12;
const TAP_TIMEOUT = 240;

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

type Point = {
    x: number;
    y: number;
};

type TapStart = Point & {
    time: number;
};

type PanGesture = Point & {
    panX: number;
    panY: number;
    pinchDistance?: number;
    pinchZoom?: number;
};

type FlipBookRef = {
    pageFlip: () => {
        flipPrev: () => void;
        flipNext: () => void;
        turnToPage: (page: number) => void;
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
    "inline-flex h-10 min-w-10 items-center justify-center rounded-full text-white transition-colors hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-35";

const stopPropagation = (event: SyntheticEvent) => {
    event.stopPropagation();
};

/**
 * The actual PDF reader. It is loaded only for flipbook stories, so a normal
 * article never downloads PDF.js or the page-turn engine.
 */
export default function FlipbookViewer({
    pdf,
    muted,
    zoom,
    onZoomChange,
}: {
    pdf: FlipbookPdf;
    muted: boolean;
    zoom: number;
    onZoomChange: (zoom: number) => void;
}) {
    const bookRef = useRef<FlipBookRef | null>(null);
    const bookAreaRef = useRef<HTMLDivElement | null>(null);
    const panLayerRef = useRef<HTMLDivElement | null>(null);
    const dotsRef = useRef<HTMLDivElement | null>(null);
    const activeDotRef = useRef<HTMLButtonElement | null>(null);
    const [numPages, setNumPages] = useState(0);
    const [currentPage, setCurrentPage] = useState(0);
    const [error, setError] = useState<string | null>(null);
    const [pageSize, setPageSize] = useState<PageSize>({
        width: BASE_WIDTH,
        height: BASE_HEIGHT,
    });
    const [areaSize, setAreaSize] = useState<PageSize>({
        width: 0,
        height: 0,
    });
    const [pan, setPan] = useState<Point>({ x: 0, y: 0 });
    const [isPanning, setIsPanning] = useState(false);
    const pointersRef = useRef(new Map<number, Point>());
    const gestureRef = useRef<PanGesture | null>(null);
    const tapStartRef = useRef<TapStart | null>(null);
    const playPageTurn = usePageTurnSound(muted);

    useLayoutEffect(() => {
        const element = bookAreaRef.current;
        if (!element) {
            return;
        }

        let frame = 0;
        const update = () => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() => {
                const width = element.clientWidth;
                const height = element.clientHeight;
                setAreaSize((previous) =>
                    previous.width === width && previous.height === height
                        ? previous
                        : { width, height },
                );
                const next = measurePage(width, height);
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

    const clampPan = useCallback(
        (value: Point): Point => {
            if (zoom <= MIN_ZOOM) {
                return { x: 0, y: 0 };
            }

            const maxX = (areaSize.width * (zoom - 1)) / 2;
            const maxY = (areaSize.height * (zoom - 1)) / 2;

            return {
                x: Math.min(maxX, Math.max(-maxX, value.x)),
                y: Math.min(maxY, Math.max(-maxY, value.y)),
            };
        },
        [areaSize.height, areaSize.width, zoom],
    );

    const viewPan = clampPan(pan);

    // The pan layer only exists while zoomed in. Wheel zooming is registered
    // natively so the page behind the reader does not scroll.
    useEffect(() => {
        const element = panLayerRef.current;
        if (!element) {
            return;
        }

        const onWheel = (event: WheelEvent) => {
            event.preventDefault();
            event.stopPropagation();
            if (event.deltaY === 0) {
                return;
            }
            onZoomChange(clampZoom(zoom - Math.sign(event.deltaY) * 0.25));
        };

        element.addEventListener("wheel", onWheel, { passive: false });
        return () => {
            element.removeEventListener("wheel", onWheel);
        };
    }, [onZoomChange, zoom]);

    const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
        if (event.pointerType === "mouse" && event.button !== 0) {
            return;
        }

        event.preventDefault();
        event.stopPropagation();
        event.currentTarget.setPointerCapture(event.pointerId);
        pointersRef.current.set(event.pointerId, {
            x: event.clientX,
            y: event.clientY,
        });

        const points = Array.from(pointersRef.current.values());
        if (points.length === 1) {
            gestureRef.current = {
                x: event.clientX,
                y: event.clientY,
                panX: viewPan.x,
                panY: viewPan.y,
            };
            setIsPanning(true);
        } else if (points.length === 2) {
            const [first, second] = points;
            const pinchDistance = Math.hypot(
                first.x - second.x,
                first.y - second.y,
            );
            gestureRef.current = {
                ...(gestureRef.current ?? {
                    x: event.clientX,
                    y: event.clientY,
                    panX: viewPan.x,
                    panY: viewPan.y,
                }),
                pinchDistance,
                pinchZoom: zoom,
            };
        }
    };

    const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
        if (!pointersRef.current.has(event.pointerId)) {
            return;
        }

        event.preventDefault();
        event.stopPropagation();
        pointersRef.current.set(event.pointerId, {
            x: event.clientX,
            y: event.clientY,
        });

        const gesture = gestureRef.current;
        if (!gesture) {
            return;
        }

        const points = Array.from(pointersRef.current.values());
        if (points.length >= 2 && gesture.pinchDistance && gesture.pinchZoom) {
            const [first, second] = points;
            const distance = Math.hypot(first.x - second.x, first.y - second.y);
            onZoomChange(
                clampZoom(
                    gesture.pinchZoom * (distance / gesture.pinchDistance),
                ),
            );
            return;
        }

        if (points.length === 1) {
            setPan(
                clampPan({
                    x: gesture.panX + event.clientX - gesture.x,
                    y: gesture.panY + event.clientY - gesture.y,
                }),
            );
        }
    };

    const onPointerEnd = (event: ReactPointerEvent<HTMLDivElement>) => {
        event.stopPropagation();
        pointersRef.current.delete(event.pointerId);

        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId);
        }

        const remaining = Array.from(pointersRef.current.values());
        if (remaining.length === 0) {
            gestureRef.current = null;
            setIsPanning(false);
            return;
        }

        gestureRef.current = {
            x: remaining[0].x,
            y: remaining[0].y,
            panX: viewPan.x,
            panY: viewPan.y,
        };
    };

    const onTouchStart = (event: ReactTouchEvent<HTMLDivElement>) => {
        if (event.touches.length !== 1) {
            tapStartRef.current = null;
            return;
        }

        const touch = event.touches[0];
        tapStartRef.current = {
            x: touch.clientX,
            y: touch.clientY,
            time: Date.now(),
        };
    };

    const onTouchEnd = (event: ReactTouchEvent<HTMLDivElement>) => {
        const start = tapStartRef.current;
        tapStartRef.current = null;

        if (!start || event.changedTouches.length !== 1) {
            return;
        }

        const touch = event.changedTouches[0];
        const dx = touch.clientX - start.x;
        const dy = touch.clientY - start.y;
        if (
            Math.abs(dx) > TAP_DISTANCE ||
            Math.abs(dy) > TAP_DISTANCE ||
            Date.now() - start.time > TAP_TIMEOUT
        ) {
            return;
        }

        const target = event.target as HTMLElement | null;
        if (
            target?.closest(
                "a, button, input, select, textarea, [data-flipbook-no-tap]",
            )
        ) {
            return;
        }

        const rect = event.currentTarget.getBoundingClientRect();
        if (touch.clientX - rect.left < rect.width * 0.28) {
            goPrev();
        } else {
            goNext();
        }
    };

    const isZoomed = zoom > MIN_ZOOM;
    const isSpread = areaSize.width >= MIN_WIDTH * 2;
    const dotCount =
        numPages === 0
            ? 0
            : isSpread
              ? 1 + Math.ceil((numPages - 1) / 2)
              : numPages;
    const currentDot =
        numPages === 0
            ? 0
            : isSpread
              ? currentPage === 0
                  ? 0
                  : 1 + Math.floor((currentPage - 1) / 2)
              : Math.min(currentPage, dotCount - 1);
    const isFirst = dotCount === 0 || currentDot <= 0;
    const isLast = dotCount === 0 || currentDot >= dotCount - 1;
    const isSingleLandscapePage =
        isSpread &&
        numPages > 0 &&
        (currentPage === 0 ||
            (numPages % 2 === 0 && currentPage === numPages - 1));
    const singlePageOnLeft =
        numPages === 1 || (numPages % 2 === 0 && currentPage === numPages - 1);
    const singlePageShift = !isSingleLandscapePage
        ? "0%"
        : singlePageOnLeft
          ? "25%"
          : "-25%";

    const goToDot = (index: number) => {
        if (index < 0 || index >= dotCount) {
            return;
        }
        const page = isSpread ? (index === 0 ? 0 : 1 + (index - 1) * 2) : index;
        flip()?.turnToPage(page);
        setPan({ x: 0, y: 0 });
    };

    // Keep the active dot in view when a long PDF has more dots than fit.
    useEffect(() => {
        const track = dotsRef.current;
        const dot = activeDotRef.current;
        if (!track || !dot) {
            return;
        }
        const left =
            dot.offsetLeft - track.clientWidth / 2 + dot.offsetWidth / 2;
        track.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
    }, [currentDot, dotCount]);

    return (
        <div className="flex h-full w-full flex-col">
            <div
                ref={bookAreaRef}
                className="relative min-h-0 flex-1 overflow-hidden px-2 py-2"
            >
                {error ? (
                    <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center text-sm text-white/80">
                        <p>This content could not be opened.</p>
                        <p className="text-white/50">{error}</p>
                        <a
                            href={pdf.url}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-full border border-white/30 px-4 py-2 text-white hover:bg-white/10"
                        >
                            Open the content directly as PDF
                        </a>
                    </div>
                ) : (
                    <Document
                        key={pdf.url}
                        className="h-full"
                        file={pdf.url}
                        options={DOCUMENT_OPTIONS}
                        onLoadSuccess={({ numPages: loadedPages }) => {
                            setNumPages(loadedPages);
                            setCurrentPage(0);
                            setPan({ x: 0, y: 0 });
                        }}
                        onLoadError={(loadError) => {
                            setError(loadError.message);
                        }}
                        loading={
                            <div className="flex h-full items-center justify-center text-sm text-white/70">
                                Loading the content…
                            </div>
                        }
                        error={
                            <div className="flex h-full items-center justify-center text-sm text-white/70">
                                Could not load this content.
                            </div>
                        }
                    >
                        {numPages > 0 ? (
                            <div
                                className={styles.bookStage}
                                style={{
                                    transform: isZoomed
                                        ? `translate3d(${viewPan.x}px, ${viewPan.y}px, 0) scale(${zoom})`
                                        : undefined,
                                    transition:
                                        isZoomed && !isPanning
                                            ? "transform 160ms ease-out"
                                            : undefined,
                                }}
                                onTouchStart={onTouchStart}
                                onTouchEnd={onTouchEnd}
                            >
                                <HTMLFlipBook
                                    key={`${pdf.url}-${numPages}-${pageSize.width}-${pageSize.height}-${isSpread ? "spread" : "single"}`}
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
                                    usePortrait={!isSpread}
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
                                    style={{
                                        transform: `translate3d(${singlePageShift}, 0, 0)`,
                                        transition: "transform 260ms ease-out",
                                    }}
                                    onChangeState={(event: {
                                        data: string;
                                    }) => {
                                        if (event.data === "flipping") {
                                            playPageTurn();
                                        }
                                    }}
                                    onFlip={(event: { data: number }) => {
                                        setCurrentPage(event.data);
                                        setPan({ x: 0, y: 0 });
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
                                Loading the content…
                            </div>
                        )}
                    </Document>
                )}
                {isZoomed && !error ? (
                    <div
                        ref={panLayerRef}
                        className={styles.panLayer}
                        role="presentation"
                        onPointerDown={onPointerDown}
                        onPointerMove={onPointerMove}
                        onPointerUp={onPointerEnd}
                        onPointerCancel={onPointerEnd}
                        onMouseDown={stopPropagation}
                        onMouseMove={stopPropagation}
                        onMouseUp={stopPropagation}
                        onTouchStart={stopPropagation}
                        onTouchMove={stopPropagation}
                        onTouchEnd={stopPropagation}
                    />
                ) : null}
            </div>
            <div className="flex shrink-0 items-center justify-center gap-2 border-t border-white/10 px-3 py-2">
                <button
                    type="button"
                    className={controlClass}
                    onClick={goPrev}
                    disabled={isFirst || error !== null}
                    aria-label="Previous page"
                    title="Previous page"
                >
                    <ChevronLeftIcon />
                </button>

                {dotCount > 0 ? (
                    <div
                        ref={dotsRef}
                        role="group"
                        aria-label="Page navigation"
                        className="relative flex min-w-0 max-w-[min(70vw,28rem)] items-center gap-0.5 overflow-x-auto px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                    >
                        {Array.from({ length: dotCount }, (_, index) => {
                            const active = index === currentDot;
                            const pageIndex = isSpread
                                ? index === 0
                                    ? 0
                                    : 1 + (index - 1) * 2
                                : index;
                            const label =
                                isSpread && index > 0
                                    ? pageIndex + 2 <= numPages
                                        ? `Go to pages ${pageIndex + 1} and ${pageIndex + 2}`
                                        : `Go to page ${numPages}`
                                    : `Go to page ${pageIndex + 1}`;

                            return (
                                <button
                                    key={index}
                                    ref={active ? activeDotRef : undefined}
                                    type="button"
                                    onClick={() => goToDot(index)}
                                    aria-label={label}
                                    aria-current={active ? "page" : undefined}
                                    className="group flex h-8 w-4 shrink-0 items-center justify-center"
                                >
                                    <span
                                        className={`h-1.5 rounded-full transition-all ${
                                            active
                                                ? "w-4 bg-white"
                                                : "w-1.5 bg-white/30 group-hover:bg-white/60"
                                        }`}
                                    />
                                </button>
                            );
                        })}
                    </div>
                ) : (
                    <span className="min-w-24 text-center text-xs text-white/45">
                        —
                    </span>
                )}

                <button
                    type="button"
                    className={controlClass}
                    onClick={goNext}
                    disabled={isLast || error !== null}
                    aria-label="Next page"
                    title="Next page"
                >
                    <ChevronRightIcon />
                </button>
            </div>
        </div>
    );
}
