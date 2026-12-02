import { promises as fs } from "fs";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { getImageUploadDirectory } from "@/utils/image-upload";

const safe_subdirs = ["audio"];

const sanitizedFile = (filePathSegments: string[]) => {
    const fileName = filePathSegments[filePathSegments.length - 1];
    const subdir = filePathSegments[filePathSegments.length - 2];
    const dynamicFilesDir = getImageUploadDirectory();
    const fullFilePath = safe_subdirs.includes(subdir)
        ? path.join(dynamicFilesDir, subdir, fileName)
        : path.join(dynamicFilesDir, fileName);
    return { fileName, fullFilePath };
};

const parseRange = (value: string, size: number) => {
    const match = /^bytes=(\d*)-(\d*)$/.exec(value.trim());
    if (!match) {
        return null;
    }
    const [, startText, endText] = match;
    if (!startText && !endText) {
        return null;
    }

    let start: number;
    let end: number;
    if (!startText) {
        const suffixLength = Number(endText);
        if (!Number.isFinite(suffixLength) || suffixLength <= 0) {
            return null;
        }
        start = Math.max(size - suffixLength, 0);
        end = size - 1;
    } else {
        start = Number(startText);
        end = endText ? Math.min(Number(endText), size - 1) : size - 1;
    }

    if (
        !Number.isInteger(start) ||
        !Number.isInteger(end) ||
        start < 0 ||
        start >= size ||
        end < start
    ) {
        return null;
    }

    return { start, end };
};

const readRange = async (filePath: string, start: number, length: number) => {
    const handle = await fs.open(filePath, "r");
    try {
        const buffer = Buffer.alloc(length);
        await handle.read(buffer, 0, length, start);
        return buffer;
    } finally {
        await handle.close();
    }
};

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ path: string[] }> },
) {
    const { path: filePathSegments } = await params;
    const { fileName, fullFilePath } = sanitizedFile(filePathSegments);

    try {
        const stat = await fs.stat(fullFilePath);
        const mimeType = getMimeType(fileName);
        const isPdf = mimeType === "application/pdf";
        const cacheHeaders: Record<string, string> = isPdf
            ? {
                  "Cache-Control": "public, max-age=31536000, immutable",
              }
            : {
                  "Cache-Control": "no-cache, no-store, must-revalidate",
                  Pragma: "no-cache",
                  Expires: "0",
              };
        const range = request.headers.get("range");
        if (range) {
            const parsed = parseRange(range, stat.size);
            if (!parsed) {
                return new NextResponse("Range not satisfiable", {
                    status: 416,
                    headers: {
                        "Content-Range": `bytes */${stat.size}`,
                        "Accept-Ranges": "bytes",
                    },
                });
            }
            const { start, end } = parsed;
            const length = end - start + 1;
            const buffer = await readRange(fullFilePath, start, length);
            return new NextResponse(buffer, {
                status: 206,
                headers: {
                    "Content-Type": mimeType || "application/octet-stream",
                    "Content-Length": `${length}`,
                    "Content-Range": `bytes ${start}-${end}/${stat.size}`,
                    "Accept-Ranges": "bytes",
                    ...cacheHeaders,
                },
            });
        }

        const fileBuffer = await fs.readFile(fullFilePath);
        return new NextResponse(fileBuffer, {
            headers: {
                "Content-Type": mimeType || "application/octet-stream",
                "Content-Length": `${stat.size}`,
                "Accept-Ranges": "bytes",
                ...cacheHeaders,
            },
        });
    } catch (error: unknown) {
        if (
            error instanceof Error &&
            (error as NodeJS.ErrnoException).code === "ENOENT"
        ) {
            console.error(fullFilePath);
            return new NextResponse("File not found", { status: 404 });
        }
        console.error("Error serving file:", error);
        return new NextResponse("Internal Server Error", { status: 500 });
    }
}

function getMimeType(filename: string): string | null {
    const ext = path.extname(filename).toLowerCase();
    switch (ext) {
        case ".txt":
            return "text/plain";
        case ".html":
            return "text/html";
        case ".css":
            return "text/css";
        case ".js":
            return "application/javascript";
        case ".json":
            return "application/json";
        case ".png":
            return "image/png";
        case ".jpg":
        case ".jpeg":
            return "image/jpeg";
        case ".gif":
            return "image/gif";
        case ".svg":
            return "image/svg+xml";
        case ".pdf":
            return "application/pdf";
        case ".mp3":
            return "audio/mpeg";
        case ".wav":
            return "audio/wav";
        default:
            return null;
    }
}
