import Image from "next/image";
import { getImageURLFromFileName } from "@/utils/paths";

import { getMediaMeta, type MediaMetaMap } from "../../_lib/mediaMeta";
import ImageCredit from "../shared/ImageCredit";
import StoryMeta from "./StoryMeta";
import type { StoryPost } from "./types";

/**
 * The full bleed banner that opens a paged story. It carries the same
 * information as the header of a continuous story, just arranged differently.
 */
export default function StoryHero({
    data,
    mediaMeta,
}: {
    data: StoryPost;
    mediaMeta: MediaMetaMap;
}) {
    const heroMeta = getMediaMeta(mediaMeta, data.image);

    return (
        <div className="h-dvh relative isolate flex flex-col justify-end overflow-hidden rounded-2xl px-8 pb-80 pt-80 mx-auto mt-24 print:hidden">
            <Image
                src={getImageURLFromFileName(data.image)}
                alt={heroMeta?.altText?.trim() || data.title}
                width={1280}
                height={900}
                className="h-full w-full md:max-h-dvh my-auto absolute inset-0 object-cover"
            />
            <div className="absolute inset-0 bg-linear-to-t from-gray-900 via-gray-900/40"></div>
            <ImageCredit meta={heroMeta} />
            <h3 className="z-10 mt-3 text-3xl font-bold text-white">
                {data.title}
            </h3>
            <div className="z-10 gap-y-1 overflow-hidden text-sm leading-6 text-gray-300">
                {data.intro}
            </div>
            <div className="z-10 flex space-x-4 p-2 text-xl font-bold text-white">
                <StoryMeta data={data} variant="overlay" />
            </div>
        </div>
    );
}
