"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import type { ReactNode } from "react";

import PageShare from "../../blocks/PageShare";
import { MAX_ZOOM, MIN_ZOOM, ZOOM_STEP, clampZoom } from "./constants";
import {
    CloseIcon,
    CompressIcon,
    ExpandIcon,
    MuteIcon,
    PdfIcon,
    ShareIcon,
    VolumeIcon,
    ZoomInIcon,
    ZoomOutIcon,
} from "./icons";
import type { FlipbookPdf } from "./types";

const FlipbookViewer = dynamic(() => import("./FlipbookViewer"), {
    ssr: false,
    loading: () => (
        <div className="flex h-full items-center justify-center text-sm text-white/70">
            Loading the content…
        </div>
    ),
});

const barButton =
    "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white transition-colors hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-35";

const barButtonActive = `${barButton} bg-white/20`;

const zoomButton =
    "inline-flex h-9 min-w-12 shrink-0 items-center justify-center rounded-full px-2 text-xs font-medium tabular-nums text-white transition-colors hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-35";

type ToolbarProps = {
    title: string;
    chapterTitle: string;
    pdfs: FlipbookPdf[];
    currentChapter: number;
    activePdf: FlipbookPdf | undefined;
    shareUrl: string;
    media: string;
    shareOpen: boolean;
    muted: boolean;
    zoom: number;
    fullscreen: boolean;
    nativeFullscreen: boolean;
    onChangeChapter: (value: string) => void;
    onClose: () => void;
    onToggleShare: () => void;
    onToggleMute: () => void;
    onZoomIn: () => void;
    onZoomOut: () => void;
    onResetZoom: () => void;
    onToggleNativeFullscreen: () => void;
    onOpenFullscreen: () => void;
};

