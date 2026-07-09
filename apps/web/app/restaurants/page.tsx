import { Suspense } from "react";

async function getRestaurants() {
  const res = await fetch("http://localhost:3001/v1/restaurants", { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch restaurants");
  return res.json();
}

export default async function RestaurantsPage() {
  const restaurants = await getRestaurants();

  return (
    <main className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-6xl mx-auto px-4">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Рестораны</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {restaurants.map((restaurant: any) => (
            <div key={restaurant.id} className="bg-white rounded-xl shadow-sm p-6 hover:shadow-md transition-shadow">
              <h2 className="text-xl font-semibold text-gray-900 mb-2">{restaurant.name}</h2>
              <p className="text-gray-600 mb-4">{restaurant.city}, {restaurant.district}</p>
              <div className="flex flex-wrap gap-2 mb-4">
                {restaurant.cuisines?.map((cuisine: string) => (
                  <span key={cuisine} className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm">
                    {cuisine}
                  </span>
                ))}
              </div>
              {restaurant.averageCheck && (
                <p className="text-gray-500 text-sm">Средний чек: {restaurant.averageCheck} сум</p>
              )}
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
