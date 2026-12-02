"use client";

import { useState } from "react";
import { Button, FormControl, FormLabel, TextField } from "@mui/material";

import type { Chapter } from "@/data/story";
import MediaPicker from "@/app/(admin)/_components/media/MediaPicker";

const emptyChapter = (): Chapter => ({
    title: "",
    body: "",
    image: null,
    pdf: null,
});

const isPdf = (item: { filename: string; mime_type: string | null }) =>
    item.mime_type === "application/pdf" ||
    item.filename.toLowerCase().endsWith(".pdf");

/**
 * The editor for a flipbook story.
 *
 * A flipbook chapter is a PDF from the media library rather than a rich-text
 * body. Everything else about the chapter — its title and its place in the
 * story — stays the same as in the other layouts.
 */
export default function FlipbookEditor({
    chapters,
    onChange,
}: {
    chapters: Chapter[];
    onChange: (updater: (previous: Chapter[]) => Chapter[]) => void;
}) {
    const [openIndex, setOpenIndex] = useState<number | null>(0);

    const updateChapter = (index: number, update: Partial<Chapter>) => {
        onChange((previous) =>
            previous.map((chapter, i) =>
                i === index ? { ...chapter, ...update } : chapter,
            ),
        );
    };

    const addChapter = () => {
        onChange((previous) => [...previous, emptyChapter()]);
        setOpenIndex(chapters.length);
    };

    const deleteChapter = (index: number) => {
        if (!confirm("Delete this chapter?")) {
            return;
        }
        onChange((previous) => {
            const next = previous.filter((_, i) => i !== index);
            return next.length > 0 ? next : [emptyChapter()];
        });
        setOpenIndex(null);
    };

    const moveChapter = (index: number, delta: number) => {
        onChange((previous) => {
            const target = index + delta;
            if (target < 0 || target >= previous.length) {
                return previous;
            }
            const next = [...previous];
            const [moved] = next.splice(index, 1);
            next.splice(target, 0, moved);
            return next;
        });
    };

    const duplicateChapter = (index: number) => {
        onChange((previous) => {
            const next = [...previous];
            next.splice(index + 1, 0, {
                ...previous[index],
                title: "",
            });
            return next;
        });
        setOpenIndex(index + 1);
    };

    return (
        <div className="flex flex-col gap-2">
            <p className="text-xs text-gray-600">
                Select the PDF for each chapter. Chapters without a PDF are
                ignored when the flipbook is read.
            </p>
            {chapters.map((chapter, index) => {
                const isOpen = openIndex === index;
                return (
                    <div key={index} className="border rounded p-2">
                        <div className="flex items-start justify-between gap-2">
                            <button
                                type="button"
                                onClick={() =>
                                    setOpenIndex(isOpen ? null : index)
                                }
                                className="text-left grow"
                            >
                                <span className="font-bold">
                                    Chapter {index + 1}
                                </span>
                                <span className="block text-sm text-gray-600">
                                    {chapter.title ||
                                        chapter.pdf ||
                                        (index === 0
                                            ? "No PDF selected"
                                            : "Untitled chapter")}
                                </span>
                            </button>
                            <div className="flex gap-1 flex-wrap justify-end">
                                <Button
                                    size="small"
                                    onClick={() => moveChapter(index, -1)}
                                    disabled={index === 0}
                                >
                                    Move up
                                </Button>
                                <Button
                                    size="small"
                                    onClick={() => moveChapter(index, 1)}
                                    disabled={index === chapters.length - 1}
                                >
                                    Move down
                                </Button>
                                <Button
                                    size="small"
                                    onClick={() => duplicateChapter(index)}
                                >
                                    Duplicate
                                </Button>
                                <Button
                                    size="small"
                                    color="error"
                                    onClick={() => deleteChapter(index)}
                                >
                                    Delete
                                </Button>
                            </div>
                        </div>
                        {isOpen ? (
                            <div className="mt-2 flex flex-col gap-2">
                                <TextField
                                    label="Chapter Title"
                                    multiline
                                    minRows={2}
                                    value={chapter.title}
                                    onChange={(e) =>
                                        updateChapter(index, {
                                            title: e.target.value,
                                        })
                                    }
                                ></TextField>
                                <FormControl>
                                    <FormLabel className="font-bold">
                                        Chapter PDF
                                    </FormLabel>
                                    <MediaPicker
                                        type="document"
                                        accept=".pdf,application/pdf"
                                        filter={isPdf}
                                        defaultValue={chapter.pdf ?? ""}
                                        onChange={(newValue: string) => {
                                            updateChapter(index, {
                                                pdf: newValue || null,
                                            });
                                        }}
                                    ></MediaPicker>
                                </FormControl>
                            </div>
                        ) : null}
                    </div>
                );
            })}
            <div className="mt-4">
                <Button onClick={addChapter}>Add Chapter</Button>
            </div>
        </div>
    );
}
