"use client";

import { useMemo, useState, useTransition } from "react";
import { saveSettingsAction } from "../actions";

type PostOption = {
    id: number;
    title: string | null;
    slug: string | null;
    category: { name: string; slug: string } | null;
    created_at: Date | string;
    status?: string | null;
};

type SettingRow = { key: string; value: string | null };

type BannerType = "none" | "youtube" | "featured_post";

type StorePoster = {
    id: string;
    title: string;
    description: string;
    imagePaths: string[];
    sizes: string[];
    [key: string]: unknown;
};

const today = () => new Date().toISOString().split("T")[0];

function normalizeBannerType(value: string | null | undefined): BannerType {
    if (value === "youtube" || value === "featured_post" || value === "none") {
        return value;
    }
    return "none";
}

function inferBannerType(settings: Record<string, string | null>): BannerType {
    const explicit = normalizeBannerType(settings["banner.type"]);
    if (settings["banner.type"]) return explicit;
    // Back-compat: if a live value exists, treat as youtube.
    if (settings["banner.live"]) return "youtube";
    return "none";
}

function asString(value: unknown, fallback = ""): string {
    return typeof value === "string" ? value : fallback;
}

function asStringArray(value: unknown): string[] {
    if (!Array.isArray(value)) return [];
    return value.filter((v): v is string => typeof v === "string");
}

function parseStorePosters(raw: string | null): StorePoster[] {
    if (!raw) return [];
    try {
        const parsed = JSON.parse(raw) as unknown;
        if (!Array.isArray(parsed)) return [];
        return parsed.map((item, index) => {
            const obj =
                item && typeof item === "object"
                    ? (item as Record<string, unknown>)
                    : {};
            return {
                ...obj,
                id: asString(obj.id, `poster-${index + 1}`),
                title: asString(obj.title),
                description: asString(obj.description),
                imagePaths: asStringArray(obj.imagePaths),
                sizes: asStringArray(obj.sizes),
            };
        });
    } catch {
        return [];
    }
}

function emptyPoster(index: number): StorePoster {
    return {
        id: `poster-${index + 1}`,
        title: "",
        description: "",
        imagePaths: [""],
        sizes: ["A4"],
    };
}

