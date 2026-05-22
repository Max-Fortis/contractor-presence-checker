import { NextRequest, NextResponse } from "next/server";

export interface PresenceResult {
  found: boolean;
  name: string;
  rating: number | null;
  reviewCount: number | null;
  hasWebsite: boolean;
  hasPhone: boolean;
  hasHours: boolean;
  hasPhotos: boolean;
  address: string | null;
  scores: {
    googleProfile: number;
    reviews: number;
    website: number;
    contactInfo: number;
  };
  overall: number;
  priorities: string[];
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const name = searchParams.get("name");
  const city = searchParams.get("city");
  const trade = searchParams.get("trade");

  if (!name || !city || !trade) {
    return NextResponse.json({ error: "Missing parameters" }, { status: 400 });
  }

  const apiKey = process.env.GOOGLE_PLACES_API_KEY;

  if (!apiKey) {
    return NextResponse.json(
      { error: "Google Places API key not configured" },
      { status: 500 }
    );
  }

  const query = `${name} ${trade} ${city}`;
  const searchUrl = `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${encodeURIComponent(query)}&key=${apiKey}`;

  const searchRes = await fetch(searchUrl);
  const searchData = await searchRes.json();

  if (!searchData.results || searchData.results.length === 0) {
    return NextResponse.json(buildNotFoundResult(name));
  }

  const place = searchData.results[0];
  const placeId = place.place_id;

  const detailsUrl = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=name,rating,user_ratings_total,website,formatted_phone_number,opening_hours,photos,formatted_address&key=${apiKey}`;
  const detailsRes = await fetch(detailsUrl);
  const detailsData = await detailsRes.json();
  const details = detailsData.result;

  const rating = details.rating ?? null;
  const reviewCount = details.user_ratings_total ?? null;
  const hasWebsite = !!details.website;
  const hasPhone = !!details.formatted_phone_number;
  const hasHours = !!details.opening_hours;
  const hasPhotos = !!(details.photos && details.photos.length > 0);
  const address = details.formatted_address ?? null;

  // Score each category 0-100
  const googleProfileScore = scoreGoogleProfile(rating, reviewCount, hasPhotos, hasHours);
  const reviewsScore = scoreReviews(rating, reviewCount);
  const websiteScore = hasWebsite ? 100 : 0;
  const contactScore = scoreContact(hasPhone, hasHours);

  const overall = Math.round(
    googleProfileScore * 0.35 +
    reviewsScore * 0.35 +
    websiteScore * 0.2 +
    contactScore * 0.1
  );

  const priorities = buildPriorities({
    rating,
    reviewCount,
    hasWebsite,
    hasPhone,
    hasHours,
    hasPhotos,
  });

  return NextResponse.json({
    found: true,
    name: details.name ?? name,
    rating,
    reviewCount,
    hasWebsite,
    hasPhone,
    hasHours,
    hasPhotos,
    address,
    scores: {
      googleProfile: googleProfileScore,
      reviews: reviewsScore,
      website: websiteScore,
      contactInfo: contactScore,
    },
    overall,
    priorities,
  } satisfies PresenceResult);
}

function scoreGoogleProfile(
  rating: number | null,
  reviewCount: number | null,
  hasPhotos: boolean,
  hasHours: boolean
): number {
  let score = 0;
  if (rating !== null) score += 30;
  if (hasPhotos) score += 40;
  if (hasHours) score += 30;
  return score;
}

function scoreReviews(rating: number | null, reviewCount: number | null): number {
  let score = 0;
  if (reviewCount === null) return 0;
  if (reviewCount >= 50) score += 60;
  else if (reviewCount >= 20) score += 40;
  else if (reviewCount >= 5) score += 20;
  else if (reviewCount >= 1) score += 10;

  if (rating !== null) {
    if (rating >= 4.5) score += 40;
    else if (rating >= 4.0) score += 30;
    else if (rating >= 3.5) score += 15;
  }
  return Math.min(score, 100);
}

function scoreContact(hasPhone: boolean, hasHours: boolean): number {
  let score = 0;
  if (hasPhone) score += 60;
  if (hasHours) score += 40;
  return score;
}

function buildPriorities(data: {
  rating: number | null;
  reviewCount: number | null;
  hasWebsite: boolean;
  hasPhone: boolean;
  hasHours: boolean;
  hasPhotos: boolean;
}): string[] {
  const priorities: Array<{ label: string; urgency: number }> = [];

  if (!data.hasPhotos) {
    priorities.push({ label: "Add photos to your Google Business profile", urgency: 10 });
  }
  if (data.reviewCount === null || data.reviewCount < 5) {
    priorities.push({ label: "Get your first Google reviews from past customers", urgency: 9 });
  } else if (data.reviewCount < 20) {
    priorities.push({ label: "Build up your review count (aim for 20+)", urgency: 7 });
  }
  if (!data.hasWebsite) {
    priorities.push({ label: "Create a simple website so customers can find you", urgency: 8 });
  }
  if (!data.hasHours) {
    priorities.push({ label: "Add your business hours to Google", urgency: 6 });
  }
  if (!data.hasPhone) {
    priorities.push({ label: "Add a phone number to your Google Business profile", urgency: 7 });
  }
  if (data.rating !== null && data.rating < 4.0) {
    priorities.push({ label: "Respond to negative reviews professionally", urgency: 8 });
  }

  return priorities
    .sort((a, b) => b.urgency - a.urgency)
    .slice(0, 3)
    .map((p) => p.label);
}

function buildNotFoundResult(name: string): PresenceResult {
  return {
    found: false,
    name,
    rating: null,
    reviewCount: null,
    hasWebsite: false,
    hasPhone: false,
    hasHours: false,
    hasPhotos: false,
    address: null,
    scores: {
      googleProfile: 0,
      reviews: 0,
      website: 0,
      contactInfo: 0,
    },
    overall: 0,
    priorities: [
      "Create a Google Business Profile — you're invisible on Google right now",
      "Add photos, hours, and a phone number to your profile",
      "Ask your first 5 customers to leave a Google review",
    ],
  };
}