function Toolbar({
    title,
    chapterTitle,
    pdfs,
    currentChapter,
    activePdf,
    shareUrl,
    media,
    shareOpen,
    muted,
    zoom,
    fullscreen,
    nativeFullscreen,
    onChangeChapter,
    onClose,
    onToggleShare,
    onToggleMute,
    onZoomIn,
    onZoomOut,
    onResetZoom,
    onToggleNativeFullscreen,
    onOpenFullscreen,
}: ToolbarProps) {
    return (
        <div
            className={
                fullscreen
                    ? "relative flex shrink-0 flex-col gap-1 border-b border-white/10 px-2 py-2 sm:flex-row sm:items-center sm:gap-2 sm:px-4"
                    : "relative flex shrink-0 flex-col gap-1 border-b border-white/10 px-2 py-2 sm:flex-row sm:items-center sm:gap-2 sm:px-3"
            }
        >
            <div className="flex min-w-0 items-center gap-2 sm:flex-1">
                {fullscreen ? (
                    <button
                        type="button"
                        className={barButton}
                        onClick={onClose}
                        aria-label="Close full screen"
                        title="Close full screen"
                    >
                        <CloseIcon />
                    </button>
                ) : null}

                <p className="min-w-0 flex-1 truncate text-sm font-medium sm:text-base">
                    {title}
                    {activePdf && pdfs.length > 1 ? ` — ${chapterTitle}` : ""}
                </p>
            </div>

            <div className="flex flex-wrap items-center gap-1 sm:gap-2">
                {pdfs.length > 1 ? (
                    <label className="flex shrink-0 items-center gap-2 text-xs text-white/80">
                        <span className="sr-only">Chapter</span>
                        <select
                            value={currentChapter}
                            onChange={(event) =>
                                onChangeChapter(event.target.value)
                            }
                            className="h-9 max-w-32 rounded-full border border-white/20 bg-nivarana-charcoal px-3 text-sm text-white sm:max-w-40"
                            aria-label="Chapter"
                        >
                            {pdfs.map((pdf, index) => (
                                <option key={pdf.url} value={index}>
                                    {pdf.title}
                                </option>
                            ))}
                        </select>
                    </label>
                ) : null}

                <button
                    type="button"
                    className={shareOpen ? barButtonActive : barButton}
                    onClick={onToggleShare}
                    aria-label="Share this page"
                    aria-pressed={shareOpen}
                    title="Share"
                >
                    <ShareIcon />
                </button>

                {activePdf ? (
                    <a
                        className={barButton}
                        href={activePdf.url}
                        target="_blank"
                        rel="noreferrer"
                        aria-label="Open the content as PDF in a new tab"
                        title="Open content"
                    >
                        <PdfIcon />
                    </a>
                ) : null}

                <button
                    type="button"
                    className={barButton}
                    onClick={onToggleMute}
                    aria-label={
                        muted
                            ? "Unmute the page turn sound"
                            : "Mute the page turn sound"
                    }
                    aria-pressed={muted}
                    title={muted ? "Unmute page turns" : "Mute page turns"}
                >
                    {muted ? <MuteIcon /> : <VolumeIcon />}
                </button>

                <div
                    role="group"
                    aria-label="Zoom controls"
                    className="flex shrink-0 items-center gap-1"
                >
                    <button
                        type="button"
                        className={barButton}
                        onClick={onZoomOut}
                        disabled={zoom <= MIN_ZOOM}
                        aria-label="Zoom out"
                        title="Zoom out"
                    >
                        <ZoomOutIcon />
                    </button>
                    <button
                        type="button"
                        className={zoomButton}
                        onClick={onResetZoom}
                        aria-label="Reset zoom to 100 percent"
                        title="Reset zoom"
                    >
                        {Math.round(zoom * 100)}%
                    </button>
                    <button
                        type="button"
                        className={barButton}
                        onClick={onZoomIn}
                        disabled={zoom >= MAX_ZOOM}
                        aria-label="Zoom in"
                        title="Zoom in"
                    >
                        <ZoomInIcon />
                    </button>
                </div>

                {fullscreen ? (
                    <button
                        type="button"
                        className={barButton}
                        onClick={onToggleNativeFullscreen}
                        aria-label={
                            nativeFullscreen
                                ? "Exit browser full screen"
                                : "Enter browser full screen"
                        }
                        title={
                            nativeFullscreen
                                ? "Exit browser full screen"
                                : "Browser full screen"
                        }
                    >
                        {nativeFullscreen ? <CompressIcon /> : <ExpandIcon />}
                    </button>
                ) : (
                    <button
                        type="button"
                        className={barButton}
                        onClick={onOpenFullscreen}
                        aria-label="Open full screen"
                        title="Open full screen"
                    >
                        <ExpandIcon />
                    </button>
                )}
            </div>

            {shareOpen ? (
                <div className="absolute top-full right-2 z-30 mt-1 max-w-[calc(100vw-1.5rem)] rounded-xl bg-white p-2 text-nivarana-charcoal shadow-2xl">
                    <PageShare
                        url={shareUrl}
                        media={media}
                        style="horizontal"
                    />
                </div>
            ) : null}
        </div>
    );
}

/**
 * The flipbook shell.
 *
 * It owns the full-screen overlay, the chapter selector and the inline
 * version of the reader. The viewer itself stays mounted while the shell moves
 * between the overlay and the page, so closing full screen does not reload the
 * PDF.
 */
