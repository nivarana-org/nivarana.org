"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import type { ReactNode } from "react";

import PageShare from "../../blocks/PageShare";
import type { FlipbookPdf } from "./types";

const FlipbookViewer = dynamic(() => import("./FlipbookViewer"), {
    ssr: false,
    loading: () => (
        <div className="flex h-full items-center justify-center text-sm text-white/70">
            Loading the flipbook…
        </div>
    ),
});

const barButton =
    "inline-flex h-9 items-center justify-center rounded-full px-3 text-sm font-medium text-white transition-colors hover:bg-white/15";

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
    const surfaceRef = useRef<HTMLElement | null>(null);

    const activePdf = pdfs[currentChapter] ?? pdfs[0];
    const chapterUrl = useMemo(() => {
        const url = new URL(shareUrl);
        if (currentChapter > 0) {
            url.searchParams.set("chapter", `${currentChapter}`);
        }
        return url.toString();
    }, [currentChapter, shareUrl]);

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
    };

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
                <div
                    className={
                        fullscreen
                            ? "relative flex shrink-0 flex-wrap items-center gap-2 border-b border-white/10 px-2 py-2 sm:px-4"
                            : "hidden"
                    }
                >
                    <button
                        type="button"
                        className={barButton}
                        onClick={minimize}
                        aria-label="Close full screen"
                    >
                        ✕ <span className="ml-1 hidden sm:inline">Close</span>
                    </button>
                    <p className="min-w-0 grow truncate text-sm font-medium sm:text-base">
                        {title}
                        {activePdf && pdfs.length > 1
                            ? ` — ${activePdf.title}`
                            : ""}
                    </p>
                    {pdfs.length > 1 ? (
                        <label className="flex items-center gap-2 text-xs text-white/80">
                            <span className="hidden sm:inline">Chapter</span>
                            <select
                                value={currentChapter}
                                onChange={(event) =>
                                    changeChapter(event.target.value)
                                }
                                className="max-w-44 rounded border border-white/20 bg-nivarana-charcoal px-2 py-1 text-sm text-white"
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
                        className={barButton}
                        onClick={() => setShowShare((open) => !open)}
                    >
                        Share
                    </button>
                    {activePdf ? (
                        <a
                            className={barButton}
                            href={activePdf.url}
                            target="_blank"
                            rel="noreferrer"
                        >
                            PDF
                        </a>
                    ) : null}
                    <button
                        type="button"
                        className={barButton}
                        onClick={() => void toggleNativeFullscreen()}
                    >
                        {nativeFullscreen
                            ? "Exit browser full screen"
                            : "Full screen"}
                    </button>
                </div>

                <div
                    className={
                        fullscreen
                            ? "hidden"
                            : "flex shrink-0 flex-wrap items-center gap-2 border-b border-white/10 px-3 py-2"
                    }
                >
                    <p className="min-w-0 grow truncate text-sm font-medium">
                        {activePdf?.title || title}
                    </p>
                    {pdfs.length > 1 ? (
                        <select
                            value={currentChapter}
                            onChange={(event) =>
                                changeChapter(event.target.value)
                            }
                            className="max-w-44 rounded border border-white/20 bg-nivarana-charcoal px-2 py-1 text-sm text-white"
                            aria-label="Chapter"
                        >
                            {pdfs.map((pdf, index) => (
                                <option key={pdf.url} value={index}>
                                    {pdf.title}
                                </option>
                            ))}
                        </select>
                    ) : null}
                    <button
                        type="button"
                        className={barButton}
                        onClick={() => setShowShare((open) => !open)}
                    >
                        Share
                    </button>
                    {activePdf ? (
                        <a
                            className={barButton}
                            href={activePdf.url}
                            target="_blank"
                            rel="noreferrer"
                        >
                            PDF
                        </a>
                    ) : null}
                    <button
                        type="button"
                        className={barButton}
                        onClick={() => setFullscreen(true)}
                    >
                        Open full screen
                    </button>
                </div>

                {showShare ? (
                    <div className="absolute top-14 right-3 z-20 max-w-[calc(100vw-1.5rem)] rounded-xl bg-white p-2 text-nivarana-charcoal shadow-2xl">
                        <PageShare
                            url={chapterUrl}
                            media={media}
                            style="horizontal"
                        />
                    </div>
                ) : null}

                <div className="min-h-0 flex-1">
                    {activePdf ? (
                        <FlipbookViewer key={activePdf.url} pdf={activePdf} />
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
