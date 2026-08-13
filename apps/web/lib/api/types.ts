import type { components } from "./schema";

/** Typed aliases over the generated OpenAPI contracts (single source of truth). */
export type Restaurant = components["schemas"]["Restaurant"];
export type Cuisine = components["schemas"]["Cuisine"];
export type FloorLayout = components["schemas"]["FloorLayout"];
export type FloorTable = components["schemas"]["Table"];
export type TableShape = NonNullable<FloorTable["shape"]>;
export type TableStatus = NonNullable<FloorTable["status"]>;
export type AvailabilityResponse = components["schemas"]["AvailabilityResponse"];
export type BookingHold = components["schemas"]["BookingHold"];
export type Booking = components["schemas"]["Booking"];
export type GuestBooking = components["schemas"]["GuestBooking"];
export type GuestBookingsResponse = components["schemas"]["GuestBookingsResponse"];

/** How a single table should be presented on the guest floor-plan map. */
export type TablePresentation = "available" | "occupied" | "unavailable" | "selected";
