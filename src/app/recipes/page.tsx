import Link from "next/link";
import { Suspense } from "react";
import { Text } from "@/components/ds/Text";
import { getUserRecipes } from "@/utils/Recipes/getUserRecipes";

export const metadata = { title: "My Recipes" };

export default function RecipesPage() {
  return (
    <Suspense
      fallback={
        <main
          className="min-h-screen bg-neutral-50 px-4 py-10 sm:px-6"
          role="status"
          aria-label="Loading your recipes"
          aria-busy="true"
        >
          <div className="mx-auto max-w-5xl animate-pulse">
            <div className="h-4 w-24 rounded bg-neutral-200" />
            <div className="mt-4 h-9 w-48 rounded bg-neutral-200" />
            <div className="mt-2 h-5 w-72 max-w-full rounded bg-neutral-200" />
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }, (_, index) => (
                <div
                  key={index}
                  className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm"
                >
                  <div className="h-6 w-3/4 rounded bg-neutral-200" />
                  <div className="mt-3 h-4 w-1/2 rounded bg-neutral-200" />
                  <div className="mt-6 h-4 w-28 rounded bg-neutral-200" />
                </div>
              ))}
            </div>
          </div>
        </main>
      }
    >
      <RecipesContent />
    </Suspense>
  );
}

async function RecipesContent() {
  const recipes = await getUserRecipes();

  return (
    <main className="min-h-screen bg-neutral-50 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-5xl">
        <Link
          href="/profile/overview"
          className="text-sm text-neutral-600 hover:text-black"
        >
          <Text size="sm" as="span">
            &larr; My account
          </Text>
        </Link>
        <Text
          size="xxl"
          as="h1"
          className="mt-4 text-3xl font-bold text-neutral-900"
        >
          My Recipes
        </Text>
        <Text size="base" as="p" className="mt-2 text-base text-neutral-600">
          Your creations, ready to make again.
        </Text>

        {recipes.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-neutral-200 bg-white p-8">
            <Text size="base" as="p" className="font-semibold">
              You don&apos;t have any saved recipes yet.
            </Text>
            <Text size="sm" as="p" className="mt-2 text-neutral-600">
              Visit us to create a recipe and have it saved to your account.
            </Text>
          </div>
        ) : (
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recipes.map((recipe) => (
              <li key={recipe.id}>
                <Link
                  href={`/recipes/${recipe.id}`}
                  className="block h-full rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm transition hover:border-neutral-400"
                >
                  <Text
                    size="md"
                    as="h2"
                    className="text-lg font-semibold text-neutral-900"
                  >
                    {recipe.name}
                  </Text>
                  {recipe.product && (
                    <Text size="sm" as="p" className="mt-2 text-neutral-600">
                      {recipe.product.name}
                    </Text>
                  )}
                  <Text
                    size="sm"
                    as="span"
                    className="mt-4 inline-block font-medium"
                  >
                    View recipe &rarr;
                  </Text>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
