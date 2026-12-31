import { NextResponse } from "next/server";
import { getActiveCategories } from "@/lib/catalog";
import { toErrorResponse } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const categories = await getActiveCategories();
    return NextResponse.json(
      {
        categories: categories.map((cat) => ({
          id: cat.id,
          slug: cat.slug,
          nameFr: cat.nameFr,
          nameAr: cat.nameAr,
          nameEn: cat.nameEn,
          descriptionFr: cat.descriptionFr,
          descriptionAr: cat.descriptionAr,
          descriptionEn: cat.descriptionEn,
          imageUrl: cat.imageUrl,
          productCount: cat._count.products,
        })),
      },
      { status: 200 },
    );
  } catch (err: unknown) {
    return toErrorResponse(err);
  }
}
