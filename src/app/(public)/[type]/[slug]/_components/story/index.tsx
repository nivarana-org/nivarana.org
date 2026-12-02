import {
    FLIPBOOK_LAYOUT,
    PAGED_LAYOUT,
    isPdfChapter,
    resolveLayout,
} from "@/data/story";

import {
    getImageFilenameFromSource,
    imageFilenamesFromHtml,
} from "../../_lib/mediaMeta";
import { preparePrintableStory } from "../../_lib/print";
import { getMediaMetaByFilenames } from "../../queries";
import ContinuousStory from "./ContinuousStory";
import FlipbookStory from "./flipbook/FlipbookStory";
import PagedStory from "./PagedStory";
import type { StoryPost } from "./types";

/**
 * The single entry point for reading a post.
 *
 * Every post is a story made of chapters. A story with one chapter reads as a
 * continuous article, a story with several reads as a paged photo essay.
 */
export default async function Story({
    data,
    chapter = "0",
    view,
}: {
    data: StoryPost;
    chapter?: string;
    view?: string;
}) {
    const chapters = data.contents.chapters;
    const layout = resolveLayout(chapters.length, data.layout);

    if (layout === FLIPBOOK_LAYOUT) {
        const pdfChapters = chapters.filter(isPdfChapter);
        // A flipbook with no usable PDFs falls back to the normal story
        // renderers instead of showing a broken reader.
        if (pdfChapters.length > 0) {
            return (
                <FlipbookStory
                    data={data}
                    chapters={pdfChapters}
                    chapter={chapter}
                    view={view}
                />
            );
        }
    }

    const filenames = new Set<string>();
    const heroFilename = getImageFilenameFromSource(data.image);
    if (heroFilename) {
        filenames.add(heroFilename);
    }
    for (const storyChapter of chapters) {
        const chapterFilename = getImageFilenameFromSource(storyChapter.image);
        if (chapterFilename) {
            filenames.add(chapterFilename);
        }
        for (const filename of imageFilenamesFromHtml(storyChapter.body)) {
            filenames.add(filename);
        }
    }
    const mediaMeta = await getMediaMetaByFilenames([...filenames]);

    /*
        Only a view that already holds the whole story can be printed. A paged
        story is printable on its single-page view, never one chapter at a
        time; a continuous story is always whole. Flipbooks have already
        returned above and are left alone.
    */
    const printable = layout !== PAGED_LAYOUT || chapter === "all";
    const printableStory = printable ? preparePrintableStory(data) : null;
    const storyData = printableStory?.data ?? data;
    const storyChapters = storyData.contents.chapters;
    const printLinks = printableStory?.links ?? [];

    if (layout === PAGED_LAYOUT) {
        return (
            <PagedStory
                data={storyData}
                chapters={storyChapters}
                chapter={chapter}
                mediaMeta={mediaMeta}
                printLinks={printLinks}
            />
        );
    }

    return (
        <ContinuousStory
            data={storyData}
            chapters={storyChapters}
            mediaMeta={mediaMeta}
            printLinks={printLinks}
        />
    );
}
