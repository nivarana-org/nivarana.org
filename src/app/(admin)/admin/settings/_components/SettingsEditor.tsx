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
    const [storePosters, setStorePosters] = useState(() => {
        const raw = settings["store.posters"];
        if (!raw) return "[]";
        try {
            // Pretty-print if it's JSON.
            return JSON.stringify(JSON.parse(raw), null, 2);
        } catch {
            return raw;
        }
    });

    const postOptions = useMemo(
        () =>
            [...posts].sort((a, b) => {
                const ad = new Date(a.created_at).getTime();
                const bd = new Date(b.created_at).getTime();
                return bd - ad;
            }),
        [posts],
    );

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
        formData.set("store.posters", storePosters);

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
                    or a featured post. Dismissal is controlled by{" "}
                    <code>banner.date</code> (users who minimized won&apos;t see
                    it again until this date is newer).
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
                            Banner date (YYYY-MM-DD)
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
                            Bump this date to re-show the banner to users who
                            minimized it. Stored as <code>banner.date</code>.
                        </p>
                    </div>
                </div>
            </section>

            <section className="rounded-lg border bg-white p-5 shadow-sm">
                <h2 className="text-xl font-semibold">Store</h2>
                <p className="mt-1 text-sm text-gray-600">
                    Settings used by the public store page.
                </p>

                <div className="mt-4 grid gap-4 max-w-3xl">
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
                        <label
                            className="mb-1 block text-sm font-medium"
                            htmlFor="store.posters"
                        >
                            Posters JSON (<code>store.posters</code>)
                        </label>
                        <textarea
                            id="store.posters"
                            name="store.posters"
                            value={storePosters}
                            onChange={(e) => setStorePosters(e.target.value)}
                            className="w-full rounded border px-3 py-2 font-mono text-sm"
                            rows={10}
                            placeholder='[{"id":"poster-1","title":"...","description":"...","imagePaths":["..."],"sizes":["A4"]}]'
                        />
                        <p className="mt-1 text-xs text-gray-500">
                            Must be a JSON array of poster objects (id, title,
                            description, imagePaths, sizes).
                        </p>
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
