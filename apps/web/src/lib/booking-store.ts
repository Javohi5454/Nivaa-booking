"use client";

import { create } from "zustand";

export type BookingStep = "slot" | "table" | "details" | "hold" | "done";

interface BookingState {
  date: string;
  time: string;
  partySize: number;
  duration: number;
  selectedTableId: string | null;
  step: BookingStep;
  setDate: (date: string) => void;
  setTime: (time: string) => void;
  setPartySize: (size: number) => void;
  setDuration: (minutes: number) => void;
  selectTable: (tableId: string | null) => void;
  setStep: (step: BookingStep) => void;
  reset: (defaults: { date: string; time: string; partySize: number }) => void;
}

export const useBookingStore = create<BookingState>((set) => ({
  date: "",
  time: "",
  partySize: 2,
  duration: 120,
  selectedTableId: null,
  step: "slot",
  setDate: (date) => set({ date }),
  setTime: (time) => set({ time }),
  setPartySize: (partySize) => set({ partySize }),
  setDuration: (duration) => set({ duration }),
  selectTable: (selectedTableId) => set({ selectedTableId }),
  setStep: (step) => set({ step }),
  reset: (defaults) =>
    set({
      ...defaults,
      duration: 120,
      selectedTableId: null,
      step: "slot",
    }),
}));
