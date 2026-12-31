import { NextRequest, NextResponse } from "next/server";
import { getProductBySlug } from "@/lib/catalog";
import { NotFoundError, toErrorResponse } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await context.params;
    const data = await getProductBySlug(slug);
    if (!data) {
      throw new NotFoundError("Product not found");
    }

    return NextResponse.json(
      {
        product: {
          ...data.product,
          ratingAvg: Number(data.product.ratingAvg),
        },
        related: data.related,
      },
      { status: 200 },
    );
  } catch (err: unknown) {
    return toErrorResponse(err);
  }
}
