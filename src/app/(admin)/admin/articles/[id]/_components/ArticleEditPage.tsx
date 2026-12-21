"use client";
import { useState } from "react";
import {
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    FormControl,
    FormLabel,
    InputLabel,
    MenuItem,
    Select,
    TextField,
} from "@mui/material";
import type { SelectChangeEvent } from "@mui/material";
import { addOrEditPostAction } from "./post";
import { addTagAction } from "./tag-actions";
import { addAuthorAction } from "./author-actions";
import type { EditablePost } from "../queries";
import MediaPicker from "@/app/(admin)/_components/media/MediaPicker";
import { DateTimePicker } from "@mui/x-date-pickers";
import moment from "moment";
import type { Moment } from "moment";
import StoryEditor from "./StoryEditor";
import FlipbookEditor from "./FlipbookEditor";
import PersonSelect from "./PersonSelect";
import RichTextEditor from "@/app/(admin)/admin/_components/RichTextEditor";
import { useImmerReducer } from "use-immer";
import { articleEditReducer } from "./article-edit-title-slug-reducer";
import {
    CONTINUOUS_LAYOUT,
    FLIPBOOK_LAYOUT,
    PAGED_LAYOUT,
    deriveLayout,
    ensureChapter,
    isPdfChapter,
    isPostLayout,
    serializeStory,
    type Chapter,
    type PostLayout,
} from "@/data/story";
import {
    collectExternalImageSources,
    replaceExternalImageSources,
} from "../_lib/external-images";
import { importExternalImageAction } from "./import-external-image";

const statuses = [
    { id: "DRAFT", name: "Draft" },
    { id: "SCHEDULED", name: "Scheduled" },
    { id: "PUBLISHED", name: "Published" },
];

const layoutLabels: Record<PostLayout, string> = {
    continuous: "Continuous (article)",
    paged: "Paged (photo essay)",
    flipbook: "Flipbook (PDF)",
};

const languages = [
    { id: "en", name: "English" },
    { id: "as", name: "Assamese" },
    { id: "bn", name: "Bengali" },
    { id: "gu", name: "Gujarati" },
    { id: "hi", name: "Hindi" },
    { id: "kn", name: "Kannada" },
    { id: "ks", name: "Kashmiri" },
    { id: "ml", name: "Malayalam" },
    { id: "mr", name: "Marathi" },
    { id: "ne", name: "Nepali" },
    { id: "or", name: "Odia" },
    { id: "pa", name: "Punjabi" },
    { id: "sa", name: "Sanskrit" },
    { id: "sd", name: "Sindhi" },
    { id: "ta", name: "Tamil" },
    { id: "te", name: "Telugu" },
    { id: "ur", name: "Urdu" },
    { id: "bh", name: "Bihari" },
    { id: "bo", name: "Bodo" },
    { id: "doi", name: "Dogri" },
    { id: "mai", name: "Maithili" },
    { id: "mni", name: "Manipuri" },
];

