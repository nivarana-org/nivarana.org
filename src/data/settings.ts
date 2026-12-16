import { db } from "./db";

const normalizeSettingValue = (value: unknown): string | null => {
    if (value === null || value === undefined) return null;
    if (typeof value === "string") return value;
    return JSON.stringify(value);
};

export const getSettings = async (keys: string | string[]) => {
    const keyList = Array.isArray(keys) ? keys : [keys];
    const rows = await db
        .selectFrom("settings")
        .where("key", "in", keyList)
        .select(["key", "value"])
        .execute();
    const result: Record<string, string | null> = {};
    for (const key of keyList) {
        const value = rows.find((row) => row.key === key)?.value;
        result[key] = normalizeSettingValue(value);
    }
    return result;
};

export const getAllSettings = async () => {
    const rows = await db
        .selectFrom("settings")
        .select(["key", "value"])
        .orderBy("key", "asc")
        .execute();
    return rows.map((row) => ({
        key: row.key ?? "",
        value: normalizeSettingValue(row.value),
    }));
};

export type SettingEntry = {
    key: string;
    value: string | null;
};

/**
 * Upserts settings by key. Requires `settings.key` to be unique.
 * Empty-string values are stored as null.
 */
export const upsertSettings = async (entries: SettingEntry[]) => {
    const cleaned = entries
        .map((entry) => ({
            key: entry.key.trim(),
            value:
                entry.value === null || entry.value.trim() === ""
                    ? null
                    : entry.value,
        }))
        .filter((entry) => entry.key.length > 0);

    if (cleaned.length === 0) return;

    await db
        .insertInto("settings")
        .values(cleaned)
        .onConflict((oc) =>
            oc.column("key").doUpdateSet({
                value: (eb) => eb.ref("excluded.value"),
            }),
        )
        .execute();
};
