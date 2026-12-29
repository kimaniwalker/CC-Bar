import {
  Categories,
  CategorySkeleton,
} from "@/components/client/Shop/Categories";
import {
  CategoryBanner,
  CategoryBannerSkeleton,
} from "@/components/client/Shop/CategoryBanner";
import ProductGrid from "@/components/client/Shop/ProductGrid";
import ProductGridSkeleton from "@/components/client/Shop/ProductGridSkeleton";
import { ProductFilters } from "@/components/client/Shop/ProductFilters";
import { getProducts } from "@/utils/Shop/getProducts";
import { Suspense } from "react";
import { Metadata } from "next";
import Loading from "./loading";

export const metadata: Metadata = {
  title: "Shop",
  description: "Shop luxury candles, soaps, body care, and home fragrances.",
};

type ShopPageProps = {
  searchParams: Promise<{
    query?: string;
    category?: string;
    sort?: string;
    price?: string;
    scent?: string;
    size?: string;
  }>;
};

export default function Page(props: ShopPageProps) {
  return (
    <Suspense fallback={<Loading />}>
      <ShopContent {...props} />
    </Suspense>
  );
}

async function ShopContent({ searchParams }: ShopPageProps) {
  const params = await searchParams;
  const query = params.query ?? params.category ?? "";
  const sort = params.sort ?? "";

  const products = await getProducts(query, sort, {
    price: params.price,
    scent: params.scent,
    size: params.size,
  });

  return (
    <>
      <Suspense fallback={<CategorySkeleton />}>
        <Categories selectedCategory={query} />
      </Suspense>
      <Suspense fallback={<CategoryBannerSkeleton />}>
        <CategoryBanner
          product_count={products.length}
          selectedCategory={query || "All Products"}
        />
      </Suspense>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Filter + Product Grid Layout */}
        <div className="lg:grid lg:grid-cols-[280px_1fr] lg:gap-8 xl:gap-12">
          {/* Filters Sidebar */}
          <aside className="mb-8 lg:mb-0">
            <ProductFilters />
          </aside>

          {/* Products */}
          <main className="min-w-0">
            <Suspense fallback={<ProductGridSkeleton />}>
              <ProductGrid products={products} />
            </Suspense>
          </main>
        </div>
      </div>
    </>
  );
}
