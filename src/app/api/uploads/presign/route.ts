import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import {
  ALLOWED_IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  getR2Bucket,
  getR2Client,
  getR2PublicUrl,
  isR2Configured,
  type AllowedImageType,
} from "@/lib/r2";
import { getVendorSession } from "@/lib/vendor";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const session = await getVendorSession();
  if (!session) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (!isR2Configured()) {
    return NextResponse.json({ error: "Image storage is not configured." }, { status: 503 });
  }

  try {
    const body = await req.json();
    const { filename, contentType, size } = body;

    if (typeof contentType !== "string" || !(contentType in ALLOWED_IMAGE_TYPES)) {
      return NextResponse.json(
        { error: "Unsupported image type. Use JPEG, PNG, WebP, AVIF or GIF." },
        { status: 400 }
      );
    }

    const parsedSize = Number(size);
    if (!Number.isFinite(parsedSize) || parsedSize <= 0 || parsedSize > MAX_IMAGE_BYTES) {
      return NextResponse.json(
        { error: `Image must be between 1 byte and ${MAX_IMAGE_BYTES / (1024 * 1024)} MB.` },
        { status: 400 }
      );
    }

    const extension = ALLOWED_IMAGE_TYPES[contentType as AllowedImageType];
    const base = String(filename ?? "image")
      .replace(/\.[^.]+$/, "")
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60);
    const key = `products/${base || "image"}-${Date.now()}-${randomUUID()}.${extension}`;

    const uploadUrl = await getSignedUrl(
      getR2Client(),
      new PutObjectCommand({
        Bucket: getR2Bucket(),
        Key: key,
        ContentType: contentType,
        ContentLength: parsedSize,
      }),
      { expiresIn: 300 }
    );

    return NextResponse.json({
      uploadUrl,
      publicUrl: getR2PublicUrl(key),
      key,
    });
  } catch {
    return NextResponse.json({ error: "Failed to prepare upload." }, { status: 500 });
  }
}
