import type { PostLayout, Story } from "@/data/story";

export type StoryAuthor = {
    id: number;
    slug: string;
    name: string;
    email?: string;
    bio?: string;
};

export type StoryTag = {
    id: number;
    slug: string;
    name: string;
};

export type StoryCategory = {
    id: number;
    slug: string;
    name: string;
};

/**
 * A published story, as returned by `getPost`. Every post on the site is a
 * story: an article is simply a story with a single chapter.
 */
export type StoryPost = {
    id: number;
    slug: string;
    title: string;
    intro: string | null;
    image: string | null;
    contents: Story;
    /** HTML footnotes shown at the end of the post. */
    footnotes: string | null;
    created_at: Date;
    published_at: Date;
    views: number;
    layout: PostLayout;
    category: StoryCategory;
    tags: StoryTag[];
    authors: StoryAuthor[];
    editors: StoryAuthor[];
    comments_count: number;
};
