import moment from "moment";
import Image from "next/image";

import { getImageURLFromFileName } from "@/utils/paths";

import { getMediaMeta, type MediaMetaMap } from "../../_lib/mediaMeta";
import ImageCredit from "../shared/ImageCredit";

import type { StoryPost } from "./types";

/**
 * The title block of the printable article. It is hidden on screen and shown
 * only on paper, where the full-screen heroes and interactive metadata of the
 * reading view have no place.
 */
export default function PrintHeader({
    data,
    mediaMeta,
}: {
    data: StoryPost;
    mediaMeta: MediaMetaMap;
}) {
    const heroMeta = getMediaMeta(mediaMeta, data.image);

    return (
        <header className="hidden print:mx-auto print:mb-8 print:block print:max-w-4xl print:text-black">
            <p className="text-sm uppercase tracking-wide text-nivarana-charcoal print:text-black">
                {data.category.name}
            </p>
            <h1 className="mt-2 text-3xl font-bold leading-tight text-nivarana-charcoal print:text-black">
                {data.title}
            </h1>
            {data.intro ? (
                <p className="mt-4 text-lg leading-relaxed text-nivarana-charcoal print:text-black">
                    {data.intro}
                </p>
            ) : null}
            <p className="mt-4 text-sm text-nivarana-charcoal print:text-black">
                {data.authors.length > 0 ? (
                    <>
                        By{" "}
                        {data.authors.map((author) => author.name).join(", ")}
                        .{" "}
                    </>
                ) : null}
                <time dateTime={data.created_at.toISOString()}>
                    {moment(data.created_at).format("MMMM DD, YYYY")}
                </time>
            </p>
            {data.image ? (
                <figure className="mt-6">
                    <Image
                        src={getImageURLFromFileName(data.image)}
                        alt={heroMeta?.altText?.trim() || data.title}
                        width={1280}
                        height={900}
                        className="h-auto w-full"
                        loading="eager"
                        decoding="sync"
                    />
                    <ImageCredit meta={heroMeta} variant="below" />
                </figure>
            ) : null}
        </header>
    );
}
