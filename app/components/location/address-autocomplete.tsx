"use client";

import { useState, useEffect} from "react";

export interface AddressSuggestion {
  placeId: string;
  formatted: string;
  addressLine1: string;
  addressLine2: string;
  street: string;
  houseNumber: string;
  suburb: string;
  city: string;
  state: string;
  country: string;
  postcode: string;
  latitude: number;
  longitude: number;
  resultType: string;
}

interface AddressAutocompleteProps {
  onSelect: (suggestion: AddressSuggestion) => void;
  placeholder?: string;
}

export function AddressAutocomplete({
  onSelect,
  placeholder = "Search for an address...",
}: AddressAutocompleteProps) {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [hasSelectedAddress, setHasSelectedAddress] = useState(false);

  useEffect(() => {
    if (query.trim().length < 3) {
      return;
    }

    const controller = new AbortController();

    const timeoutId = setTimeout(async () => {
      try {
        setIsLoading(true);
        setError("");

        const response = await fetch(
          `/api/location/autocomplete?q=${encodeURIComponent(query.trim())}`,
          { signal: controller.signal },
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Address search failed.");
        }

        setSuggestions(data.suggestions);
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
          return;
        }

        setError(
          error instanceof Error
            ? error.message
            : "Unable to search addresses.",
        );

        setSuggestions([]);
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }, 400);

    return () => {
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, [query, hasSelectedAddress]);

  return (
    <div className="relative">
      <input
        type="text"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setHasSelectedAddress(false);
          setSuggestions([]);
          setError("");
          setIsLoading(false);
        }}
        placeholder={placeholder}
        className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-forest"
      />

      {isLoading && (
        <p className="mt-2 text-sm text-gray-500">Searching addresses...</p>
      )}

      {error && <p className="mt-2 text-sm text-red-500">{error}</p>}

      {!hasSelectedAddress && suggestions.length > 0 && (
        <div className="absolute z-50 mt-2 w-full overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lg">
          {suggestions.map((suggestion) => (
            <button
              key={suggestion.placeId}
              type="button"
              onClick={() => {
                setHasSelectedAddress(true);
                onSelect(suggestion);
                setQuery("");
                setSuggestions([]);
                setError("");
                setIsLoading(false);
              }}
              className="w-full border-b border-gray-100 px-4 py-3 text-left text-sm last:border-0 hover:bg-gray-50"
            >
              <span className="block font-medium text-gray-900">
                {suggestion.addressLine1}
              </span>

              <span className="mt-1 block text-gray-500">
                {suggestion.addressLine2}
              </span>
            </button>
          ))}
        </div>
      )}

      {!isLoading &&
        query.trim().length >= 3 &&
        suggestions.length === 0 &&
        !error && (
          <p className="mt-2 text-sm text-gray-500">No addresses found.</p>
        )}
    </div>
  );
}