export default function SettingsEditor({
    settings,
    posts,
    otherSettings,
}: {
    settings: Record<string, string | null>;
    posts: PostOption[];
    otherSettings: SettingRow[];
}) {
    const [isPending, startTransition] = useTransition();
    const [message, setMessage] = useState<{
        type: "success" | "error";
        text: string;
    } | null>(null);

    const [featured, setFeatured] = useState(settings["featured"] ?? "");
    const [bannerType, setBannerType] = useState<BannerType>(
        inferBannerType(settings),
    );
    const [bannerLive, setBannerLive] = useState(settings["banner.live"] ?? "");
    const [bannerPostId, setBannerPostId] = useState(
        settings["banner.post_id"] ?? "",
    );
    const [bannerHeading, setBannerHeading] = useState(
        settings["banner.heading"] ?? "",
    );
    const [bannerHead, setBannerHead] = useState(
        settings["banner.content.head"] ?? "",
    );
    const [bannerFoot, setBannerFoot] = useState(
        settings["banner.content.foot"] ?? "",
    );
    const [bannerDate, setBannerDate] = useState(settings["banner.date"] ?? "");

    const [storeEnabled, setStoreEnabled] = useState(
        settings["store.enabled"] === "1" ||
            settings["store.enabled"] === "true",
    );
    const [storeRazorpayUrl, setStoreRazorpayUrl] = useState(
        settings["store.razorpay_url"] ?? "",
    );
    const [storePosters, setStorePosters] = useState<StorePoster[]>(() =>
        parseStorePosters(settings["store.posters"]),
    );

    const postOptions = useMemo(
        () =>
            [...posts].sort((a, b) => {
                const ad = new Date(a.created_at).getTime();
                const bd = new Date(b.created_at).getTime();
                return bd - ad;
            }),
        [posts],
    );

    const updatePoster = (index: number, patch: Partial<StorePoster>) => {
        setStorePosters((prev) =>
            prev.map((p, i) => (i === index ? { ...p, ...patch } : p)),
        );
    };

    const updatePosterImagePath = (
        posterIndex: number,
        imageIndex: number,
        value: string,
    ) => {
        setStorePosters((prev) =>
            prev.map((p, i) => {
                if (i !== posterIndex) return p;
                const imagePaths = [...p.imagePaths];
                imagePaths[imageIndex] = value;
                return { ...p, imagePaths };
            }),
        );
    };

    const addPosterImagePath = (posterIndex: number) => {
        setStorePosters((prev) =>
            prev.map((p, i) =>
                i === posterIndex
                    ? { ...p, imagePaths: [...p.imagePaths, ""] }
                    : p,
            ),
        );
    };

    const removePosterImagePath = (posterIndex: number, imageIndex: number) => {
        setStorePosters((prev) =>
            prev.map((p, i) => {
                if (i !== posterIndex) return p;
                const next = p.imagePaths.filter((_, j) => j !== imageIndex);
                return { ...p, imagePaths: next.length > 0 ? next : [""] };
            }),
        );
    };

    const movePoster = (index: number, direction: -1 | 1) => {
        setStorePosters((prev) => {
            const next = [...prev];
            const target = index + direction;
            if (target < 0 || target >= next.length) return prev;
            const [item] = next.splice(index, 1);
            next.splice(target, 0, item);
            return next;
        });
    };

    const removePoster = (index: number) => {
        setStorePosters((prev) => prev.filter((_, i) => i !== index));
    };

    const addPoster = () => {
        setStorePosters((prev) => [...prev, emptyPoster(prev.length)]);
    };

    const onSubmit = (formData: FormData) => {
        setMessage(null);
        // Ensure controlled values are submitted.
        formData.set("featured", featured);
        formData.set("banner.type", bannerType);
        formData.set("banner.live", bannerLive);
        formData.set("banner.post_id", bannerPostId);
        formData.set("banner.heading", bannerHeading);
        formData.set("banner.content.head", bannerHead);
        formData.set("banner.content.foot", bannerFoot);
        formData.set("banner.date", bannerDate);
        formData.set("store.enabled", storeEnabled ? "1" : "0");
        formData.set("store.razorpay_url", storeRazorpayUrl);

        const cleanedPosters = storePosters.map((poster) => ({
            ...poster,
            id: poster.id.trim(),
            title: poster.title.trim(),
            description: poster.description.trim(),
            imagePaths: poster.imagePaths.map((p) => p.trim()).filter(Boolean),
            sizes: poster.sizes.map((s) => s.trim()).filter(Boolean),
        }));
        formData.set("store.posters", JSON.stringify(cleanedPosters));

        startTransition(async () => {
            const result = await saveSettingsAction(formData);
            if (result.status) {
                setMessage({ type: "success", text: "Settings saved." });
            } else {
                setMessage({ type: "error", text: result.message });
            }
        });
    };

    return (
        <form action={onSubmit} className="space-y-8">
            {message && (
                <div
                    className={`rounded border px-4 py-3 text-sm ${
                        message.type === "success"
                            ? "border-green-200 bg-green-50 text-green-800"
                            : "border-red-200 bg-red-50 text-red-800"
                    }`}
                >
                    {message.text}
                </div>
            )}

            <section className="rounded-lg border bg-white p-5 shadow-sm">
                <h2 className="text-xl font-semibold">Featured post</h2>
                <p className="mt-1 text-sm text-gray-600">
                    Shown at the top of the home page. The selected post must be
                    published. Stored as <code>featured</code> (post ID).
                </p>
                <div className="mt-4 max-w-2xl">
                    <label
                        className="mb-1 block text-sm font-medium"
                        htmlFor="featured"
                    >
                        Featured post
                    </label>
                    <select
                        id="featured"
                        name="featured"
                        value={featured}
                        onChange={(e) => setFeatured(e.target.value)}
                        className="w-full rounded border px-3 py-2"
                    >
                        <option value="">None</option>
                        {postOptions.map((post) => (
                            <option key={post.id} value={String(post.id)}>
                                #{post.id} — {post.title || "(untitled)"}{" "}
                                {post.category?.name
                                    ? `(${post.category.name})`
                                    : ""}
                            </option>
                        ))}
                    </select>
                    <p className="mt-2 text-xs text-gray-500">
                        Current value:{" "}
                        <code>{settings["featured"] ?? "null"}</code>
                    </p>
                </div>
            </section>

            <section className="rounded-lg border bg-white p-5 shadow-sm">
                <h2 className="text-xl font-semibold">Banner</h2>
                <p className="mt-1 text-sm text-gray-600">
                    Global site banner (overlay). Supports a YouTube livestream
                    or a featured post. When a user minimizes it, that specific
                    banner is remembered on their device and won&apos;t show
                    again unless the banner changes.
                </p>

                <div className="mt-4 grid gap-4 max-w-3xl">
                    <div>
                        <label
                            className="mb-1 block text-sm font-medium"
                            htmlFor="banner.type"
                        >
                            Banner type
                        </label>
                        <select
                            id="banner.type"
                            name="banner.type"
                            value={bannerType}
                            onChange={(e) =>
                                setBannerType(
                                    normalizeBannerType(e.target.value),
                                )
                            }
                            className="w-full rounded border px-3 py-2"
                        >
                            <option value="none">None (disabled)</option>
                            <option value="youtube">
                                YouTube livestream/video
                            </option>
                            <option value="featured_post">Featured post</option>
                        </select>
                    </div>

                    <div>
                        <label
                            className="mb-1 block text-sm font-medium"
                            htmlFor="banner.heading"
                        >
                            Heading
                        </label>
                        <input
                            id="banner.heading"
                            name="banner.heading"
                            type="text"
                            value={bannerHeading}
                            onChange={(e) => setBannerHeading(e.target.value)}
                            className="w-full rounded border px-3 py-2"
                            placeholder="Banner heading"
                        />
                    </div>

                    {bannerType === "youtube" && (
                        <div>
                            <label
                                className="mb-1 block text-sm font-medium"
                                htmlFor="banner.live"
                            >
                                YouTube URL or ID{" "}
                                <span className="text-red-600">*</span>
                            </label>
                            <input
                                id="banner.live"
                                name="banner.live"
                                type="text"
                                value={bannerLive}
                                onChange={(e) => setBannerLive(e.target.value)}
                                className="w-full rounded border px-3 py-2"
                                placeholder="https://www.youtube.com/watch?v=..."
                            />
                            <p className="mt-1 text-xs text-gray-500">
                                Stored as <code>banner.live</code>. Accepts a
                                YouTube URL or 11-character video ID.
                            </p>
                        </div>
                    )}

                    {bannerType === "featured_post" && (
                        <div>
                            <label
                                className="mb-1 block text-sm font-medium"
                                htmlFor="banner.post_id"
                            >
                                Banner post{" "}
                                <span className="text-red-600">*</span>
                            </label>
                            <select
                                id="banner.post_id"
                                name="banner.post_id"
                                value={bannerPostId}
                                onChange={(e) =>
                                    setBannerPostId(e.target.value)
                                }
                                className="w-full rounded border px-3 py-2"
                            >
                                <option value="">Select a post</option>
                                {postOptions.map((post) => (
                                    <option
                                        key={post.id}
                                        value={String(post.id)}
                                    >
                                        #{post.id} —{" "}
                                        {post.title || "(untitled)"}{" "}
                                        {post.category?.name
                                            ? `(${post.category.name})`
                                            : ""}
                                    </option>
                                ))}
                            </select>
                            <p className="mt-1 text-xs text-gray-500">
                                Stored as <code>banner.post_id</code>. This is
                                independent from the home-page featured post.
                            </p>
                        </div>
                    )}

                    <div>
                        <label
                            className="mb-1 block text-sm font-medium"
                            htmlFor="banner.content.head"
                        >
                            Content above (HTML)
                        </label>
                        <textarea
                            id="banner.content.head"
                            name="banner.content.head"
                            value={bannerHead}
                            onChange={(e) => setBannerHead(e.target.value)}
                            className="w-full rounded border px-3 py-2 font-mono text-sm"
                            rows={5}
                            placeholder="<p>Optional HTML shown above the banner content...</p>"
                        />
                    </div>

                    <div>
                        <label
                            className="mb-1 block text-sm font-medium"
                            htmlFor="banner.content.foot"
                        >
                            Content below (HTML)
                        </label>
                        <textarea
                            id="banner.content.foot"
                            name="banner.content.foot"
                            value={bannerFoot}
                            onChange={(e) => setBannerFoot(e.target.value)}
                            className="w-full rounded border px-3 py-2 font-mono text-sm"
                            rows={5}
                            placeholder="<p>Optional HTML shown below the banner content...</p>"
                        />
                    </div>

                    <div>
                        <label
                            className="mb-1 block text-sm font-medium"
                            htmlFor="banner.date"
                        >
                            Banner version / re-show date (YYYY-MM-DD)
                        </label>
                        <div className="flex gap-2">
                            <input
                                id="banner.date"
                                name="banner.date"
                                type="date"
                                value={bannerDate}
                                onChange={(e) => setBannerDate(e.target.value)}
                                className="w-full rounded border px-3 py-2"
                            />
                            <button
                                type="button"
                                onClick={() => setBannerDate(today())}
                                className="rounded border px-3 py-2 text-sm hover:bg-gray-50"
                            >
                                Today
                            </button>
                        </div>
                        <p className="mt-1 text-xs text-gray-500">
                            Optional. Stored as <code>banner.date</code> for
                            backward compatibility. Changing banner content now
                            also creates a new banner version automatically;
                            bump this date when you want a simple manual
                            &quot;re-show&quot; switch.
                        </p>
                    </div>
                </div>
            </section>

            <section className="rounded-lg border bg-white p-5 shadow-sm">
                <div className="flex items-start justify-between gap-4">
                    <div>
                        <h2 className="text-xl font-semibold">Store</h2>
                        <p className="mt-1 text-sm text-gray-600">
                            Settings used by the public store page. Posters are
                            saved as JSON in <code>store.posters</code>.
                        </p>
                    </div>
                </div>

                <div className="mt-4 grid gap-4 max-w-4xl">
                    <label className="flex items-center gap-2 text-sm font-medium">
                        <input
                            type="checkbox"
                            checked={storeEnabled}
                            onChange={(e) => setStoreEnabled(e.target.checked)}
                        />
                        Store enabled (<code>store.enabled</code>)
                    </label>

                    <div>
                        <label
                            className="mb-1 block text-sm font-medium"
                            htmlFor="store.razorpay_url"
                        >
                            Razorpay URL
                        </label>
                        <input
                            id="store.razorpay_url"
                            name="store.razorpay_url"
                            type="url"
                            value={storeRazorpayUrl}
                            onChange={(e) =>
                                setStoreRazorpayUrl(e.target.value)
                            }
                            className="w-full rounded border px-3 py-2"
                            placeholder="https://..."
                        />
                    </div>

                    <div>
                        <div className="mb-3 flex items-center justify-between gap-3">
                            <div>
                                <h3 className="text-sm font-medium">Posters</h3>
                                <p className="text-xs text-gray-500">
                                    Each poster has an id, title, description,
                                    image paths, and sizes.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={addPoster}
                                className="rounded border px-3 py-2 text-sm hover:bg-gray-50"
                            >
                                Add poster
                            </button>
                        </div>

                        <div className="space-y-4">
                            {storePosters.length === 0 && (
                                <div className="rounded border border-dashed p-4 text-sm text-gray-500">
                                    No posters configured.
                                </div>
                            )}

                            {storePosters.map((poster, index) => (
                                <div
                                    key={`${poster.id}-${index}`}
                                    className="rounded-md border p-4"
                                >
                                    <div className="mb-3 flex items-center justify-between gap-3">
                                        <div className="text-sm font-semibold">
                                            Poster {index + 1}
                                        </div>
                                        <div className="flex gap-2">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    movePoster(index, -1)
                                                }
                                                disabled={index === 0}
                                                className="rounded border px-2 py-1 text-xs hover:bg-gray-50 disabled:opacity-40"
                                            >
                                                Up
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    movePoster(index, 1)
                                                }
                                                disabled={
                                                    index ===
                                                    storePosters.length - 1
                                                }
                                                className="rounded border px-2 py-1 text-xs hover:bg-gray-50 disabled:opacity-40"
                                            >
                                                Down
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    removePoster(index)
                                                }
                                                className="rounded border border-red-200 px-2 py-1 text-xs text-red-700 hover:bg-red-50"
                                            >
                                                Remove
                                            </button>
                                        </div>
                                    </div>

                                    <div className="grid gap-3">
                                        <div>
                                            <label className="mb-1 block text-xs font-medium text-gray-700">
                                                ID
                                            </label>
                                            <input
                                                type="text"
                                                value={poster.id}
                                                onChange={(e) =>
                                                    updatePoster(index, {
                                                        id: e.target.value,
                                                    })
                                                }
                                                className="w-full rounded border px-3 py-2 text-sm"
                                                placeholder="poster-1"
                                            />
                                        </div>
                                        <div>
                                            <label className="mb-1 block text-xs font-medium text-gray-700">
                                                Title
                                            </label>
                                            <input
                                                type="text"
                                                value={poster.title}
                                                onChange={(e) =>
                                                    updatePoster(index, {
                                                        title: e.target.value,
                                                    })
                                                }
                                                className="w-full rounded border px-3 py-2 text-sm"
                                                placeholder="Poster title"
                                            />
                                        </div>
                                        <div>
                                            <label className="mb-1 block text-xs font-medium text-gray-700">
                                                Description
                                            </label>
                                            <textarea
                                                value={poster.description}
                                                onChange={(e) =>
                                                    updatePoster(index, {
                                                        description:
                                                            e.target.value,
                                                    })
                                                }
                                                className="w-full rounded border px-3 py-2 text-sm"
                                                rows={3}
                                                placeholder="Poster description"
                                            />
                                        </div>

                                        <div>
                                            <div className="mb-2 flex items-center justify-between gap-2">
                                                <label className="block text-xs font-medium text-gray-700">
                                                    Image paths
                                                </label>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        addPosterImagePath(
                                                            index,
                                                        )
                                                    }
                                                    className="rounded border px-2 py-1 text-xs hover:bg-gray-50"
                                                >
                                                    Add image
                                                </button>
                                            </div>
                                            <div className="space-y-2">
                                                {poster.imagePaths.map(
                                                    (imagePath, imageIndex) => (
                                                        <div
                                                            key={imageIndex}
                                                            className="flex gap-2"
                                                        >
                                                            <input
                                                                type="text"
                                                                value={
                                                                    imagePath
                                                                }
                                                                onChange={(e) =>
                                                                    updatePosterImagePath(
                                                                        index,
                                                                        imageIndex,
                                                                        e.target
                                                                            .value,
                                                                    )
                                                                }
                                                                className="w-full rounded border px-3 py-2 text-sm"
                                                                placeholder="/images/store/poster.jpg"
                                                            />
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    removePosterImagePath(
                                                                        index,
                                                                        imageIndex,
                                                                    )
                                                                }
                                                                className="rounded border px-2 py-1 text-xs hover:bg-gray-50"
                                                            >
                                                                Remove
                                                            </button>
                                                        </div>
                                                    ),
                                                )}
                                            </div>
                                            <p className="mt-1 text-xs text-gray-500">
                                                Use image paths/filenames as
                                                expected by the store page.
                                            </p>
                                        </div>

                                        <div>
                                            <label className="mb-1 block text-xs font-medium text-gray-700">
                                                Sizes (comma separated)
                                            </label>
                                            <input
                                                type="text"
                                                value={poster.sizes.join(", ")}
                                                onChange={(e) =>
                                                    updatePoster(index, {
                                                        sizes: e.target.value
                                                            .split(",")
                                                            .map((s) =>
                                                                s.trim(),
                                                            )
                                                            .filter(Boolean),
                                                    })
                                                }
                                                className="w-full rounded border px-3 py-2 text-sm"
                                                placeholder="A6, A4, A3"
                                            />
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </section>

            <section className="rounded-lg border bg-white p-5 shadow-sm">
                <h2 className="text-xl font-semibold">
                    Present settings (all keys)
                </h2>
                <p className="mt-1 text-sm text-gray-600">
                    Current values for known settings and any other keys found
                    in the table.
                </p>
                <div className="mt-4 overflow-x-auto">
                    <table className="min-w-full border text-sm">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="border px-3 py-2 text-left">
                                    Key
                                </th>
                                <th className="border px-3 py-2 text-left">
                                    Value
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {[
                                "featured",
                                "banner.type",
                                "banner.live",
                                "banner.post_id",
                                "banner.heading",
                                "banner.content.head",
                                "banner.content.foot",
                                "banner.date",
                                "store.enabled",
                                "store.razorpay_url",
                                "store.posters",
                            ].map((key) => (
                                <tr key={key}>
                                    <td className="border px-3 py-2 font-mono">
                                        {key}
                                    </td>
                                    <td className="border px-3 py-2 font-mono whitespace-pre-wrap break-all">
                                        {settings[key] ?? (
                                            <span className="text-gray-400">
                                                null
                                            </span>
                                        )}
                                    </td>
                                </tr>
                            ))}
                            {otherSettings.map((row) => (
                                <tr key={row.key}>
                                    <td className="border px-3 py-2 font-mono">
                                        {row.key}
                                    </td>
                                    <td className="border px-3 py-2 font-mono whitespace-pre-wrap break-all">
                                        {row.value ?? (
                                            <span className="text-gray-400">
                                                null
                                            </span>
                                        )}
                                    </td>
                                </tr>
                            ))}
                            {otherSettings.length === 0 && (
                                <tr>
                                    <td
                                        className="border px-3 py-2 text-gray-500"
                                        colSpan={2}
                                    >
                                        No other settings keys found.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </section>

            <div className="flex items-center gap-3">
                <button
                    type="submit"
                    disabled={isPending}
                    className="rounded bg-black px-4 py-2 text-white disabled:opacity-60"
                >
                    {isPending ? "Saving..." : "Save settings"}
                </button>
                <p className="text-sm text-gray-500">
                    Saves all known settings and revalidates the public site.
                </p>
            </div>
        </form>
    );
}