export default function ArticleEditPage({
    post,
    allAuthors: initialAllAuthors,
    allCategories,
    allTags: initialAllTags,
}: {
    post: EditablePost;
    allAuthors: { id: number; name: string; title: string | null }[];
    allCategories: { id: number; name: string }[];
    allTags: { id: number; name: string }[];
}) {
    const [postId, setPostId] = useState(post.id ?? 0);
    const [submitting, setSubmitting] = useState(false);
    const [values, dispatch] = useImmerReducer(articleEditReducer, {
        title: post?.title || "",
        slug: post?.slug || "",
        slugIsReadOnly: Boolean(post?.slug),
    });
    const [selectedStatus, setSelectedStatus] = useState(
        post?.status || "DRAFT",
    );
    const [scheduledTime, setScheduledTime] = useState<Moment | null>(
        post?.published_at ? moment(post.published_at) : null,
    );
    const handleStatusChange = (event: SelectChangeEvent) => {
        const newValue = event.target.value as string;
        setSelectedStatus(newValue);
        if (newValue !== "SCHEDULED") {
            setScheduledTime(null);
        }
    };

    const [allAuthors, setAllAuthors] = useState(initialAllAuthors);
    const [authors, setAuthors] = useState<number[]>(
        post?.authors?.map((author) => author.id) ?? [],
    );
    const [editors, setEditors] = useState<number[]>(
        post?.editors?.map((editor) => editor.id) ?? [],
    );
    // People can only be credited as editors when their author title says so.
    const editorOptions = allAuthors.filter((author) =>
        (author.title ?? "").toLowerCase().includes("editor"),
    );

    const [newAuthorOpen, setNewAuthorOpen] = useState(false);
    const [newAuthorSubmitting, setNewAuthorSubmitting] = useState(false);
    const [newAuthorName, setNewAuthorName] = useState("");
    const [newAuthorEmail, setNewAuthorEmail] = useState("");
    const [newAuthorBio, setNewAuthorBio] = useState("");
    const handleOpenAddAuthor = (name: string) => {
        setNewAuthorName(name);
        setNewAuthorEmail("");
        setNewAuthorBio("");
        setNewAuthorOpen(true);
    };
    const handleCreateAuthor = async () => {
        const name = newAuthorName.trim();
        if (!name) {
            alert("Please enter an author name");
            return;
        }
        setNewAuthorSubmitting(true);
        const { status, message, data } = await addAuthorAction(
            name,
            newAuthorEmail,
            newAuthorBio,
        );
        setNewAuthorSubmitting(false);
        if (!status || !data) {
            alert(message);
            return;
        }
        setAllAuthors((prev) =>
            [...prev, data].sort((a, b) => a.name.localeCompare(b.name)),
        );
        setAuthors((prev) => [...prev, data.id]);
        setNewAuthorOpen(false);
    };
    const [tags, setTags] = useState<string[]>(
        post?.tags?.map((t) => `${t.id}`) ?? [],
    );
    const [allTags, setAllTags] = useState(initialAllTags);
    const handleTagChange = (event: SelectChangeEvent<string[]>) => {
        setTags(event.target.value as string[]);
    };
    const [newTagOpen, setNewTagOpen] = useState(false);
    const [newTagSubmitting, setNewTagSubmitting] = useState(false);
    const [newTag, newTagDispatch] = useImmerReducer(articleEditReducer, {
        title: "",
        slug: "",
        slugIsReadOnly: false,
    });
    const handleCreateTag = async () => {
        const name = newTag.title.trim();
        const slug = newTag.slug.trim();
        if (!name) {
            alert("Please enter a tag name");
            return;
        }
        if (!slug) {
            alert("Please enter a tag slug");
            return;
        }
        if (
            allTags.some(
                (t) => `${t.name}`.toLowerCase() === name.toLowerCase(),
            )
        ) {
            alert("A tag with this name already exists");
            return;
        }
        setNewTagSubmitting(true);
        const { status, message, data } = await addTagAction(name, slug);
        setNewTagSubmitting(false);
        if (!status || !data) {
            alert(message);
            return;
        }
        setAllTags((prev) =>
            [...prev, { ...data }].sort((a, b) => a.name.localeCompare(b.name)),
        );
        setTags((prev) => [...prev, `${data.id}`]);
        newTagDispatch({ type: "reset" });
        setNewTagOpen(false);
    };
    const [category, setCategory] = useState(
        post?.category ? `${post.category.id}` : "",
    );
    const [image, setImage] = useState(post?.image);
    const [footnotes, setFootnotes] = useState(post?.footnotes || "");
    const [chapters, setChapters] = useState<Chapter[]>(
        ensureChapter(post?.contents.chapters),
    );
    // The layout of a story follows its number of chapters: one chapter reads
    // as an article, several read as a photo essay. `layoutChoice` holds the
    // layout the author picked by hand, which wins over the derived one. A
    // stored layout that differs from the derived one is the author's own
    // choice from an earlier session, so it is picked up the same way.
    const [layoutChoice, setLayoutChoice] = useState<PostLayout | null>(() => {
        const stored = post?.layout;
        if (!isPostLayout(stored)) {
            return null;
        }
        return stored === deriveLayout(chapters.length) ? null : stored;
    });
    const layout = layoutChoice ?? deriveLayout(chapters.length);

    const handleChaptersChange = (
        updater: (previous: Chapter[]) => Chapter[],
    ) => {
        setChapters(updater);
    };

    const [imageImportProgress, setImageImportProgress] = useState<{
        completed: number;
        total: number;
    } | null>(null);

    const handleImportExternalImages = async () => {
        const externalImages = collectExternalImageSources(chapters);
        if (externalImages.length === 0) {
            alert("No external images were found in this article.");
            return;
        }

        setImageImportProgress({ completed: 0, total: externalImages.length });
        const replacements = new Map<string, string>();
        const failures: string[] = [];

        try {
            for (const [index, source] of externalImages.entries()) {
                const result = await importExternalImageAction(source, postId);
                if (result.status) {
                    replacements.set(source, result.link);
                } else {
                    failures.push(`${source}: ${result.message}`);
                }
                setImageImportProgress({
                    completed: index + 1,
                    total: externalImages.length,
                });
            }

            if (replacements.size > 0) {
                setChapters((previous) =>
                    previous.map((chapter) => ({
                        ...chapter,
                        body: replaceExternalImageSources(
                            chapter.body,
                            replacements,
                        ),
                    })),
                );
            }

            if (failures.length > 0) {
                alert(
                    `Imported ${replacements.size} of ${externalImages.length} images.\n\n` +
                        `Could not import:\n${failures.join("\n")}`,
                );
            } else {
                alert(
                    `Imported ${replacements.size} image${
                        replacements.size === 1 ? "" : "s"
                    }. Save the article to keep the changes.`,
                );
            }
        } finally {
            setImageImportProgress(null);
        }
    };

    const handleLayoutChange = (event: SelectChangeEvent) => {
        setLayoutChoice(event.target.value as PostLayout);
    };
    return (
        <form
            className="p-4 max-w-(--breakpoint-sm) mx-auto"
            onSubmit={async (e) => {
                e.preventDefault();
                if (!image) {
                    alert("Please select image");
                    return;
                }
                if (Array.isArray(tags) && tags.length === 0) {
                    alert("Please add at least one tag");
                    return;
                }
                if (authors.length === 0) {
                    alert("Please add authors");
                    return;
                }
                if (editors.length === 0) {
                    alert("Please add editors");
                    return;
                }
                if (
                    layout === FLIPBOOK_LAYOUT &&
                    !chapters.some(isPdfChapter)
                ) {
                    alert("Please select a PDF for at least one chapter");
                    return;
                }
                const data = new FormData(e.currentTarget);
                data.append("id", `${postId}`);
                data.append("contents", serializeStory(chapters));
                data.append("footnotes", footnotes);
                data.append("layout", layout);
                data.append("authors", authors.join(","));
                data.append("editors", editors.join(","));
                data.append("tags", JSON.stringify(tags));
                data.append("image", image);
                data.append("status", selectedStatus);
                if (selectedStatus === "SCHEDULED" && scheduledTime) {
                    data.append("published_at", scheduledTime.toISOString());
                }
                setSubmitting(true);
                const { status, message, id } = await addOrEditPostAction(data);
                setSubmitting(false);
                if (!status) {
                    alert(message);
                } else {
                    setPostId(id ?? 0);
                    dispatch({ type: "freeze-slug" });
                    switch (selectedStatus) {
                        case "SCHEDULED":
                            alert(
                                `Post has been scheduled to go live ${moment(scheduledTime).fromNow()}. You can close this window.`,
                            );
                            break;
                        case "PUBLISHED":
                            if (
                                confirm(
                                    "Post updated successfully. Open the post now?",
                                )
                            ) {
                                const categorySlug = post?.category?.slug;
                                if (categorySlug) {
                                    window.open(
                                        `/${categorySlug}/${values.slug}`,
                                    );
                                }
                            }
                            break;
                        default:
                            break;
                    }
                }
            }}
        >
            <div className="grid grid-cols-1 gap-4">
                <TextField
                    fullWidth
                    name="title"
                    value={values.title}
                    onChange={(e) =>
                        dispatch({ type: "title", value: e.target.value })
                    }
                    label="Post Title"
                    slotProps={{ inputLabel: { className: "font-bold" } }}
                ></TextField>

                <TextField
                    fullWidth
                    slotProps={{
                        htmlInput: { readOnly: values.slugIsReadOnly },
                    }}
                    name="slug"
                    value={values.slug}
                    onChange={(e) => {
                        dispatch({ type: "slug", value: e.target.value });
                    }}
                    label="Slug/Link/Path"
                ></TextField>

                <PersonSelect
                    people={allAuthors}
                    value={authors}
                    onChange={setAuthors}
                    label="Choose the authors"
                    helperText="Search by name. Order should be preserved. If a name isn't found, you can create the author here."
                    onAdd={handleOpenAddAuthor}
                />

                <FormControl fullWidth>
                    <InputLabel htmlFor="category-select" className="font-bold">
                        Choose the category
                    </InputLabel>
                    <Select
                        id="category-select"
                        value={category}
                        onChange={(event) => setCategory(event.target.value)}
                        name="category"
                        label="Choose the category"
                        required
                        renderValue={(selected) => {
                            const category = allCategories.find(
                                (c) => `${c.id}` === `${selected}`,
                            );
                            return category ? category.name : `${selected}`;
                        }}
                    >
                        {allCategories.map((c) => (
                            <MenuItem key={c.id} value={`${c.id}`}>
                                {c.name}
                            </MenuItem>
                        ))}
                    </Select>
                </FormControl>

                <FormControl fullWidth>
                    <InputLabel htmlFor="tags-select" className="font-bold">
                        Choose the tags
                    </InputLabel>
                    <Select
                        id="tags-select"
                        value={tags}
                        onChange={handleTagChange}
                        multiple
                        label="Choose the tags"
                        renderValue={(selected) =>
                            selected
                                .map(
                                    (id) =>
                                        allTags.find(
                                            (t) => `${t.id}` === `${id}`,
                                        )?.name ?? `${id}`,
                                )
                                .join(", ")
                        }
                    >
                        {allTags.map((t) => (
                            <MenuItem key={t.id} value={`${t.id}`}>
                                {t.name}
                            </MenuItem>
                        ))}
                    </Select>
                    <Button
                        size="small"
                        onClick={() => {
                            newTagDispatch({ type: "reset" });
                            setNewTagOpen(true);
                        }}
                        className="justify-start mt-1"
                    >
                        + Add new tag
                    </Button>
                </FormControl>

                <TextField
                    fullWidth
                    name="intro"
                    defaultValue={post?.intro}
                    label={
                        <>
                            Introduction paragraph (previously called &quot;Meta
                            Description&quot;
                        </>
                    }
                    multiline
                    minRows={4}
                ></TextField>

                <FormControl fullWidth>
                    <FormLabel className="font-bold">Image</FormLabel>
                    <MediaPicker
                        defaultValue={image ?? ""}
                        onChange={(newValue: string) => {
                            setImage(newValue);
                        }}
                    ></MediaPicker>
                </FormControl>

                <FormControl fullWidth>
                    <InputLabel htmlFor="layout-select" className="font-bold">
                        Layout
                    </InputLabel>
                    <Select
                        id="layout-select"
                        value={layout}
                        onChange={handleLayoutChange}
                        label="Layout"
                        displayEmpty
                        required
                        renderValue={(selected) =>
                            layoutLabels[selected as PostLayout] ?? selected
                        }
                    >
                        <MenuItem value={CONTINUOUS_LAYOUT}>
                            {layoutLabels[CONTINUOUS_LAYOUT]}
                        </MenuItem>
                        <MenuItem value={PAGED_LAYOUT}>
                            {layoutLabels[PAGED_LAYOUT]}
                        </MenuItem>
                        <MenuItem value={FLIPBOOK_LAYOUT}>
                            {layoutLabels[FLIPBOOK_LAYOUT]}
                        </MenuItem>
                    </Select>
                    <p className="text-xs text-gray-600 mt-1">
                        A story with one chapter reads as an article, a story
                        with several reads as a photo essay. Choose a layout to
                        override that. A flipbook reads a PDF per chapter in a
                        page-turning viewer.
                    </p>
                </FormControl>

                {layout === FLIPBOOK_LAYOUT ? (
                    <FlipbookEditor
                        chapters={chapters}
                        onChange={handleChaptersChange}
                    />
                ) : (
                    <StoryEditor
                        chapters={chapters}
                        onChange={handleChaptersChange}
                    />
                )}

                <FormControl fullWidth>
                    <FormLabel className="font-bold">Footnotes</FormLabel>
                    <RichTextEditor
                        value={footnotes}
                        onChange={setFootnotes}
                        height={300}
                    />
                </FormControl>

                <PersonSelect
                    people={editorOptions}
                    value={editors}
                    onChange={setEditors}
                    label="Editors"
                    helperText="Choose editor"
                />

                {layout !== FLIPBOOK_LAYOUT && (
                    <div>
                        <Button
                            type="button"
                            variant="outlined"
                            disabled={imageImportProgress !== null}
                            onClick={() => void handleImportExternalImages()}
                        >
                            {imageImportProgress
                                ? `Importing images (${imageImportProgress.completed}/${imageImportProgress.total})...`
                                : "Download and upload external images to Nivarana"}
                        </Button>
                    </div>
                )}

                <FormControl fullWidth>
                    <InputLabel htmlFor="language-select" className="font-bold">
                        Language
                    </InputLabel>
                    <Select
                        id="language-select"
                        defaultValue={post?.language || "en"}
                        name="language"
                        label="Language"
                        displayEmpty
                        required
                        renderValue={(selected) => {
                            if (!selected) {
                                return <em>Select a language</em>;
                            }
                            return (
                                languages.find((l) => l.id === selected)
                                    ?.name ?? `${selected}`
                            );
                        }}
                    >
                        {languages.map((l) => (
                            <MenuItem key={l.id} value={l.id}>
                                {l.name}
                            </MenuItem>
                        ))}
                    </Select>
                </FormControl>

                <FormControl fullWidth>
                    <InputLabel htmlFor="status-select" className="font-bold">
                        Status
                    </InputLabel>
                    <Select
                        id="status-select"
                        value={selectedStatus}
                        onChange={handleStatusChange}
                        name="status"
                        label="Status"
                        displayEmpty
                        required
                        renderValue={(selected) => {
                            if (!selected) {
                                return <em>Ready?</em>;
                            }
                            return (
                                statuses.find((s) => s.id === selected)?.name ??
                                `${selected}`
                            );
                        }}
                    >
                        {statuses.map((c: { id: string; name: string }) => (
                            <MenuItem key={c.id} value={`${c.id}`}>
                                {c.name}
                            </MenuItem>
                        ))}
                    </Select>
                </FormControl>

                {selectedStatus === "SCHEDULED" && (
                    <FormControl fullWidth>
                        <FormLabel className="font-bold">
                            Scheduled for time
                        </FormLabel>
                        <DateTimePicker
                            value={scheduledTime}
                            onChange={(value) => setScheduledTime(value)}
                        />
                    </FormControl>
                )}

                <div>
                    <Button type="submit" disabled={submitting}>
                        {submitting ? "Saving..." : "Save"}
                    </Button>
                </div>
            </div>
            <div className="my-96"></div>
            <Dialog
                open={newTagOpen}
                onClose={() => setNewTagOpen(false)}
                fullWidth
                maxWidth="sm"
            >
                <DialogTitle>Add a new tag</DialogTitle>
                <DialogContent>
                    <div className="grid grid-cols-1 gap-4 pt-2">
                        <TextField
                            fullWidth
                            autoFocus
                            value={newTag.title}
                            onChange={(e) =>
                                newTagDispatch({
                                    type: "title",
                                    value: e.target.value,
                                })
                            }
                            onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                    e.preventDefault();
                                    handleCreateTag();
                                }
                            }}
                            label="Tag Title"
                            slotProps={{
                                inputLabel: { className: "font-bold" },
                            }}
                            helperText="This is the publicly visible title. Do type the # at the beginning."
                        ></TextField>
                        <TextField
                            fullWidth
                            value={newTag.slug}
                            onChange={(e) =>
                                newTagDispatch({
                                    type: "slug",
                                    value: e.target.value,
                                })
                            }
                            onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                    e.preventDefault();
                                    handleCreateTag();
                                }
                            }}
                            label="Slug/Link/Path"
                            slotProps={{
                                inputLabel: { className: "font-bold" },
                            }}
                            helperText="Generated automatically from the tag title. You can edit it manually."
                        ></TextField>
                    </div>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setNewTagOpen(false)}>Cancel</Button>
                    <Button
                        onClick={handleCreateTag}
                        disabled={newTagSubmitting}
                    >
                        {newTagSubmitting ? "Adding..." : "Add tag"}
                    </Button>
                </DialogActions>
            </Dialog>
            <Dialog
                open={newAuthorOpen}
                onClose={() => setNewAuthorOpen(false)}
                fullWidth
                maxWidth="sm"
            >
                <DialogTitle>Add a new author</DialogTitle>
                <DialogContent>
                    <div className="grid grid-cols-1 gap-4 pt-2">
                        <TextField
                            fullWidth
                            autoFocus
                            value={newAuthorName}
                            onChange={(e) => setNewAuthorName(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                    e.preventDefault();
                                    handleCreateAuthor();
                                }
                            }}
                            label="Author Name"
                            slotProps={{
                                inputLabel: { className: "font-bold" },
                            }}
                            helperText="This is the publicly visible name. The profile link is generated from it."
                        ></TextField>
                        <TextField
                            fullWidth
                            value={newAuthorEmail}
                            onChange={(e) => setNewAuthorEmail(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                    e.preventDefault();
                                    handleCreateAuthor();
                                }
                            }}
                            label="Author Email"
                            type="email"
                            slotProps={{
                                inputLabel: { className: "font-bold" },
                            }}
                            helperText="Email will be publicly visible. Ensure consent?"
                        ></TextField>
                        <FormControl fullWidth>
                            <FormLabel className="font-bold">Bio</FormLabel>
                            <RichTextEditor
                                value={newAuthorBio}
                                onChange={setNewAuthorBio}
                                height={160}
                            />
                        </FormControl>
                    </div>
                </DialogContent>
                <DialogActions>
                    <Button
                        type="button"
                        onClick={() => setNewAuthorOpen(false)}
                    >
                        Cancel
                    </Button>
                    <Button
                        type="button"
                        onClick={handleCreateAuthor}
                        disabled={newAuthorSubmitting}
                    >
                        {newAuthorSubmitting ? "Adding..." : "Add author"}
                    </Button>
                </DialogActions>
            </Dialog>
        </form>
    );
}
