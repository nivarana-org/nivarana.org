export type FlipbookPdf = {
    /** The chapter title, or a sensible fallback for an untitled chapter. */
    title: string;
    /** The public URL of the uploaded PDF. */
    url: string;
    /** The stored filename, shown in the "open PDF" link title. */
    filename: string;
};
