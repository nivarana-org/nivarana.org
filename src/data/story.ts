/**
 * The unified content model.
 *
 * Every post on Nivarana — a plain article or a photo essay — stores its body
 * in `blogs.contents` as a single JSON document:
 *
 *     { "chapters": [ { "title": "...", "body": "<p>…</p>", "image": "x.png" } ] }
 *
 * An article is simply a story with exactly one chapter. The reader decides
 * how to arrange the chapters based on the post's layout, so there is only ever
 * one parser, one serialiser and one body renderer.
 */

export type Chapter = {
    title: string;
    body: string;
    image?: string | null;
    /**
     * The uploaded PDF for this chapter. A flipbook chapter is read from its
     * PDF instead of its rich-text body.
     */
    pdf?: string | null;
};

export type Story = {
    chapters: Chapter[];
};

/** How the chapters of a story are arranged on the page. */
export type PostLayout = "continuous" | "paged" | "flipbook";

export const CONTINUOUS_LAYOUT: PostLayout = "continuous";
export const PAGED_LAYOUT: PostLayout = "paged";
export const FLIPBOOK_LAYOUT: PostLayout = "flipbook";

export const POST_LAYOUTS: PostLayout[] = [
    CONTINUOUS_LAYOUT,
    PAGED_LAYOUT,
    FLIPBOOK_LAYOUT,
];

export const isPostLayout = (value: unknown): value is PostLayout =>
    POST_LAYOUTS.includes(value as PostLayout);

/** A chapter that actually has a PDF, which is what a flipbook can show. */
export const isPdfChapter = (
    chapter: Chapter,
): chapter is Chapter & { pdf: string } =>
    typeof chapter.pdf === "string" && chapter.pdf.trim().length > 0;

const normalizeChapter = (raw: unknown): Chapter => {
    if (typeof raw !== "object" || raw === null) {
        return { title: "", body: "", image: null };
    }
    const chapter = raw as Record<string, unknown>;
    const pdf =
        typeof chapter.pdf === "string" && chapter.pdf.length > 0
            ? chapter.pdf
            : null;
    return {
        title: typeof chapter.title === "string" ? chapter.title : "",
        body: typeof chapter.body === "string" ? chapter.body : "",
        image:
            typeof chapter.image === "string" && chapter.image.length > 0
                ? chapter.image
                : null,
        ...(pdf ? { pdf } : {}),
    };
};

const parseJson = (value: string): unknown => {
    try {
        return JSON.parse(value);
    } catch {
        return undefined;
    }
};

/** The canonical on-disk representation of a story. */
export const serializeStory = (chapters: Chapter[]): string =>
    JSON.stringify({ chapters: chapters.map(normalizeChapter) });

/**
 * The plain-text body of a story, used to populate the denormalised
 * `blogs.body_text` column that the fulltext index searches.
 *
 * A flipbook chapter has no rich text, so its title is used instead: enough to
 * let readers find the story by the name of the document.
 */
export const storyBodyText = (chapters: Chapter[]): string =>
    chapters
        .map((chapter) => {
            const text = stripHtml(chapter.body);
            if (text.length > 0) {
                return text;
            }
            return chapter.pdf ? chapter.title.trim() : "";
        })
        .filter((text) => text.length > 0)
        .join(" ");

export const stripHtml = (html: string): string =>
    html
        .replace(/<[^>]*>/g, " ")
        .replace(/&nbsp;/gi, " ")
        .replace(/\s+/g, " ")
        .trim();

/**
 * The layout a story gets when its author has not chosen one: a single
 * chapter reads as a continuous article, several chapters read as a paged
 * photo essay.
 */
export const deriveLayout = (chapterCount: number): PostLayout =>
    chapterCount > 1 ? PAGED_LAYOUT : CONTINUOUS_LAYOUT;

/**
 * The layout a story is actually rendered with. A story that has no stored
 * layout yet falls back to the derived one.
 */
export const resolveLayout = (
    chapterCount: number,
    layout?: PostLayout | null,
): PostLayout => (isPostLayout(layout) ? layout : deriveLayout(chapterCount));

/** A story with no chapters is still an article waiting to be written. */
export const ensureChapter = (chapters: Chapter[]): Chapter[] =>
    chapters.length > 0 ? chapters : [normalizeChapter({})];
