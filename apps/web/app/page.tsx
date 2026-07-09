export default function Home() {
  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="max-w-md w-full bg-white shadow-lg rounded-lg p-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Nivaa Booking</h1>
        <p className="text-gray-600 mb-6">
          Платформа для бронирования ресторанов. Выберите ресторан и забронируйте столик.
        </p>
        <a
          href="/restaurants"
          className="block w-full text-center bg-black text-white rounded-lg py-3 px-4 hover:bg-gray-800 transition-colors"
        >
          Найти ресторан
        </a>
      </div>
    </main>
  );
}
