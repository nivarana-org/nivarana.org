import { db } from "@/data/db";

export type { Author } from "@/data/authors";
export { addOrEditAuthor } from "@/data/authors";

export const getAuthor = (id: number) =>
    db
        .selectFrom("authors")
        .select([
            "id",
            "name",
            "slug",
            "email",
            "description",
            "title",
            "image",
        ])
        .where("id", "=", id)
        .executeTakeFirst();
