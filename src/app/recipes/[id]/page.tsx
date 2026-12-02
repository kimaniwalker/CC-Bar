import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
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
    <Suspense fallback={<div className="p-8">Loading your recipe...</div>}>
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
          &larr; My recipes
        </Link>
        <h1 className="mt-4 text-3xl font-bold text-neutral-900">
          {recipe.name}
        </h1>
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <section className="rounded-2xl border border-neutral-200 bg-white p-6">
            <h2 className="text-lg font-semibold">Your ingredients</h2>
            {ingredients.length === 0 ? (
              <p className="mt-4 text-sm text-neutral-600">
                Ingredients are unavailable.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-neutral-100">
                {ingredients.map((item, index) => (
                  <li
                    key={index}
                    className="flex justify-between gap-4 py-3 text-sm"
                  >
                    <span>
                      {item.ingredients?.name ?? "Unavailable ingredient"}
                    </span>
                    <span>{item.percentage}%</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-2xl border border-neutral-200 bg-white p-6">
            <h2 className="text-lg font-semibold">Make it again</h2>
            {recipe.product ? (
              <>
                <p className="mt-3 font-medium">{recipe.product.name}</p>
                <div className="mt-2">
                  <ProductPrice
                    price={recipe.product.price}
                    sale_price={recipe.product.sale_price}
                    on_sale={recipe.product.on_sale}
                    product_option_groups={sizeOptions}
                  />
                </div>
                <p className="my-4 text-sm text-neutral-600">
                  {sizeOptions.some((group) =>
                    group.product_options.some((option) => option.active),
                  ) && "Choose your size. "}
                  Current shop pricing applies; your saved recipe stays the
                  same.
                </p>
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
                  <p role="alert" className="text-sm text-red-600">
                    Some recipe ingredients are unavailable. Please contact the
                    store to reorder.
                  </p>
                )}
              </>
            ) : (
              <p role="alert" className="mt-4 text-sm text-red-600">
                This product is unavailable. Please contact the store to
                reorder.
              </p>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
