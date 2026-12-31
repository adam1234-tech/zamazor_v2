import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { assertValidCsrf } from "@/lib/csrf";
import { prisma } from "@/lib/db";
import { NotFoundError, toErrorResponse } from "@/lib/errors";
import { addressSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

const deleteAddressSchema = z.object({
  id: z.string().trim().min(1),
});

export async function GET() {
  try {
    const session = await requireUser();
    const addresses = await prisma.address.findMany({
      where: { userId: session.user.id },
      orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
    });
    return NextResponse.json({ addresses }, { status: 200 });
  } catch (err: unknown) {
    return toErrorResponse(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireUser();
    assertValidCsrf(request.headers, session.csrfToken);

    const parsed = addressSchema.parse(await request.json());

    const created = await prisma.$transaction(async (tx) => {
      if (parsed.isDefault) {
        await tx.address.updateMany({
          where: { userId: session.user.id },
          data: { isDefault: false },
        });
      }

      return tx.address.create({
        data: {
          userId: session.user.id,
          label: parsed.label,
          fullName: parsed.fullName,
          phoneNormalized: parsed.phone,
          city: parsed.city,
          neighborhood: parsed.neighborhood,
          street: parsed.street,
          notes: parsed.notes ? parsed.notes : null,
          isDefault: parsed.isDefault,
        },
      });
    });

    return NextResponse.json({ address: created }, { status: 201 });
  } catch (err: unknown) {
    return toErrorResponse(err);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await requireUser();
    assertValidCsrf(request.headers, session.csrfToken);

    const { id } = deleteAddressSchema.parse(await request.json());
    const result = await prisma.address.deleteMany({
      where: { id, userId: session.user.id },
    });
    if (result.count === 0) {
      throw new NotFoundError("Adresse introuvable.");
    }
    return NextResponse.json({ deleted: true, id }, { status: 200 });
  } catch (err: unknown) {
    return toErrorResponse(err);
  }
}
