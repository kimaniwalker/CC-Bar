import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Text } from "@/components/ds/Text";
import { ProductAddToCart } from "@/components/client/Shop/ProductAddToCart";
import { ProductPrice } from "@/components/client/Shop/ProductPrice";
import { getUserRecipe } from "@/utils/Recipes/getUserRecipe";

export const metadata = { title: "My Recipe" };

export default function RecipePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main
          className="min-h-screen bg-neutral-50 px-4 py-10 sm:px-6"
          role="status"
          aria-label="Loading your recipe"
          aria-busy="true"
        >
          <div className="mx-auto max-w-4xl animate-pulse">
            <div className="h-4 w-24 rounded bg-neutral-200" />
            <div className="mt-4 h-9 w-2/3 rounded bg-neutral-200" />
            <div className="mt-8 grid gap-6 md:grid-cols-2">
              <section className="rounded-2xl border border-neutral-200 bg-white p-6">
                <div className="h-6 w-40 rounded bg-neutral-200" />
                <div className="mt-4 divide-y divide-neutral-100">
                  {Array.from({ length: 4 }, (_, index) => (
                    <div
                      key={index}
                      className="flex justify-between gap-4 py-4"
                    >
                      <div className="h-4 w-2/3 rounded bg-neutral-200" />
                      <div className="h-4 w-10 rounded bg-neutral-200" />
                    </div>
                  ))}
                </div>
              </section>
              <section className="rounded-2xl border border-neutral-200 bg-white p-6">
                <div className="h-6 w-32 rounded bg-neutral-200" />
                <div className="mt-5 h-5 w-2/3 rounded bg-neutral-200" />
                <div className="mt-4 h-4 w-full rounded bg-neutral-200" />
                <div className="mt-2 h-4 w-5/6 rounded bg-neutral-200" />
                <div className="mt-6 h-10 w-36 rounded bg-neutral-200" />
              </section>
            </div>
          </div>
        </main>
      }
    >
      <RecipeContent params={params} />
    </Suspense>
  );
}

async function RecipeContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const recipe = await getUserRecipe(id);
  if (!recipe) notFound();

  const ingredients = recipe.recipe_ingredients ?? [];
  const availableIngredients = ingredients.flatMap(
    ({ ingredients: ingredient, percentage }) =>
      ingredient &&
      ingredient.active !== false &&
      ingredient.name.trim() &&
      percentage != null &&
      Number.isFinite(Number(percentage))
        ? [
            {
              name: ingredient.name,
              type: ingredient.ingredient_type,
              unit: ingredient.unit,
              percentage: Number(percentage),
            },
          ]
        : [],
  );
  const canReorder =
    ingredients.length > 0 &&
    availableIngredients.length === ingredients.length;
  const sizeOptions =
    recipe.product?.product_option_groups?.filter(
      (group) => group.name.trim().toLowerCase() === "size",
    ) ?? [];

  return (
    <main className="min-h-screen bg-neutral-50 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-4xl">
        <Link
          href="/recipes"
          className="text-sm text-neutral-600 hover:text-black"
        >
          <Text size="sm" as="span">
            &larr; My recipes
          </Text>
        </Link>
        <Text
          size="xxl"
          as="h1"
          className="mt-4 text-3xl font-bold text-neutral-900"
        >
          {recipe.name}
        </Text>
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <section className="rounded-2xl border border-neutral-200 bg-white p-6">
            <Text size="md" as="h2" className="text-lg font-semibold">
              Your ingredients
            </Text>
            {ingredients.length === 0 ? (
              <Text size="sm" as="p" className="mt-4 text-neutral-600">
                Ingredients are unavailable.
              </Text>
            ) : (
              <ul className="mt-4 divide-y divide-neutral-100">
                {ingredients.map((item, index) => (
                  <li
                    key={index}
                    className="flex justify-between gap-4 py-3 text-sm"
                  >
                    <Text size="sm" as="span">
                      {item.ingredients?.name ?? "Unavailable ingredient"}
                    </Text>
                    <Text size="sm" as="span">
                      {item.percentage}%
                    </Text>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-2xl border border-neutral-200 bg-white p-6">
            <Text size="md" as="h2" className="text-lg font-semibold">
              Make it again
            </Text>
            {recipe.product ? (
              <>
                <Text size="base" as="p" className="mt-3 text-base font-medium">
                  {recipe.product.name}
                </Text>
                <div className="mt-2">
                  <ProductPrice
                    price={recipe.product.price}
                    sale_price={recipe.product.sale_price}
                    on_sale={recipe.product.on_sale}
                    product_option_groups={sizeOptions}
                    hidePrice
                  />
                </div>
                <Text size="sm" as="p" className="my-4 text-neutral-600">
                  {sizeOptions.some((group) =>
                    group.product_options.some((option) => option.active),
                  ) && "Choose your size. "}
                  Current shop pricing applies; your saved recipe stays the
                  same.
                </Text>
                {canReorder ? (
                  <ProductAddToCart
                    product={{
                      ...recipe.product,
                      product_option_groups: sizeOptions,
                    }}
                    recipe={{
                      id: recipe.id,
                      name: recipe.name,
                      ingredients: availableIngredients,
                    }}
                  />
                ) : (
                  <Text size="sm" as="p" role="alert" className="text-red-600">
                    Some recipe ingredients are unavailable. Please contact the
                    store to reorder.
                  </Text>
                )}
              </>
            ) : (
              <Text size="sm" as="p" role="alert" className="mt-4 text-red-600">
                This product is unavailable. Please contact the store to
                reorder.
              </Text>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
