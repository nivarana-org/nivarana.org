import Image from "next/image";
import Link from "next/link";
import { ViewTransition } from "react";

import { getArticlePublicURL, getImageURLFromFileName } from "@/utils/paths";
import type { Chapter } from "@/data/story";
import Sidebar from "@/app/(public)/_components/sidebar";

import { getMediaMeta, type MediaMetaMap } from "../../_lib/mediaMeta";
import { READING_MEASURE } from "../../_lib/layout";
import type { PrintLink } from "../../_lib/print";
import styles from "./ContinuousStory.module.css";
import PageShare from "../blocks/PageShare";
import ImageCredit from "../shared/ImageCredit";
import AudioPlayer from "./AudioPlayer";
import PrintButton from "./PrintButton";
import PrintHeader from "./PrintHeader";
import PrintLinks from "./PrintLinks";
import ProgressTracker from "./ProgressTracker";
import StoryChapter from "./StoryChapter";
import StoryFooter from "./StoryFooter";
import StoryFootnotes from "./StoryFootnotes";
import StoryMeta from "./StoryMeta";
import type { StoryPost } from "./types";
import Citation from "./Citation";
import { buildArticleCslItem } from "../../_lib/citation";

/**
 * The continuous layout: the whole story is one long read, the way a plain
 * article reads today. A story with a single chapter renders exactly as an
 * article always has.
 */
export default function ContinuousStory({
    data,
    chapters,
    mediaMeta,
    printLinks,
}: {
    data: StoryPost;
    chapters: Chapter[];
    mediaMeta: MediaMetaMap;
    printLinks: PrintLink[];
}) {
    const heroMeta = getMediaMeta(mediaMeta, data.image);

    return (
        <>
            {/*
                The hero. The title block sits on the tan panel and the feature
                image fills the other half. Both halves live in one container
                so the split reads as a single block instead of two pieces
                that happen to touch.
            */}
            <div className="w-full bg-nivarana-white print:hidden">
                <div className=" max-w-7xl mx-auto">
                    <div className="flex flex-col md:flex-row">
                        <div className="flex flex-col justify-end bg-nivarana-white text-nivarana-charcoal md:w-1/2 md:shrink-0">
                            <div className="px-6 py-8 md:px-10 md:py-12 lg:px-12 xl:px-16">
                                <ViewTransition
                                    name={`category-title-${data.category.slug}`}
                                >
                                    <div className="uppercase p-1 text-nivarana-charcoal text-xl font-heading">
                                        <Link
                                            href={`/category/${data.category.slug}`}
                                        >
                                            {data.category.name}
                                        </Link>
                                    </div>
                                </ViewTransition>
                                <ViewTransition
                                    name={`page-title-${data.slug}`}
                                >
                                    <h1 className="text-2xl lg:text-3xl xl:text-4xl font-bold">
                                        {data.title}
                                    </h1>
                                </ViewTransition>
                                <p className="mt-6 text-sm lg:text-xl">
                                    {data.intro}
                                </p>
                            </div>
                        </div>
                        <ViewTransition name={`page-lead-image-${data.slug}`}>
                            <div className="flex w-full flex-col md:w-1/2 md:min-h-110 md:shrink-0 lg:min-h-130 mb-4 md:mb-0">
                                <div className="flex flex-1 items-center justify-center">
                                    <div className="w-full">
                                        <Image
                                            preload={true}
                                            fetchPriority="high"
                                            src={getImageURLFromFileName(
                                                data.image,
                                            )}
                                            alt={
                                                heroMeta?.altText?.trim() ||
                                                "Representative image for " +
                                                    data.title
                                            }
                                            width={2000}
                                            height={1414}
                                            sizes="(max-width: 768px) 100vw, 50vw"
                                            className="h-auto w-full object-contain md:drop-shadow-2xl"
                                        />
                                        <ImageCredit
                                            meta={heroMeta}
                                            variant="below"
                                        />
                                    </div>
                                </div>
                            </div>
                        </ViewTransition>
                    </div>
                </div>
            </div>
            {/*
                The reading area. The share rail follows the reader on the
                left, the byline and the audio version sit directly above the
                text, and everything shares one measure.
            */}
            <div className="mx-auto w-full max-w-7xl mt-5 px-5 md:px-6">
                <div className="flex justify-center gap-8">
                    <aside className="hidden w-12 shrink-0 lg:block pt-250 pb-125 print:hidden">
                        <div
                            className={`sticky top-24 flex flex-col items-center gap-3 ${styles.shareRail}`}
                        >
                            <PageShare
                                url={getArticlePublicURL(data)}
                                media={getImageURLFromFileName(data.image)}
                                style="vertical"
                            ></PageShare>
                        </div>
                    </aside>
                    <article className={`w-full min-w-0 ${READING_MEASURE}`}>
                        <PrintHeader data={data} mediaMeta={mediaMeta} />
                        <header className="mb-8 border-b border-nivarana-green/20 pb-6 print:hidden">
                            <StoryMeta data={data} />
                            <AudioPlayer
                                src={getImageURLFromFileName(
                                    `audio/${data.id}.mp3`,
                                )}
                            />
                        </header>
                        {chapters.map((chapter, index) => (
                            <StoryChapter
                                key={index}
                                chapter={chapter}
                                mediaMeta={mediaMeta}
                                imageVariant="inline"
                                dropCap={false}
                            />
                        ))}
                        <StoryFootnotes data={data} />
                        <div className="mt-4">
                            <Citation
                                item={buildArticleCslItem(data)}
                                template="apa"
                                lang="en-US"
                            />
                            <PrintButton />
                        </div>
                        <PrintLinks links={printLinks} />
                        {/* Side */}
                        <aside className="mt-10 border-t border-nivarana-green/20 pt-6 text-sm leading-relaxed text-nivarana-charcoal/80 print:hidden">
                            Follow Nivarana on{" "}
                            <a
                                className="text-nivarana-blue underline"
                                href="https://whatsapp.com/channel/0029Vb1kL5V9xVJjvHk25V0u"
                            >
                                WhatsApp
                            </a>
                            ,{" "}
                            <a
                                className="text-nivarana-blue underline"
                                href="https://in.linkedin.com/company/nivaranaforindia"
                            >
                                LinkedIn
                            </a>
                            ,{" "}
                            <a
                                className="text-nivarana-blue underline"
                                href="https://www.instagram.com/nivarana_for_india"
                            >
                                Instagram
                            </a>
                            , and{" "}
                            <a
                                className="text-nivarana-blue underline"
                                href="https://twitter.com/Nivarana4India"
                            >
                                X
                            </a>{" "}
                            for updates. Also subscribe on{" "}
                            <a
                                className="text-nivarana-blue underline"
                                href="https://youtube.com/@nivarana4India?feature=shared"
                            >
                                YouTube
                            </a>
                            .
                        </aside>
                    </article>
                </div>
            </div>
            <StoryFooter data={data} />
            <div className="mx-auto w-full max-w-7xl px-5 md:px-6 print:hidden">
                <Sidebar post={data} />
            </div>
            <ProgressTracker></ProgressTracker>
        </>
    );
}
