import Link from "next/link";
import { Suspense } from "react";
import { getUserRecipes } from "@/utils/Recipes/getUserRecipes";

export const metadata = { title: "My Recipes" };

export default function RecipesPage() {
  return (
    <Suspense fallback={<div className="p-8">Loading your recipes...</div>}>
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
          &larr; My account
        </Link>
        <h1 className="mt-4 text-3xl font-bold text-neutral-900">My Recipes</h1>
        <p className="mt-2 text-neutral-600">
          Your creations, ready to make again.
        </p>

        {recipes.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-neutral-200 bg-white p-8">
            <p className="font-semibold">
              You don&apos;t have any saved recipes yet.
            </p>
            <p className="mt-2 text-sm text-neutral-600">
              Visit us to create a recipe and have it saved to your account.
            </p>
          </div>
        ) : (
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recipes.map((recipe) => (
              <li key={recipe.id}>
                <Link
                  href={`/recipes/${recipe.id}`}
                  className="block h-full rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm transition hover:border-neutral-400"
                >
                  <h2 className="text-lg font-semibold text-neutral-900">
                    {recipe.name}
                  </h2>
                  {recipe.product && (
                    <p className="mt-2 text-sm text-neutral-600">
                      {recipe.product.name}
                    </p>
                  )}
                  <span className="mt-4 inline-block text-sm font-medium">
                    View recipe &rarr;
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
