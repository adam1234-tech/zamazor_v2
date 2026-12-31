import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { assertValidCsrf } from "@/lib/csrf";
import { toErrorResponse, ValidationError } from "@/lib/errors";
import { getStorageAdapter, MAX_UPLOAD_BYTES } from "@/lib/storage";

export async function POST(request: NextRequest) {
  try {
    const session = await requireAdmin();
    assertValidCsrf(request.headers, session.csrfToken);

    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      throw new ValidationError("Aucun fichier image reçu.");
    }
    if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
      throw new ValidationError("L'image doit faire entre 1 octet et 5 Mo.");
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const uploaded = await getStorageAdapter().uploadImage(buffer);
    return NextResponse.json(uploaded, { status: 201 });
  } catch (err: unknown) {
    return toErrorResponse(err);
  }
}
