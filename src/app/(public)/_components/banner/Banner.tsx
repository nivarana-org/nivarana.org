"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { getArticleSlug, getImageURLFromFileName } from "@/utils/paths";

type BannerPost = {
    id: number;
    title: string;
    slug: string;
    image: string | null;
    intro: string | null;
    published_at: string | Date | null;
    category: { slug: string; name: string };
    authors: Array<{ id?: number; slug: string; name: string }>;
};

type BannerPayload =
    | { type: "none"; date: string | null }
    | {
          type: "youtube";
          date: string | null;
          heading: string;
          contentHead: string;
          contentFoot: string;
          youtubeId: string;
          live: string | null;
      }
    | {
          type: "featured_post";
          date: string | null;
          heading: string;
          contentHead: string;
          contentFoot: string;
          post: BannerPost | null;
      };

const POLL_INTERVAL = 60_000;
const LS_KEY = "bannerMinimized";

function isRenderableBanner(
    banner: BannerPayload | null,
): banner is Exclude<BannerPayload, { type: "none" }> {
    if (!banner || banner.type === "none") return false;
    if (banner.type === "youtube") return Boolean(banner.youtubeId);
    if (banner.type === "featured_post") return Boolean(banner.post);
    return false;
}

function getMinimizeLabel(banner: Exclude<BannerPayload, { type: "none" }>) {
    if (banner.heading) return banner.heading;
    return banner.type === "youtube" ? "Watch live" : "Read featured";
}

export default function Banner() {
    const [banner, setBanner] = useState<BannerPayload | null>(null);
    const [storedDate] = useState(() => {
        if (typeof window === "undefined") return null;
        return localStorage.getItem(LS_KEY);
    });
    const [userMinimized, setUserMinimized] = useState<boolean | null>(null);

    const minimized = userMinimized ?? computeMinimized(banner, storedDate);

    useEffect(() => {
        let active = true;

        const fetchBanner = async () => {
            try {
                const response = await fetch("/api/banner", {
                    cache: "no-store",
                });
                if (!response.ok) return;
                const data = (await response.json()) as BannerPayload;
                if (active) setBanner(data);
            } catch (err) {
                console.error(err);
            }
        };

        fetchBanner();

        if (minimized !== false)
            return () => {
                active = false;
            };

        const interval = setInterval(fetchBanner, POLL_INTERVAL);

        return () => {
            active = false;
            clearInterval(interval);
        };
    }, [minimized]);

    if (!isRenderableBanner(banner) || minimized === null) return null;

    const heading = banner.heading ?? "";
    const contentHead = banner.contentHead ?? "";
    const contentFoot = banner.contentFoot ?? "";

    if (minimized) {
        return (
            <button
                type="button"
                onClick={() => {
                    localStorage.removeItem(LS_KEY);
                    setUserMinimized(false);
                }}
                className="fixed bottom-4 left-4 z-9999 rounded-full bg-nivarana-blue px-5 py-3 text-sm font-medium text-white shadow-lg hover:opacity-90 print:hidden"
            >
                {getMinimizeLabel(banner)}
            </button>
        );
    }

    return (
        <div className="fixed inset-0 z-9999 flex items-center justify-center bg-black/60 p-4 print:hidden">
            <div className="relative max-h-full w-full max-w-3xl overflow-y-auto rounded-lg bg-white p-6 shadow-2xl">
                <button
                    type="button"
                    onClick={() => {
                        const today = new Date().toISOString().split("T")[0];
                        localStorage.setItem(LS_KEY, today);
                        setUserMinimized(true);
                    }}
                    aria-label="Minimize"
                    className="absolute right-3 top-3 rounded-full p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-900"
                >
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="24"
                        height="24"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <line x1="5" y1="12" x2="19" y2="12"></line>
                    </svg>
                </button>

                {heading && (
                    <h2 className="mb-4 pr-8 text-2xl font-bold">{heading}</h2>
                )}

                {contentHead && (
                    <div
                        className="mb-4 max-w-none"
                        dangerouslySetInnerHTML={{ __html: contentHead }}
                    />
                )}

                {banner.type === "youtube" ? (
                    <div className="relative w-full overflow-hidden rounded-md pt-[56.25%]">
                        <iframe
                            className="absolute inset-0 h-full w-full"
                            src={`https://www.youtube.com/embed/${banner.youtubeId}?autoplay=1&mute=1`}
                            title={heading || "Live video"}
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                            allowFullScreen
                        />
                    </div>
                ) : banner.post ? (
                    <FeaturedPostBanner post={banner.post} />
                ) : null}

                {contentFoot && (
                    <div
                        className="mt-4 max-w-none"
                        dangerouslySetInnerHTML={{ __html: contentFoot }}
                    />
                )}
            </div>
        </div>
    );
}

function FeaturedPostBanner({ post }: { post: BannerPost }) {
    const href = getArticleSlug({
        category: post.category,
        slug: post.slug,
    });

    return (
        <div className="overflow-hidden rounded-md border bg-gray-50">
            <div className="grid grid-cols-1 md:grid-cols-2">
                {post.image ? (
                    <Link href={href} className="block">
                        <div className="relative min-h-56 h-full w-full">
                            <Image
                                src={getImageURLFromFileName(post.image)}
                                alt={post.title}
                                fill
                                sizes="(max-width: 768px) 100vw, 50vw"
                                className="object-cover"
                            />
                        </div>
                    </Link>
                ) : null}
                <div className="p-5">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-gray-500">
                        Featured post
                    </p>
                    <Link href={href} className="block">
                        <h3 className="text-2xl font-bold leading-tight text-gray-900 hover:underline">
                            {post.title}
                        </h3>
                    </Link>
                    {post.intro && (
                        <p className="mt-3 text-sm leading-relaxed text-gray-700">
                            {post.intro}
                        </p>
                    )}
                    {post.authors?.length > 0 && (
                        <p className="mt-3 text-xs text-gray-600">
                            By {post.authors.map((a) => a.name).join(", ")}
                        </p>
                    )}
                    <div className="mt-5">
                        <Link
                            href={href}
                            className="inline-flex items-center rounded-md bg-gray-900 px-4 py-2 text-sm font-semibold text-white hover:bg-black"
                        >
                            Read post
                            <span aria-hidden="true" className="ml-2">
                                →
                            </span>
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}

function computeMinimized(
    banner: BannerPayload | null,
    storedDate: string | null,
): boolean | null {
    if (!banner) return null;
    if (!isRenderableBanner(banner)) return null;
    const bannerDate = banner.date ?? null;
    if (!bannerDate || !storedDate || storedDate < bannerDate) return false;
    return true;
}
