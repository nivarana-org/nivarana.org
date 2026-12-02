import { describe, expect, test } from "vitest";

import {
    CONTINUOUS_LAYOUT,
    FLIPBOOK_LAYOUT,
    PAGED_LAYOUT,
    deriveLayout,
    ensureChapter,
    isPdfChapter,
    isPostLayout,
    resolveLayout,
    serializeStory,
    storyBodyText,
    stripHtml,
} from "./story";

describe("deriveLayout", () => {
    test("a single chapter reads as an article", () => {
        expect(deriveLayout(0)).toBe(CONTINUOUS_LAYOUT);
        expect(deriveLayout(1)).toBe(CONTINUOUS_LAYOUT);
    });

    test("several chapters read as a photo essay", () => {
        expect(deriveLayout(2)).toBe(PAGED_LAYOUT);
        expect(deriveLayout(15)).toBe(PAGED_LAYOUT);
    });
});

describe("resolveLayout", () => {
    test("keeps a stored layout", () => {
        expect(resolveLayout(1, PAGED_LAYOUT)).toBe(PAGED_LAYOUT);
        expect(resolveLayout(7, CONTINUOUS_LAYOUT)).toBe(CONTINUOUS_LAYOUT);
        expect(resolveLayout(1, FLIPBOOK_LAYOUT)).toBe(FLIPBOOK_LAYOUT);
    });

    test("falls back to the derived layout when nothing is stored", () => {
        expect(resolveLayout(1, null)).toBe(CONTINUOUS_LAYOUT);
        expect(resolveLayout(3, null)).toBe(PAGED_LAYOUT);
        expect(resolveLayout(3, undefined)).toBe(PAGED_LAYOUT);
    });

    test("falls back to the derived layout for a value it does not know", () => {
        expect(resolveLayout(3, "gallery" as never)).toBe(PAGED_LAYOUT);
    });
});

describe("isPostLayout", () => {
    test("knows the three layouts", () => {
        expect(isPostLayout(CONTINUOUS_LAYOUT)).toBe(true);
        expect(isPostLayout(PAGED_LAYOUT)).toBe(true);
        expect(isPostLayout(FLIPBOOK_LAYOUT)).toBe(true);
        expect(isPostLayout("article")).toBe(false);
        expect(isPostLayout(null)).toBe(false);
    });
});

describe("isPdfChapter", () => {
    test("only accepts a chapter with a PDF", () => {
        expect(isPdfChapter({ title: "One", body: "" })).toBe(false);
        expect(isPdfChapter({ title: "One", body: "", pdf: "  " })).toBe(false);
        expect(isPdfChapter({ title: "One", body: "", pdf: "book.pdf" })).toBe(
            true,
        );
    });
});

describe("serializeStory", () => {
    test("keeps a chapter's PDF", () => {
        expect(
            JSON.parse(
                serializeStory([{ title: "One", body: "", pdf: "book.pdf" }]),
            ),
        ).toEqual({
            chapters: [
                { title: "One", body: "", image: null, pdf: "book.pdf" },
            ],
        });
    });

    test("does not write an empty PDF field", () => {
        expect(
            JSON.parse(serializeStory([{ title: "One", body: "text" }])),
        ).toEqual({ chapters: [{ title: "One", body: "text", image: null }] });
    });
});

describe("storyBodyText", () => {
    test("joins the plain text of every chapter", () => {
        expect(
            storyBodyText([
                { title: "One", body: "<p>First</p>" },
                { title: "Two", body: "<p>Second</p>" },
            ]),
        ).toBe("First Second");
    });

    test("skips chapters without a body", () => {
        expect(
            storyBodyText([
                { title: "One", body: "" },
                { title: "Two", body: "<p>Second</p>" },
            ]),
        ).toBe("Second");
    });

    test("uses the title of a PDF chapter that has no body", () => {
        expect(
            storyBodyText([
                { title: "Annual Report", body: "", pdf: "report.pdf" },
                { title: "Two", body: "<p>Second</p>" },
            ]),
        ).toBe("Annual Report Second");
    });
});

describe("stripHtml", () => {
    test("removes the tags and collapses the whitespace", () => {
        expect(stripHtml("<p>Hello <b>world</b></p>")).toBe("Hello world");
        expect(stripHtml("<p>a</p>\n<p>b</p>")).toBe("a b");
        expect(stripHtml("a&nbsp;b")).toBe("a b");
    });

    test("leaves plain text alone", () => {
        expect(stripHtml("Just words")).toBe("Just words");
    });
});

describe("ensureChapter", () => {
    test("keeps the chapters it is given", () => {
        const chapters = [{ title: "One", body: "<p>First</p>" }];
        expect(ensureChapter(chapters)).toBe(chapters);
    });

    test("gives an empty story one empty chapter", () => {
        expect(ensureChapter([])).toEqual([
            { title: "", body: "", image: null },
        ]);
    });
});
