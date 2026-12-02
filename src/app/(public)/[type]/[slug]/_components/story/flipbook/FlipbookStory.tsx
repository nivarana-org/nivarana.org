import Link from "next/link";

import type { Chapter } from "@/data/story";
import { getArticlePublicURL, getImageURLFromFileName } from "@/utils/paths";
import Sidebar from "@/app/(public)/_components/sidebar";

import { READING_MEASURE } from "../../../_lib/layout";
import StoryFooter from "../StoryFooter";
import StoryFootnotes from "../StoryFootnotes";
import StoryMeta from "../StoryMeta";
import type { StoryPost } from "../types";
import FlipbookExperience from "./FlipbookExperience";
import type { FlipbookPdf } from "./types";

type PdfChapter = Chapter & { pdf: string };

/**
 * The flipbook layout: each chapter is a PDF, read in a page-turning viewer.
 *
 * The viewer opens full screen on arrival. Minimising it reveals the story
 * header, the inline reader, the footnotes, the author bios and the comments.
 */
export default function FlipbookStory({
    data,
    chapters,
    chapter,
    view,
}: {
    data: StoryPost;
    chapters: PdfChapter[];
    chapter: string;
    view?: string;
}) {
    const pdfs: FlipbookPdf[] = chapters.map((storyChapter, index) => ({
        title: storyChapter.title.trim() || `Chapter ${index + 1}`,
        url: getImageURLFromFileName(storyChapter.pdf),
        filename: storyChapter.pdf,
    }));

    const requested = Number(chapter);
    const initialChapter = Number.isInteger(requested)
        ? Math.min(Math.max(requested, 0), Math.max(pdfs.length - 1, 0))
        : 0;

    const shareUrl = getArticlePublicURL({
        slug: data.slug,
        category: data.category,
    });

    const header = (
        <header className="mx-auto w-full max-w-7xl px-5 pt-8 md:px-6">
            <div className={`mx-auto w-full ${READING_MEASURE}`}>
                <div className="p-1 text-xl font-heading uppercase text-nivarana-charcoal">
                    <Link href={`/category/${data.category.slug}`}>
                        {data.category.name}
                    </Link>
                </div>
                <h1 className="text-2xl font-bold text-nivarana-charcoal lg:text-4xl">
                    {data.title}
                </h1>
                {data.intro ? (
                    <p className="mt-4 text-sm leading-relaxed text-nivarana-charcoal/80 lg:text-lg">
                        {data.intro}
                    </p>
                ) : null}
                <div className="mt-6 border-b border-nivarana-green/20 pb-6">
                    <StoryMeta data={data} />
                </div>
            </div>
        </header>
    );

    const footer = (
        <>
            <div className="mx-auto w-full max-w-7xl px-5 md:px-6">
                <div className={`mx-auto w-full ${READING_MEASURE}`}>
                    <StoryFootnotes data={data} />
                </div>
            </div>
            <StoryFooter data={data} />
            <div className="mx-auto w-full max-w-7xl px-5 md:px-6">
                <Sidebar post={data} />
            </div>
        </>
    );

    return (
        <FlipbookExperience
            pdfs={pdfs}
            title={data.title}
            initialChapter={initialChapter}
            initialFullscreen={view !== "page"}
            shareUrl={shareUrl}
            media={getImageURLFromFileName(data.image)}
            header={header}
            footer={footer}
        />
    );
}
