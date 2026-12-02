import { CslItem, CslNameVariable } from "../_components/story/Citation";

function parseAuthorName(fullName: string): CslNameVariable {
    const parts = fullName.trim().split(/\s+/);
    if (parts.length === 1) {
        return { literal: parts[0] };
    }
    const family = parts.pop()!;
    const given = parts.join(" ");
    return { family, given };
}

export function buildArticleCslItem(post: {
    id: string | number;
    slug: string;
    title: string;
    published_at: string | Date;
    authors: Array<{ name: string }>;
    category: {
        slug: string;
    };
}): CslItem {
    const date = new Date(post.published_at);
    const hasValidDate = !Number.isNaN(date.getTime());

    return {
        id: post.id,
        type: "article-journal",
        title: post.title,
        "container-title": "Nivarana",
        author: post.authors.map((a) => parseAuthorName(a.name)),
        URL: `https://nivarana.org/${post.category.slug}/${post.slug}`,
        ...(hasValidDate
            ? {
                  issued: {
                      "date-parts": [
                          [
                              date.getUTCFullYear(),
                              date.getUTCMonth() + 1,
                              date.getUTCDate(),
                          ],
                      ],
                  },
              }
            : {}),
    };
}
