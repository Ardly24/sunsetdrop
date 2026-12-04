
"use client";

import { useState } from "react";

interface CustomerLocation {
  latitude: number;
  longitude: number;
}

type LocationStatus = "idle" | "loading" | "success" | "error";

export default function useCustomerLocation() {
  const [customerLocation, setCustomerLocation] =
    useState<CustomerLocation | null>(null);

  const [locationStatus, setLocationStatus] =
    useState<LocationStatus>("idle");

  function requestLocation() {
    if (!navigator.geolocation) {
      setLocationStatus("error");
      return;
    }

    setLocationStatus("loading");

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCustomerLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });

        setLocationStatus("success");
      },
      (error) => {
        console.error("Location error:", error);
        setLocationStatus("error");
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000,
      }
    );
  }

  return {
    customerLocation,
    locationStatus,
    requestLocation,
  };
}
