"use client";

import { useEffect, useRef } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { CustomerListing } from "@/types/listing";
import { getDistanceInKm } from "@/lib/distance";

interface NearbyDealsMapProps {
  listings: CustomerListing[];
  customerLocation: {
    latitude: number;
    longitude: number;
  } | null;
}

export default function NearbyDealsMap({
  listings,
  customerLocation,
}: NearbyDealsMapProps) {
  const mapContainer = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const customerMarkerRef = useRef<maplibregl.Marker | null>(null);

  useEffect(() => {
    if (!mapContainer.current) return;

    maplibregl.setWorkerUrl(
      new URL(
        "maplibre-gl/dist/maplibre-gl-worker.mjs",
        import.meta.url,
      ).toString(),
    );

    const map = new maplibregl.Map({
      container: mapContainer.current,
      style: "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json",
      center: [28.0473, -26.2041],
      zoom: 10,
    });

    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl(), "top-right");

    return () => {
      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current = [];
      mapRef.current = null;
      map.remove();
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;

    if (!map || !customerLocation) return;

    map.flyTo({
      center: [customerLocation.longitude, customerLocation.latitude],
      zoom: 12,
      duration: 1500,
    });
  }, [customerLocation]);

  useEffect(() => {
    const map = mapRef.current;

    if (!map || !customerLocation) return;

    const markerElement = document.createElement("div");

    markerElement.style.width = "18px";
    markerElement.style.height = "18px";
    markerElement.style.backgroundColor = "#3884FF";
    markerElement.style.border = "3px solid white";
    markerElement.style.borderRadius = "50%";
    markerElement.style.boxShadow = "0 0 0 8px rgba(56, 132, 255, 0.2)";

    customerMarkerRef.current?.remove();

    customerMarkerRef.current = new maplibregl.Marker({
      element: markerElement,
    })
      .setLngLat([customerLocation.longitude, customerLocation.latitude])
      .addTo(map);

    return () => {
      customerMarkerRef.current?.remove();
      customerMarkerRef.current = null;
    };
  }, [customerLocation]);

  useEffect(() => {
    const map = mapRef.current;

    if (!map) return;

    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current = [];

    const branches = new Map<
      string,
      {
        latitude: number;
        longitude: number;
        businessName: string;
        distance: number | null;
        listings: {
          id: string;
          title: string;
          price: number | string;
          type: "DISCOUNTED" | "DONATION";
        }[];
      }
    >();

    listings.forEach((listing) => {
      const { latitude, longitude, id } = listing.branch;

      if (
        latitude === null ||
        longitude === null ||
        !Number.isFinite(latitude) ||
        !Number.isFinite(longitude)
      ) {
        return;
      }

      const existingBranch = branches.get(id);

      if (existingBranch) {
        existingBranch.listings.push({
          id: listing.id,
          title: listing.title,
          price: listing.price,
          type: listing.type,
        });
      } else {
        branches.set(id, {
          latitude,
          longitude,
          businessName: listing.branch.business.name,
          distance: customerLocation
            ? getDistanceInKm(customerLocation, {
                latitude,
                longitude,
              })
            : null,
          listings: [
            {
              id: listing.id,
              title: listing.title,
              price: listing.price,
              type: listing.type,
            },
          ],
        });
      }
    });

    branches.forEach((branch) => {
      const popupContent = document.createElement("div");

      const heading = document.createElement("strong");
      heading.textContent = branch.businessName;
      popupContent.appendChild(heading);

      if (branch.distance !== null) {
  const distance = document.createElement("p");

  distance.textContent = `${branch.distance.toFixed(1)} km away`;
  distance.style.margin = "4px 0 8px";
  distance.style.fontSize = "12px";
  distance.style.fontWeight = "600";
  distance.style.color = "#173D32";

  popupContent.appendChild(distance);
}

      const list = document.createElement("ul");
      list.style.margin = "6px 0 0";
      list.style.paddingLeft = "10px";

      branch.listings.forEach((listing) => {
        const item = document.createElement("li");

        const price =
          listing.type === "DONATION"
            ? "Free"
            : new Intl.NumberFormat("en-ZA", {
                style: "currency",
                currency: "ZAR",
                minimumFractionDigits: 0,
                maximumFractionDigits: 2,
              }).format(Number(listing.price));

        const link = document.createElement("a");
        link.href = `/customer/listings/${listing.id}`;
        link.textContent = `${listing.title} - ${price}`;
        link.style.display = "block";
        link.style.padding = "8px 6px";
        link.style.borderRadius = "8px";
        link.style.color = "#173D32";
        link.style.textDecoration = "none";
        link.style.transition = "background-color 150ms ease, color 150ms ease";
        link.style.fontWeight = "500";

        link.addEventListener("mouseenter", () => {
          link.style.backgroundColor = "#FFF9F0";
          link.style.color = "#F5A64A";
        });

        link.addEventListener("mouseleave", () => {
          link.style.backgroundColor = "transparent";
          link.style.color = "#173D32";
        });

        item.appendChild(link);
        list.appendChild(item);
      });

      popupContent.appendChild(list);

      const popup = new maplibregl.Popup({ offset: 4 }).setDOMContent(
        popupContent,
      );

      const marker = new maplibregl.Marker()
        .setLngLat([branch.longitude, branch.latitude])
        .setPopup(popup)
        .addTo(map);

      // Show popup when hovering over the marker.
      marker.getElement().addEventListener("mouseenter", () => {
        marker.togglePopup();
      });

      markersRef.current.push(marker);
    });
  }, [listings, customerLocation]);

  return (
    <div
      ref={mapContainer}
      className="h-100 w-full overflow-hidden rounded-2xl"
    />
  );
}
