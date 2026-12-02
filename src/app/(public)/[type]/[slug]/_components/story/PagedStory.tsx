import type { Chapter } from "@/data/story";
import Link from "next/link";
import { Button } from "@mui/material";

import type { MediaMetaMap } from "../../_lib/mediaMeta";
import type { PrintLink } from "../../_lib/print";
import ChapterNav from "./ChapterNav";
import ClearChapter from "./ClearChapter";
import PrintButton from "./PrintButton";
import PrintHeader from "./PrintHeader";
import PrintLinks from "./PrintLinks";
import ScrollToTop from "./ScrollToTop";
import StoryChapter from "./StoryChapter";
import StoryFooter from "./StoryFooter";
import StoryFootnotes from "./StoryFootnotes";
import StoryHero from "./StoryHero";
import type { StoryPost } from "./types";
import Citation from "./Citation";
import { buildArticleCslItem } from "../../_lib/citation";

/**
 * The paged layout: a story is read one chapter at a time, behind a full
 * bleed banner. `?chapter=N` shows a single chapter and `?chapter=all` shows
 * the whole story on one page.
 *
 * The author bios and the comments only appear after the last chapter, so a
 * reader reaches the discussion once they have finished the story.
 *
 * A paged story keeps to the width of the screen, the way a photo essay
 * always has: the photographs stay a comfortable size on a wide monitor
 * instead of stretching from edge to edge.
 */
export default function PagedStory({
    data,
    chapters,
    chapter,
    mediaMeta,
    printLinks,
}: {
    data: StoryPost;
    chapters: Chapter[];
    chapter: string;
    mediaMeta: MediaMetaMap;
    printLinks: PrintLink[];
}) {
    const singlePage = chapter === "all";
    const total = chapters.length;

    if (total === 0) {
        return (
            <div className="max-w-(--breakpoint-xl) mx-auto">
                <StoryFooter data={data} />
            </div>
        );
    }

    // A chapter that is not there falls back to the one that is: the last
    // chapter of the story.
    const requested = Number(chapter);
    const page = Number.isInteger(requested)
        ? Math.min(Math.max(requested, 0), total - 1)
        : 0;

    if (singlePage) {
        return (
            <div className="max-w-(--breakpoint-xl) mx-auto">
                <ClearChapter />
                <div className="post post-single">
                    <PrintHeader data={data} mediaMeta={mediaMeta} />
                    <StoryHero data={data} mediaMeta={mediaMeta} />
                    {chapters.map((c, index) => (
                        <StoryChapter
                            key={index}
                            chapter={c}
                            mediaMeta={mediaMeta}
                            bodyClassName="max-w-4xl mx-auto"
                        />
                    ))}
                    <StoryFootnotes data={data} className="max-w-4xl mx-auto" />
                    <Citation
                        item={buildArticleCslItem(data)}
                        template="apa"
                        lang="en-US"
                        className="max-w-4xl mx-auto"
                    />
                    <div className="mt-6 print:hidden">
                        <div className="max-w-4xl mx-auto flex justify-end">
                            <PrintButton />
                        </div>
                    </div>
                    <PrintLinks
                        links={printLinks}
                        className="max-w-4xl mx-auto"
                    />
                </div>
                <StoryFooter data={data} />
            </div>
        );
    }

    if (page === 0) {
        return (
            <div className="max-w-(--breakpoint-xl) mx-auto">
                <ClearChapter />
                <div className="post post-single">
                    <PrintHeader data={data} mediaMeta={mediaMeta} />
                    <StoryHero data={data} mediaMeta={mediaMeta} />
                    <div className="mt-6"></div>
                    <StoryChapter
                        chapter={chapters[0]}
                        mediaMeta={mediaMeta}
                        bodyClassName="max-w-4xl mx-auto"
                    />
                    {total === 1 && (
                        <StoryFootnotes
                            data={data}
                            className="max-w-4xl mx-auto"
                        />
                    )}

                    <div className="max-w-2xl mx-auto text-4xl text-black mt-8 p-2 flex justify-between print:hidden">
                        <Link href={{ query: { chapter: "all" } }}>
                            <Button>View in Single Page</Button>
                        </Link>
                        {total > 1 ? (
                            <Link href={{ query: { chapter: "1" } }}>
                                <Button>Start</Button>
                            </Link>
                        ) : null}
                    </div>
                </div>
                <StoryFooter
                    data={data}
                    showBios={false}
                    showComments={false}
                />
            </div>
        );
    }

    const isLast = page + 1 === total;
    return (
        <div className="max-w-(--breakpoint-xl) mx-auto">
            <ClearChapter />
            <div className="post post-single">
                <PrintHeader data={data} mediaMeta={mediaMeta} />
                <div className="mt-6"></div>
                <ScrollToTop />
                <StoryChapter
                    key={page}
                    chapter={chapters[page]}
                    mediaMeta={mediaMeta}
                    bodyClassName="max-w-4xl mx-auto"
                />
                {isLast && (
                    <StoryFootnotes data={data} className="max-w-4xl mx-auto" />
                )}
                <ChapterNav chapter={page} total={total} />
            </div>
            <StoryFooter data={data} showBios={isLast} showComments={isLast} />
        </div>
    );
}
