"use client";

import { useEffect, useState } from "react";
import type { CustomerListing } from "@/types/listing";
import HeroSection from "./components/HeroSection";
import CategorySection from "./components/CategorySection";
import { FoodCategory } from "@/app/generated/prisma/enums";
import FeaturedDeals from "./components/FeaturedDeals";
import NearbyDealsMap from "@/app/components/location/nearby-deals-map";
import useCustomerLocation from "@/hooks/use-customer-location";
// import UseMyLocationButton from "@/app/components/location/use-my-location-button";
import { getDistanceInKm } from "@/lib/distance";

export default function CustomerPage() {
  const [listings, setListings] = useState<CustomerListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<FoodCategory | "ALL">("ALL");
  const [viewMode, setViewMode] = useState<"list" | "map">("list");
  const { customerLocation, locationStatus, requestLocation } = useCustomerLocation();
  const [maxDistance, setMaxDistance] = useState<number | null>(null);

  useEffect(() => {
    async function fetchListings() {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch("/api/customer/listings");

        if (!response.ok) {
          throw new Error("Failed to load food listings.");
        }

        const data = await response.json();

        setListings(data.listings);
      } catch (error) {
        console.error("Customer listings error:", error);
        setError("Unable to load food listings. Please try again.");
      } finally {
        setLoading(false);
      }
    }

    fetchListings();
  }, []);


  const effectiveMaxDistance =
  locationStatus === "error" ? null : maxDistance;

const filteredListings = listings.filter((listing) => {
  const matchesSearch =
    listing.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    listing.branch.business.name
      .toLowerCase()
      .includes(searchQuery.toLowerCase());

  const matchesCategory =
    selectedCategory === "ALL" || listing.category === selectedCategory;

  const matchesDistance =
    effectiveMaxDistance === null ||
    !customerLocation ||
    (listing.branch.latitude !== null &&
      listing.branch.longitude !== null &&
      getDistanceInKm(customerLocation, {
        latitude: listing.branch.latitude,
        longitude: listing.branch.longitude,
      }) <= effectiveMaxDistance);

  return matchesSearch && matchesCategory && matchesDistance;
});

const sortedListings = customerLocation
  ? filteredListings
      .map((listing) => ({
        ...listing,
        distance:
          listing.branch.latitude !== null &&
          listing.branch.longitude !== null
            ? getDistanceInKm(customerLocation, {
                latitude: listing.branch.latitude,
                longitude: listing.branch.longitude,
              })
            : null,
      }))
      .sort((a, b) => {
        if (a.distance === null) return 1;
        if (b.distance === null) return -1;

        return a.distance - b.distance;
      })
  : filteredListings.map((listing) => ({
      ...listing,
      distance: null,
    }));

  return (
    <div className="mx-auto max-w-7xl px-4 py-2 sm:px-6 lg:px-8">
      {/* Hero Section */}
      <HeroSection searchQuery={searchQuery} onSearchChange={setSearchQuery} />
      <CategorySection
        selectedCategory={selectedCategory}
        onCategoryChange={setSelectedCategory}
      />
      <div className="mt-4 flex items-center gap-3">
  <label htmlFor="distance-filter" className="text-sm font-medium text-forest">
    Distance:
  </label>

  <select
    id="distance-filter"
    value={maxDistance ?? ""}
    onChange={(event) => {
  const distance =
    event.target.value === "" ? null : Number(event.target.value);

  setMaxDistance(distance);

  if (distance !== null && !customerLocation) {
    requestLocation();
  }
}}
    className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-charcoal outline-none focus:border-forest"
  >
    <option value="">Any distance</option>
    <option value="5">Within 5 km</option>
    <option value="10">Within 10 km</option>
    <option value="20">Within 20 km</option>
    <option value="50">Within 50 km</option>
  </select>
</div>

      {/* <div className="mt-6 flex justify-end">
  <UseMyLocationButton
    onClick={requestLocation}
    status={locationStatus}
  />
</div> */}

      <div className="mt-2 flex justify-end">
        <div className="inline-flex rounded-xl border border-gray-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setViewMode("list")}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
              viewMode === "list"
                ? "bg-forest text-white"
                : "text-muted hover:bg-gray-100"
            }`}
          >
            List View
          </button>

          <button
            type="button"
            onClick={() => setViewMode("map")}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
              viewMode === "map"
                ? "bg-forest text-white"
                : "text-muted hover:bg-gray-100"
            }`}
          >
            Map View
          </button>
        </div>
      </div>

      {viewMode === "map" ? (
        <NearbyDealsMap listings={sortedListings}customerLocation={customerLocation} />
      ) : (
        <FeaturedDeals
          listings={sortedListings}
          loading={loading}
          error={error}
        />
      )}
    </div>
  );
}
