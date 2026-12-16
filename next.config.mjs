import { imageConfig } from "./src/config/images.mjs";

const readPositiveNumber = (value) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
};

const uploadMaxImageMb =
    readPositiveNumber(process.env.UPLOAD_MAX_IMAGE_MB) ?? 10;
const uploadMaxDocumentMb =
    readPositiveNumber(process.env.UPLOAD_MAX_DOCUMENT_MB) ?? 25;
const proxyClientMaxBodySizeMb =
    Math.max(uploadMaxImageMb, uploadMaxDocumentMb) + 1;

/** @type {import('next').NextConfig} */
const nextConfig = {
    allowedDevOrigins: [
        "freedom.tail167e0.ts.net",
        "kantarimulak.tail167e0.ts.net",
    ],
    experimental: {
        inlineCss: true,
        // Must be >= the largest upload limit because proxy buffers request bodies.
        // +1 MB leaves room for multipart/form-data overhead.
        proxyClientMaxBodySize: `${proxyClientMaxBodySizeMb}mb`,
    },
    async redirects() {
        return [
            {
                source: "/about-us",
                destination: "/about",
                permanent: true,
            },
            {
                source: "/singleBlogDetails/:slug",
                destination: "/article/:slug",
                permanent: true,
            },
            {
                source: "/authorDetails/:slug",
                destination: "/author/:slug",
                permanent: true,
            },
            {
                source: "/staticPage/contact-us",
                destination: "/contact",
                permanent: false,
            },
            {
                source: "/staticPage/about-us",
                destination: "/about",
                permanent: false,
            },
            {
                source: "/staticPage/submission-guidelines",
                destination: "/submission-guidelines",
                permanent: false,
            },
        ];
    },
    images: {
        remotePatterns: imageConfig.remotePatterns,
        dangerouslyAllowLocalIP: true,
    },
    reactCompiler: true,
};

export default nextConfig;
