"use client";

import { useEffect } from "react";

const ensureImagesReadyForPrint = async () => {
    const images = Array.from(document.images);

    await Promise.all(
        images.map(async (img) => {
            img.loading = "eager";
            img.decoding = "sync";

            if (img.complete && img.naturalWidth > 0) {
                return;
            }

            if (typeof img.decode === "function") {
                try {
                    await img.decode();
                    return;
                } catch {
                    // Fall back to load/error events below.
                }
            }

            await new Promise<void>((resolve) => {
                const done = () => {
                    window.clearTimeout(timeout);
                    resolve();
                };
                const timeout = window.setTimeout(done, 3000);
                img.addEventListener("load", done, { once: true });
                img.addEventListener("error", done, { once: true });
            });
        }),
    );
};

/**
 * Opens the browser's print dialog. Saving as a PDF is one of the destinations
 * every browser's print dialog offers, so a separate PDF generator is not
 * needed.
 *
 * The button itself is never printed.
 */
export default function PrintButton({
    className = "",
}: {
    className?: string;
}) {
    useEffect(() => {
        const onBeforePrint = () => {
            void ensureImagesReadyForPrint();
        };

        window.addEventListener("beforeprint", onBeforePrint);
        return () => window.removeEventListener("beforeprint", onBeforePrint);
    }, []);

    const handlePrint = async () => {
        await ensureImagesReadyForPrint();
        window.print();
    };

    return (
        <button
            type="button"
            onClick={() => void handlePrint()}
            className={`print:hidden inline-flex items-center gap-2 rounded-md border border-nivarana-green/50 px-4 py-2 font-heading text-sm uppercase tracking-wide text-nivarana-charcoal transition-colors hover:bg-nivarana-green hover:text-white ${className}`.trim()}
        >
            <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4"
            >
                <path d="M6 9V3h12v6" />
                <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                <rect width="12" height="8" x="6" y="14" />
            </svg>
            Print / Save as PDF
        </button>
    );
}
