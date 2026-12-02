import { getArticlePublicURL } from "@/utils/paths";

import type { StoryPost } from "../_components/story/types";

/** One link footnoted in the printable article. */
export type PrintLink = {
    /** The number printed in the superscript and in the list at the end. */
    number: number;
    /** The link text, or "Image" for a linked image. */
    label: string;
    /** The absolute URL, so it still makes sense on paper. */
    url: string;
};

export type PrintableStory = {
    /** The story with print markers added to its bodies and footnotes. */
    data: StoryPost;
    links: PrintLink[];
};

type LinkIndex = {
    numberByUrl: Map<string, number>;
    links: PrintLink[];
};

const decodeEntities = (value: string): string =>
    value
        .replace(/&amp;/gi, "&")
        .replace(/&quot;/gi, '"')
        .replace(/&#0*39;/g, "'")
        .replace(/&#x27;/gi, "'")
        .replace(/&lt;/gi, "<")
        .replace(/&gt;/gi, ">");

const textFromHtml = (html: string): string =>
    decodeEntities(
        html
            .replace(/<[^>]*>/g, " ")
            .replace(/\s+/g, " ")
            .trim(),
    );

const isLinkedImage = (html: string): boolean => /<img\b/i.test(html);

/**
 * A URL printed on paper has to stand on its own. Relative links are resolved
 * against the article, the same way a browser resolves them.
 */
const absoluteUrl = (raw: string, baseUrl: string): string => {
    const url = decodeEntities(raw.trim());
    if (!url) return "";
    if (url.startsWith("#")) return url;
    try {
        return new URL(url, baseUrl).toString();
    } catch {
        return url;
    }
};

const LINK_PATTERN =
    /<a\b([^>]*)\bhref\s*=\s*(["'])(.*?)\2([^>]*)>([\s\S]*?)<\/a>/gi;

/**
 * Add a numbered superscript after every link and collect its URL. A URL that
 * appears more than once keeps its first number, matching the way the printed
 * list reads.
 */
const numberLinks = (html: string, index: LinkIndex, baseUrl: string): string =>
    html.replace(
        LINK_PATTERN,
        (
            match,
            _before: string,
            _quote: string,
            href: string,
            _after,
            inner,
        ) => {
            const url = absoluteUrl(href, baseUrl);

            // In-page anchors are already covered by the document in hand.
            if (!url || url.startsWith("#")) {
                return match;
            }

            let number = index.numberByUrl.get(url);
            if (number === undefined) {
                number = index.links.length + 1;
                index.numberByUrl.set(url, number);
                index.links.push({
                    number,
                    label: isLinkedImage(inner) ? "Image" : textFromHtml(inner),
                    url,
                });
            }

            return `${match}<sup class="print-link-ref">[${number}]</sup>`;
        },
    );

/**
 * Prepare a story for printing: every link in the chapters and footnotes is
 * numbered, and the URLs are returned for the list printed at the end.
 *
 * The markers and the list are hidden on screen by CSS. Only the printable
 * renderers call this, so a flipbook is left exactly as it is.
 */
export const preparePrintableStory = (data: StoryPost): PrintableStory => {
    const index: LinkIndex = {
        numberByUrl: new Map(),
        links: [],
    };
    const baseUrl = getArticlePublicURL(data);

    const chapters = data.contents.chapters.map((chapter) => ({
        ...chapter,
        body: numberLinks(chapter.body, index, baseUrl),
    }));

    const footnotes = data.footnotes
        ? numberLinks(data.footnotes, index, baseUrl)
        : data.footnotes;

    return {
        data: {
            ...data,
            contents: {
                ...data.contents,
                chapters,
            },
            footnotes,
        },
        links: index.links,
    };
};
