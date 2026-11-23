"use server";
import { addOrEditPage } from "./queries";
import { revalidatePath } from "next/cache";

export const addOrEditPageAction = async (formData: FormData) => {
    const id = Number(formData.get("id"));
    const slug = String(formData.get("slug"));
    const title = String(formData.get("title"));
    const contents = String(formData.get("contents"));

    const page = {
        id: id > 0 ? id : undefined,
        slug: slug,
        title: title,
        contents: contents,
    };

    try {
        await addOrEditPage(page);
        revalidatePath("/", "layout");
        revalidatePath("/admin/pages");
        return { status: true };
    } catch (err) {
        console.error(err);
        return { status: false, message: err };
    }
};