export default function FlipbookExperience({
    pdfs,
    title,
    initialChapter,
    initialFullscreen,
    shareUrl,
    media,
    header,
    footer,
}: {
    pdfs: FlipbookPdf[];
    title: string;
    initialChapter: number;
    initialFullscreen: boolean;
    shareUrl: string;
    media: string;
    header: ReactNode;
    footer: ReactNode;
}) {
    const [currentChapter, setCurrentChapter] = useState(() =>
        Math.min(Math.max(initialChapter, 0), Math.max(pdfs.length - 1, 0)),
    );
    const [fullscreen, setFullscreen] = useState(initialFullscreen);
    const [showShare, setShowShare] = useState(false);
    const [nativeFullscreen, setNativeFullscreen] = useState(false);
    const [muted, setMuted] = useState(false);
    const [zoom, setZoom] = useState(MIN_ZOOM);
    const surfaceRef = useRef<HTMLElement | null>(null);

    const activePdf = pdfs[currentChapter] ?? pdfs[0];
    const chapterUrl = useMemo(() => {
        const url = new URL(shareUrl);
        if (currentChapter > 0) {
            url.searchParams.set("chapter", `${currentChapter}`);
        }
        return url.toString();
    }, [currentChapter, shareUrl]);

    const changeZoom = useCallback((value: number) => {
        setZoom(clampZoom(value));
    }, []);

    // Keep the address bar in step with the chapter and the view without a
    // full navigation, so the current page can be shared or reloaded.
    useEffect(() => {
        const url = new URL(window.location.href);
        if (currentChapter > 0) {
            url.searchParams.set("chapter", `${currentChapter}`);
        } else {
            url.searchParams.delete("chapter");
        }
        if (fullscreen) {
            url.searchParams.delete("view");
        } else {
            url.searchParams.set("view", "page");
        }
        window.history.replaceState(null, "", url);
    }, [currentChapter, fullscreen]);

    useEffect(() => {
        const onChange = () =>
            setNativeFullscreen(Boolean(document.fullscreenElement));
        document.addEventListener("fullscreenchange", onChange);
        return () => {
            document.removeEventListener("fullscreenchange", onChange);
        };
    }, []);

    // The overlay opens on page load, so lock the page behind it.
    useEffect(() => {
        if (!fullscreen) {
            return;
        }
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                setFullscreen(false);
                setShowShare(false);
            }
        };
        window.addEventListener("keydown", onKeyDown);
        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener("keydown", onKeyDown);
        };
    }, [fullscreen]);

    const minimize = () => {
        if (document.fullscreenElement) {
            void document.exitFullscreen();
        }
        setShowShare(false);
        setFullscreen(false);
    };

    const toggleNativeFullscreen = async () => {
        try {
            if (document.fullscreenElement) {
                await document.exitFullscreen();
            } else {
                await surfaceRef.current?.requestFullscreen();
            }
        } catch {
            // The browser may refuse full screen; the overlay still works.
        }
    };

    const changeChapter = (value: string) => {
        setCurrentChapter(Number(value));
        setZoom(MIN_ZOOM);
    };

    const toolbar = (
        <Toolbar
            title={title}
            chapterTitle={activePdf?.title ?? ""}
            pdfs={pdfs}
            currentChapter={currentChapter}
            activePdf={activePdf}
            shareUrl={chapterUrl}
            media={media}
            shareOpen={showShare}
            muted={muted}
            zoom={zoom}
            fullscreen={fullscreen}
            nativeFullscreen={nativeFullscreen}
            onChangeChapter={changeChapter}
            onClose={minimize}
            onToggleShare={() => setShowShare((open) => !open)}
            onToggleMute={() => setMuted((value) => !value)}
            onZoomIn={() => setZoom((value) => clampZoom(value + ZOOM_STEP))}
            onZoomOut={() => setZoom((value) => clampZoom(value - ZOOM_STEP))}
            onResetZoom={() => setZoom(MIN_ZOOM)}
            onToggleNativeFullscreen={() => void toggleNativeFullscreen()}
            onOpenFullscreen={() => setFullscreen(true)}
        />
    );

    return (
        <div>
            {!fullscreen ? header : null}
            <section
                ref={surfaceRef}
                aria-label={`${title} flipbook`}
                className={
                    fullscreen
                        ? "fixed inset-0 z-[10000] flex h-dvh flex-col bg-nivarana-charcoal text-white"
                        : "relative mt-6 flex h-[75dvh] max-h-[900px] min-h-[420px] flex-col overflow-hidden rounded-xl border border-nivarana-green/20 bg-nivarana-charcoal text-white"
                }
            >
                {toolbar}

                <div className="min-h-0 flex-1">
                    {activePdf ? (
                        <FlipbookViewer
                            key={activePdf.url}
                            pdf={activePdf}
                            muted={muted}
                            zoom={zoom}
                            onZoomChange={changeZoom}
                        />
                    ) : (
                        <div className="flex h-full items-center justify-center px-6 text-center text-sm text-white/70">
                            No PDF is available for this story.
                        </div>
                    )}
                </div>
            </section>
            {!fullscreen ? footer : null}
        </div>
    );
}
