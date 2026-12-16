import path from "path";

import { NextRequest, NextResponse } from "next/server";

import { getRole } from "@/utils/auth";
import { getMediaTypeInfo } from "@/utils/media";
import { saveMediaBuffer } from "@/utils/media-storage";
import { getImageURLFromFileName } from "@/utils/paths";

import { toMediaItem } from "../_lib/serialize";

const readPositiveNumber = (value: string | undefined) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
};

const IMAGE_UPLOAD_MAX_MB =
    readPositiveNumber(process.env.UPLOAD_MAX_IMAGE_MB) ?? 10;
const DOCUMENT_UPLOAD_MAX_MB =
    readPositiveNumber(process.env.UPLOAD_MAX_DOCUMENT_MB) ?? 25;
const IMAGE_UPLOAD_MAX_BYTES = IMAGE_UPLOAD_MAX_MB * 1024 * 1024;
const DOCUMENT_UPLOAD_MAX_BYTES = DOCUMENT_UPLOAD_MAX_MB * 1024 * 1024;

export const POST = async (req: NextRequest) => {
    if ((await getRole()) !== "admin") {
        return NextResponse.json(
            { error: "You are not an admin" },
            { status: 403 },
        );
    }

    let formData: FormData;
    try {
        formData = await req.formData();
    } catch (error) {
        console.error("Could not parse upload form data", error);
        return NextResponse.json(
            {
                error: "Upload failed. The file may be too large or the upload was incomplete.",
            },
            { status: 413 },
        );
    }

    const file = formData.get("file");
    if (!file || !(file instanceof File)) {
        return NextResponse.json(
            { error: "No files received." },
            { status: 400 },
        );
    }

    const mediaType = getMediaTypeInfo(file.name);
    if (!mediaType) {
        return NextResponse.json(
            { error: `Unsupported media file: ${file.name}` },
            { status: 400 },
        );
    }

    const maxBytes =
        mediaType.type === "document"
            ? DOCUMENT_UPLOAD_MAX_BYTES
            : IMAGE_UPLOAD_MAX_BYTES;
    const maxMb =
        mediaType.type === "document"
            ? DOCUMENT_UPLOAD_MAX_MB
            : IMAGE_UPLOAD_MAX_MB;
    if (file.size > maxBytes) {
        return NextResponse.json(
            { error: `File too large. Maximum allowed size is ${maxMb} MB.` },
            { status: 413 },
        );
    }

    const extension = path.extname(file.name).slice(1);
    if (!extension) {
        return NextResponse.json(
            { error: "The uploaded file has no extension" },
            { status: 400 },
        );
    }

    try {
        const buffer = Buffer.from(await file.arrayBuffer());
        const media = await saveMediaBuffer({
            buffer,
            originalName: file.name,
        });

        return NextResponse.json({
            status: true,
            media: toMediaItem({ ...media, authors: [] }),
            filename: media.filename,
            link: getImageURLFromFileName(media.filename),
        });
    } catch (error) {
        console.error("Could not upload media", error);
        return NextResponse.json(
            { error: "The media file could not be saved" },
            { status: 500 },
        );
    }
};
