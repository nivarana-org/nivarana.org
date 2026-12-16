import { getPost, getSettings } from "./queries";
import { getYouTubeId } from "@/utils/youtube";

export type BannerPayload =
    | { type: "none"; date: string | null; version: string | null }
    | {
          type: "youtube";
          date: string | null;
          version: string;
          heading: string;
          contentHead: string;
          contentFoot: string;
          youtubeId: string;
          live: string | null;
      }
    | {
          type: "featured_post";
          date: string | null;
          version: string;
          heading: string;
          contentHead: string;
          contentFoot: string;
          post: {
              id: number;
              title: string;
              slug: string;
              image: string | null;
              intro: string | null;
              published_at: string | Date | null;
              category: { slug: string; name: string };
              authors: Array<{ id?: number; slug: string; name: string }>;
          } | null;
      };

function buildBannerVersion(parts: Array<string | null | undefined>) {
    return parts.map((part) => (part ?? "").trim()).join("|");
}

export async function GET() {
    const settings = await getSettings([
        "banner.type",
        "banner.live",
        "banner.post_id",
        "banner.heading",
        "banner.content.head",
        "banner.content.foot",
        "banner.date",
    ]);

    const date = settings["banner.date"] ?? null;
    const heading = settings["banner.heading"] ?? "";
    const contentHead = settings["banner.content.head"] ?? "";
    const contentFoot = settings["banner.content.foot"] ?? "";
    const live = settings["banner.live"] ?? null;
    const youtubeId = getYouTubeId(live);

    const explicitType = settings["banner.type"];
    const type =
        explicitType === "none" ||
        explicitType === "youtube" ||
        explicitType === "featured_post"
            ? explicitType
            : youtubeId
              ? "youtube"
              : "none";

    if (type === "youtube" && youtubeId) {
        const payload: BannerPayload = {
            type: "youtube",
            date,
            version: buildBannerVersion([
                "youtube",
                date,
                heading,
                contentHead,
                contentFoot,
                youtubeId,
            ]),
            heading,
            contentHead,
            contentFoot,
            youtubeId,
            live,
        };
        return Response.json(payload);
    }

    if (type === "featured_post") {
        const rawId = settings["banner.post_id"];
        const id = Number(rawId);
        const post =
            Number.isInteger(id) && id > 0 ? await getPost({ id }) : null;
        if (post) {
            const payload: BannerPayload = {
                type: "featured_post",
                date,
                version: buildBannerVersion([
                    "featured_post",
                    date,
                    heading,
                    contentHead,
                    contentFoot,
                    String(post.id),
                    post.slug,
                ]),
                heading,
                contentHead,
                contentFoot,
                post: {
                    id: post.id,
                    title: post.title,
                    slug: post.slug,
                    image: post.image ?? null,
                    intro: post.intro ?? null,
                    published_at: post.published_at ?? null,
                    category: {
                        slug: post.category.slug,
                        name: post.category.name,
                    },
                    authors: (post.authors ?? []).map((a) => ({
                        id: a.id,
                        slug: a.slug,
                        name: a.name,
                    })),
                },
            };
            return Response.json(payload);
        }
    }

    const payload: BannerPayload = { type: "none", date, version: null };
    return Response.json(payload);
}
