"use client";

import { useState } from "react";
import Image from "next/image";
import { Box, Button, Modal } from "@mui/material";

import { getImageURLFromFileName } from "@/utils/paths";
import type { MediaItem, MediaType } from "@/types/media";

import MediaLibrary from "./MediaLibrary";
import { useMediaLibrary } from "./useMediaLibrary";

const ACCEPT_BY_TYPE: Record<MediaType, string> = {
    image: "image/*",
    audio: "audio/*",
    document: ".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.odt,.rtf,.txt,.csv",
};

type Props = {
    defaultValue?: string;
    onChange: (value: string) => void;
    type?: MediaType;
    /** Overrides the file types offered by the upload button. */
    accept?: string;
    /** Narrows the items shown in the library, e.g. PDFs only. */
    filter?: (item: MediaItem) => boolean;
};

export default function MediaPicker({
    defaultValue,
    onChange,
    type = "image",
    accept,
    filter,
}: Props) {
    const [open, setOpen] = useState(false);
    const [selected, setSelected] = useState(defaultValue ?? "");
    const {
        media,
        authors,
        loading,
        error,
        reload,
        replaceMedia,
        prependMedia,
        removeMedia,
    } = useMediaLibrary(type, open);

    const selectedMedia = media.find((item) => item.filename === selected);
    const visibleMedia = filter ? media.filter(filter) : media;

    if (!open) {
        return (
            <Box>
                {selected ? (
                    type === "image" ? (
                        <Image
                            alt={
                                selectedMedia?.alt_text ||
                                `Representative image named ${selected}`
                            }
                            src={
                                selectedMedia?.url ||
                                getImageURLFromFileName(selected)
                            }
                            width={200}
                            height={200}
                            style={{ height: "50vh", width: "auto" }}
                        />
                    ) : (
                        <a
                            href={
                                selectedMedia?.url ||
                                getImageURLFromFileName(selected)
                            }
                            target="_blank"
                            rel="noreferrer"
                            className="underline"
                        >
                            {selected}
                        </a>
                    )
                ) : (
                    <div>No media selected</div>
                )}
                <Button
                    onClick={() => {
                        reload();
                        setOpen(true);
                    }}
                >
                    Change
                </Button>
            </Box>
        );
    }

    const select = (item: MediaItem) => {
        setSelected(item.filename);
        setOpen(false);
        onChange(item.filename);
    };

    return (
        <>
            <Modal open={open} onClose={() => setOpen(false)}>
                <Box
                    sx={{
                        position: "absolute",
                        top: "50%",
                        left: "50%",
                        transform: "translate(-50%, -50%)",
                        width: "80%",
                        height: "80%",
                        bgcolor: "background.paper",
                        boxShadow: 24,
                        p: 4,
                        display: "flex",
                        flexDirection: "column",
                        gap: 2,
                        overflow: "hidden",
                    }}
                >
                    <MediaLibrary
                        title="Media library"
                        media={visibleMedia}
                        authors={authors}
                        loading={loading}
                        error={error}
                        selectedFilename={selected}
                        onSelect={select}
                        onUploaded={(item) => {
                            prependMedia(item);
                            setSelected(item.filename);
                            onChange(item.filename);
                        }}
                        onUpdated={replaceMedia}
                        onDeleted={(item) => {
                            removeMedia(item.id);
                            if (item.filename === selected) {
                                setSelected("");
                                onChange("");
                            }
                        }}
                        accept={accept ?? ACCEPT_BY_TYPE[type]}
                    />
                </Box>
            </Modal>
        </>
    );
}
