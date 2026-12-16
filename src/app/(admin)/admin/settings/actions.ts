"use server";

import { revalidatePath } from "next/cache";
import { saveSettings } from "./queries";

type ActionResult = { status: true } | { status: false; message: string };

const asText = (value: FormDataEntryValue | null) =>
    typeof value === "string" ? value : null;

const asTrimmed = (value: FormDataEntryValue | null) => {
    const text = asText(value);
    return text === null ? null : text.trim();
};

const normalizeDate = (value: string | null) => {
    if (!value) return null;
    // Accept YYYY-MM-DD; keep as-is if it already matches.
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return value;
    return parsed.toISOString().split("T")[0];
};

const parsePostId = (value: string | null) => {
    if (!value) return null;
    const id = Number(value);
    if (!Number.isInteger(id) || id <= 0) return null;
    return String(id);
};

const parseBooleanSetting = (value: string | null) => {
    if (!value) return "0";
    return value === "1" || value === "true" ? "1" : "0";
};

export const saveSettingsAction = async (
    formData: FormData,
): Promise<ActionResult> => {
    try {
        const bannerTypeRaw = asTrimmed(formData.get("banner.type")) ?? "none";
        const bannerType = ["none", "youtube", "featured_post"].includes(
            bannerTypeRaw,
        )
            ? bannerTypeRaw
            : "none";

        const featured = parsePostId(asTrimmed(formData.get("featured")));
        const bannerPostId = parsePostId(
            asTrimmed(formData.get("banner.post_id")),
        );
        const bannerLive = asTrimmed(formData.get("banner.live"));
        const bannerHeading = asTrimmed(formData.get("banner.heading"));
        const bannerHead = asText(formData.get("banner.content.head"));
        const bannerFoot = asText(formData.get("banner.content.foot"));
        const bannerDate = normalizeDate(
            asTrimmed(formData.get("banner.date")),
        );

        const storeEnabled = parseBooleanSetting(
            asTrimmed(formData.get("store.enabled")),
        );
        const storeRazorpayUrl = asTrimmed(formData.get("store.razorpay_url"));
        const storePostersRaw = asText(formData.get("store.posters"));

        let storePosters: string | null = null;
        if (storePostersRaw && storePostersRaw.trim().length > 0) {
            try {
                const parsed = JSON.parse(storePostersRaw) as unknown;
                if (!Array.isArray(parsed)) {
                    return {
                        status: false,
                        message: "Store posters must be a JSON array.",
                    };
                }
                storePosters = JSON.stringify(parsed);
            } catch {
                return {
                    status: false,
                    message: "Store posters JSON is invalid.",
                };
            }
        }

        await saveSettings([
            { key: "featured", value: featured },
            { key: "banner.type", value: bannerType },
            { key: "banner.post_id", value: bannerPostId },
            { key: "banner.live", value: bannerLive },
            { key: "banner.heading", value: bannerHeading },
            {
                key: "banner.content.head",
                value: bannerHead?.trim() ? bannerHead : null,
            },
            {
                key: "banner.content.foot",
                value: bannerFoot?.trim() ? bannerFoot : null,
            },
            { key: "banner.date", value: bannerDate },
            { key: "store.enabled", value: storeEnabled },
            { key: "store.razorpay_url", value: storeRazorpayUrl },
            { key: "store.posters", value: storePosters },
        ]);

        revalidatePath("/", "layout");
        revalidatePath("/store");
        revalidatePath("/admin/settings");

        return { status: true };
    } catch (err) {
        console.error(err);
        return {
            status: false,
            message: err instanceof Error ? err.message : String(err),
        };
    }
};
