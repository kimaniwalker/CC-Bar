import { ArrowDown, ArrowRight, Droplets, Sparkles, Sun } from "lucide-react";
import { ProductAddToCart } from "@/components/client/Shop/ProductAddToCart";
import { ProductWithOptions } from "@/types/Product";
import { createClient } from "@/utils/supabase/server";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";

const featuredProduct = {
  id: "558b5c2d-8f2d-4fc4-b359-c6c45487c897",
  name: "Moo Butter",
  category: "Whipped body butter",
  description:
    "A little escape for your everyday. Meet a cloud-soft body butter inspired by sun-soaked days and slow, easy moments.",
  image: "/islano7.png",
  imageAlt: "Jars of Isla No. 7 whipped body butter",
  notes: ["Coconut", "Minty lime", "Verbena"],
};

export const metadata: Metadata = {
  title: `${featuredProduct.name}`,
  description:
    "Discover a a cloud-soft body butter inspired by sun-soaked days and slow, easy moments.",
};

async function FeaturedPurchase() {
  const supabase = await createClient();
  const { data: product, error } = await supabase
    .from("products")
    .select("*, product_option_groups (*, product_options (*))")
    .eq("id", featuredProduct.id)
    .maybeSingle();

  if (error) {
    console.error("Error fetching featured product:", error);
    throw new Error("Failed to fetch featured product");
  }

  return product ? (
    <ProductAddToCart product={product as ProductWithOptions} />
  ) : (
    <p className="text-sm text-[#66695f]">
      This featured product is currently unavailable.
    </p>
  );
}

export default function FeaturedPage() {
  return (
    <main className="bg-[#f8f6f1] text-[#22241f]">
      <div className="border-b border-[#e5e2d9] px-5 py-3 text-center text-[10px] font-semibold uppercase tracking-[0.2em] text-[#676a5d] sm:text-xs">
        A little luxury, made for everyday
      </div>

      <section className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-12 sm:px-8 sm:py-16 lg:grid-cols-2 lg:gap-16 lg:px-12 lg:py-20">
        <div className="order-2 max-w-xl lg:order-1">
          <div className="mb-6 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#697766]">
            <span className="h-px w-8 bg-[#8c9a83]" />
            The featured edit
          </div>
          <p className="mb-3 text-sm font-medium uppercase tracking-[0.16em] text-[#76786e]">
            {featuredProduct.category}
          </p>
          <h1 className="font-serif text-6xl leading-[0.95] tracking-tight sm:text-7xl xl:text-8xl">
            Your everyday
            <br />
            <span className="italic text-[#81917a]">escape.</span>
          </h1>
          <p className="mt-7 font-serif text-2xl sm:text-3xl">
            {featuredProduct.name}
          </p>
          <p className="mt-4 max-w-md text-base leading-7 text-[#66695f] sm:text-lg">
            {featuredProduct.description}
          </p>

          <div className="mt-6 max-w-md">
            <Suspense
              fallback={
                <p className="text-sm text-[#66695f]">
                  Loading product availability...
                </p>
              }
            >
              <FeaturedPurchase />
            </Suspense>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/shop"
              className="inline-flex min-h-13 items-center justify-center gap-4 bg-[#242a22] px-7 text-sm font-semibold text-white transition-colors hover:bg-[#465344] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#242a22]"
            >
              Explore the shop <ArrowRight size={17} aria-hidden="true" />
            </Link>
            <Link
              href="#the-details"
              className="inline-flex min-h-13 items-center justify-center gap-3 border border-[#c8cdc1] px-7 text-sm font-semibold transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#242a22]"
            >
              The details <ArrowDown size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="order-1 lg:order-2">
          <div className="relative overflow-hidden bg-[#e7eae1] p-5 sm:p-8">
            <div className="absolute left-5 top-5 z-10 bg-[#f8f6f1] px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#596657] sm:left-8 sm:top-8">
              In the spotlight
            </div>
            <div className="relative aspect-square overflow-hidden bg-white">
              <Image
                src={featuredProduct.image}
                alt={featuredProduct.imageAlt}
                fill
                priority
                sizes="(max-width: 1023px) 90vw, 45vw"
                className="object-cover"
              />
            </div>
            <div className="flex items-center justify-between gap-4 pt-5 text-xs uppercase tracking-[0.16em] text-[#5e6b5b]">
              <span>Candle Cow Bar</span>
              <span>Made for your moment</span>
            </div>
          </div>
        </div>
      </section>

      <section
        id="the-details"
        className="scroll-mt-8 border-t border-[#e5e2d9] bg-[#eeefe8] px-5 py-16 sm:px-8 sm:py-20"
      >
        <div className="mx-auto max-w-7xl lg:px-4">
          <div className="grid gap-8 lg:grid-cols-[1fr_1.2fr] lg:gap-20">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#697766]">
                A moment for yourself
              </p>
              <h2 className="mt-4 max-w-md font-serif text-4xl leading-tight sm:text-5xl">
                A little softness goes a long way.
              </h2>
            </div>
            <div>
              <p className="max-w-xl text-base leading-7 text-[#66695f]">
                Inspired by tropical days, Isla No. 7 brings together creamy
                mango and shea butters with a bright, refreshing fragrance.
                Consider it your invitation to slow down and savor the moment.
              </p>
              <div className="mt-8 grid gap-6 border-t border-[#d4d9ce] pt-7 sm:grid-cols-3">
                <div>
                  <Sun
                    className="mb-3 text-[#71816b]"
                    size={22}
                    aria-hidden="true"
                  />
                  <h3 className="text-sm font-semibold">A tropical mood</h3>
                  <p className="mt-2 text-sm leading-6 text-[#66695f]">
                    A bright escape, no passport required.
                  </p>
                </div>
                <div>
                  <Droplets
                    className="mb-3 text-[#71816b]"
                    size={22}
                    aria-hidden="true"
                  />
                  <h3 className="text-sm font-semibold">Cloud-soft texture</h3>
                  <p className="mt-2 text-sm leading-6 text-[#66695f]">
                    A creamy body butter for your daily ritual.
                  </p>
                </div>
                <div>
                  <Sparkles
                    className="mb-3 text-[#71816b]"
                    size={22}
                    aria-hidden="true"
                  />
                  <h3 className="text-sm font-semibold">The scent</h3>
                  <p className="mt-2 text-sm leading-6 text-[#66695f]">
                    {featuredProduct.notes.join(" · ")}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="px-5 py-16 text-center sm:px-8 sm:py-20">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#697766]">
          Find your next favorite
        </p>
        <h2 className="mt-4 font-serif text-4xl sm:text-5xl">
          Make a little room for you.
        </h2>
        <p className="mx-auto mt-4 max-w-md text-base leading-7 text-[#66695f]">
          Explore more candles, body care, and fragrances from Candle Cow Bar.
        </p>
        <Link
          href="/shop"
          className="mt-7 inline-flex min-h-13 items-center justify-center gap-4 bg-[#242a22] px-7 text-sm font-semibold text-white transition-colors hover:bg-[#465344] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#242a22]"
        >
          Explore the shop <ArrowRight size={17} aria-hidden="true" />
        </Link>
      </section>
    </main>
  );
}
