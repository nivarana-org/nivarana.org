"use client";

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
    return (
        <button
            type="button"
            onClick={() => window.print()}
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
