export { getPublishedPostPreviews } from "@/data/posts";
export { getAllSettings, getSettings, upsertSettings } from "@/data/settings";
export type { SettingEntry } from "@/data/settings";
export type { StorePoster } from "@/app/(public)/store/_lib/types";

import { asAdmin } from "@/data/authorization";
import { upsertSettings, type SettingEntry } from "@/data/settings";

export const saveSettings = asAdmin(async (entries: SettingEntry[]) => {
    await upsertSettings(entries);
});
