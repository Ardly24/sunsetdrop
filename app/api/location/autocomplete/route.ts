import { NextRequest, NextResponse } from "next/server";

interface GeoapifyResult {
  formatted: string;
  address_line1?: string;
  address_line2?: string;
  street?: string;
  housenumber?: string;
  suburb?: string;
  district?: string;
  city?: string;
  state?: string;
  country?: string;
  postcode?: string;
  lat: number;
  lon: number;
  place_id: string;
  result_type?: string;
}

export async function GET(request: NextRequest) {
  try {
    const query = request.nextUrl.searchParams.get("q")?.trim();

    if (!query || query.length < 3) {
      return NextResponse.json(
        { message: "Please enter at least 3 characters." },
        { status: 400 }
      );
    }

    if (query.length > 120) {
      return NextResponse.json(
        { message: "Search query is too long." },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEOAPIFY_API_KEY;

    if (!apiKey) {
      console.error("GEOAPIFY_API_KEY is missing.");

      return NextResponse.json(
        { message: "Location search is currently unavailable." },
        { status: 500 }
      );
    }

    const params = new URLSearchParams({
      text: query,
      format: "json",
      limit: "5",
      lang: "en",
      apiKey,
    });

    const response = await fetch(
      `https://api.geoapify.com/v1/geocode/autocomplete?${params}`,
      { cache: "no-store" }
    );

    if (!response.ok) {
  const errorDetails = await response.text();

  console.error("Geoapify API error:", {
    status: response.status,
    details: errorDetails,
  });

  return NextResponse.json(
    { message: "Unable to search addresses right now." },
    { status: 502 }
  );
}

    const data: { results?: GeoapifyResult[] } =
      await response.json();

    const suggestions = (data.results ?? []).map((result) => ({
      placeId: result.place_id,
      formatted: result.formatted,
      addressLine1: result.address_line1 ?? "",
      addressLine2: result.address_line2 ?? "",
      street: result.street ?? "",
      houseNumber: result.housenumber ?? "",
      suburb: result.suburb ?? result.district ?? "",
      city: result.city ?? "",
      state: result.state ?? "",
      country: result.country ?? "",
      postcode: result.postcode ?? "",
      latitude: result.lat,
      longitude: result.lon,
      resultType: result.result_type ?? "",
    }));

    return NextResponse.json({ suggestions });
  } catch (error) {
    console.error("Address autocomplete error:", error);

    return NextResponse.json(
      { message: "Something went wrong during location search." },
      { status: 500 }
    );
  }
}
