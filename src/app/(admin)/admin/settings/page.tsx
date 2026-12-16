import SettingsEditor from "./_components/SettingsEditor";
import {
    getAllSettings,
    getPublishedPostPreviews,
    getSettings,
} from "./queries";

export const dynamic = "force-dynamic";

const KNOWN_KEYS = [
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
] as const;

export default async function Page() {
    const [settings, allSettings, posts] = await Promise.all([
        getSettings([...KNOWN_KEYS]),
        getAllSettings(),
        getPublishedPostPreviews(),
    ]);

    const known = new Set<string>(KNOWN_KEYS);
    const otherSettings = allSettings.filter((row) => !known.has(row.key));

    return (
        <div className="mx-auto max-w-5xl p-4">
            <div className="mb-6">
                <h1 className="text-3xl font-bold">Settings</h1>
                <p className="mt-1 text-sm text-gray-600">
                    Edit site settings. Values are stored in the{" "}
                    <code>settings</code> table.
                </p>
            </div>

            <SettingsEditor
                settings={settings}
                posts={posts}
                otherSettings={otherSettings}
            />
        </div>
    );
}
