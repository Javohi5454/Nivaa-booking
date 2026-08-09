import { redirect } from "next/navigation";

/**
 * Быстрое бронирование ведёт на единый гостевой флоу:
 * список ресторанов -> схема зала -> BookingPanel (5 шагов).
 * Раньше здесь был отдельный сырой флоу, расходившийся по стилю и логике.
 */
export default function BookingPage() {
  redirect("/restaurants");
}
