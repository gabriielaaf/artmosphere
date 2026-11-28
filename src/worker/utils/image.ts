export const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

interface ImageFormat {
    extension: string;
    contentType: string;
}

export async function validateImage(
    file: File
): Promise<ImageFormat | null> {
    if (file.size === 0 || file.size > MAX_IMAGE_SIZE) {
        return null;
    }

    const bytes = new Uint8Array(
        await file.slice(0, 12).arrayBuffer()
    );

    // JPEG
    if (
        file.type === "image/jpeg" &&
        bytes[0] === 0xff &&
        bytes[1] === 0xd8 &&
        bytes[2] === 0xff
    ) {
        return {
            extension: "jpg",
            contentType: "image/jpeg",
        };
    }

    // PNG
    const pngSignature = [
        0x89, 0x50, 0x4e, 0x47,
        0x0d, 0x0a, 0x1a, 0x0a,
    ];

    if (
        file.type === "image/png" &&
        pngSignature.every((byte, index) => bytes[index] === byte)
    ) {
        return {
            extension: "png",
            contentType: "image/png",
        };
    }

    // WebP
    if (
        file.type === "image/webp" &&
        String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
        String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
    ) {
        return {
            extension: "webp",
            contentType: "image/webp",
        };
    }

    return null;
}

export async function getStoredImage(
    media: R2Bucket,
    imageKey: string
): Promise<Response | null> {
    const object = await media.get(imageKey);

    if (!object) {
        return null;
    }

    const headers = new Headers();

    object.writeHttpMetadata(headers);

    headers.set("Cache-Control", "private, no-store");
    headers.set("X-Content-Type-Options", "nosniff");

    return new Response(object.body, { headers });
}