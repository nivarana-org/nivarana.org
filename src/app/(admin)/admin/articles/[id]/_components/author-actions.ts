"use server";

import { sluggify } from "@/utils/string";

import { addOrEditAuthor } from "../queries";

type AddAuthorResult =
    | {
          status: true;
          message?: undefined;
          data: { id: number; name: string; title: string | null };
      }
    | { status: false; message: string; data?: undefined };

/**
 * Create an author from the article editor. Only the fields worth capturing
 * while the article is being edited are sent; the rest can be filled in on the
 * author's own edit page later.
 */
export const addAuthorAction = async (
    name: string,
    email: string,
    bio: string,
): Promise<AddAuthorResult> => {
    const trimmedName = name.trim();
    if (!trimmedName) {
        return { status: false, message: "Please enter an author name" };
    }
    try {
        const author = await addOrEditAuthor({
            name: trimmedName,
            slug: sluggify(trimmedName),
            email: email.trim() || null,
            description: bio,
        });
        return {
            status: true,
            data: { id: author.id, name: trimmedName, title: null },
        };
    } catch (err) {
        console.error(err);
        return { status: false, message: `${err}` };
    }
};
