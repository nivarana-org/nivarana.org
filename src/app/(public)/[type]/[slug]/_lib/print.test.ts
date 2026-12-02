import { describe, expect, test } from "vitest";

import { preparePrintableStory } from "./print";

import type { StoryPost } from "../_components/story/types";

const story = (
    chapterBodies: string[],
    footnotes: string | null = null,
): StoryPost => ({
    id: 1,
    slug: "a-story",
    title: "A story",
    intro: "An introduction",
    image: null,
    contents: {
        chapters: chapterBodies.map((body) => ({
            title: "Chapter",
            body,
            image: null,
        })),
    },
    footnotes,
    created_at: new Date("2026-01-01T00:00:00Z"),
    published_at: new Date("2026-01-01T00:00:00Z"),
    views: 0,
    layout: "paged",
    category: { id: 1, slug: "news", name: "News" },
    tags: [],
    authors: [],
    editors: [],
    comments_count: 0,
});

describe("preparePrintableStory", () => {
    test("numbers links and repeats the first number for the same URL", () => {
        const { data, links } = preparePrintableStory(
            story([
                '<p>See <a href="https://example.com/a">A</a> and <a href="https://example.com/a">A again</a>.</p>',
            ]),
        );

        expect(data.contents.chapters[0].body).toContain(
            '<a href="https://example.com/a">A</a><sup class="print-link-ref">[1]</sup>',
        );
        expect(data.contents.chapters[0].body).toContain(
            '<a href="https://example.com/a">A again</a><sup class="print-link-ref">[1]</sup>',
        );
        expect(links).toEqual([
            {
                number: 1,
                label: "A",
                url: "https://example.com/a",
            },
        ]);
    });

    test("continues numbering across chapters and footnotes", () => {
        const { links } = preparePrintableStory(
            story(
                [
                    '<p><a href="https://example.com/one">One</a></p>',
                    '<p><a href="/two">Two</a></p>',
                ],
                '<p><a href="mailto:editor@example.com">Email us</a></p>',
            ),
        );

        expect(links).toEqual([
            { number: 1, label: "One", url: "https://example.com/one" },
            { number: 2, label: "Two", url: "https://nivarana.org/two" },
            {
                number: 3,
                label: "Email us",
                url: "mailto:editor@example.com",
            },
        ]);
    });

    test("leaves in-page anchors out of the numbered list", () => {
        const { data, links } = preparePrintableStory(
            story(['<p><a href="#note">Jump to note</a></p>']),
        );

        expect(data.contents.chapters[0].body).toBe(
            '<p><a href="#note">Jump to note</a></p>',
        );
        expect(links).toEqual([]);
    });

    test("labels a linked image as an image", () => {
        const { links } = preparePrintableStory(
            story([
                '<p><a href="https://example.com/photo"><img src="photo.jpg" alt=""></a></p>',
            ]),
        );

        expect(links[0].label).toBe("Image");
    });

    test("uses the first label when a URL appears more than once", () => {
        const { links } = preparePrintableStory(
            story([
                '<p><a href="https://example.com/a">First label</a> <a href="https://example.com/a">Second label</a></p>',
            ]),
        );

        expect(links).toHaveLength(1);
        expect(links[0].label).toBe("First label");
    });
});
