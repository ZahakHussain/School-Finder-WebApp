import { NextResponse } from "next/server";

// Updated to use the new Places API instead of the legacy one
const BASE_URL = "https://places.googleapis.com/v1";
const GOOGLE_API_KEY = process.env.GOOGLE_API_KEY;

export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const placeId = searchParams.get('placeId');
  
    try {
      console.log(`Fetching place details for placeId: ${placeId} using new Places API`);
      
      const res = await fetch(
        `${BASE_URL}/places/${placeId}`,
        {
          method: 'GET',
          headers: {
            "X-Goog-Api-Key": GOOGLE_API_KEY,
            'X-Goog-FieldMask': 'places.displayName,places.formattedAddress,places.location,places.rating,places.websiteUri,places.viewport,places.reviews,places.photos,places.editorialSummary,places.currentOpeningHours,places.internationalPhoneNumber,places.regularOpeningHours,places.priceLevel,places.userRatingCount,places.adrFormatAddress,places.businessStatus,places.iconBackgroundColor,places.iconMaskBaseUri,places.id,places.name,places.plusCode,places.shortFormattedAddress,places.types,places.utcOffsetMinutes,places.vicinity',
          }
        }
      );
      
      const placeDetails = await res.json();

      if (!res.ok) {
        console.error("Google Places API error response:", placeDetails);
        return NextResponse.json({ error: placeDetails.message || "Failed to fetch place details from Google Places API" }, { status: res.status });
      }

      if (!placeDetails || Object.keys(placeDetails).length === 0) {
        console.warn(`No details found for placeId: ${placeId}`);
        return NextResponse.json({ error: "No data found for this place." }, { status: 404 });
      }
    
    // Transform the response to match the format expected by the frontend
    const transformedResponse = {
      result: {
        name: placeDetails.displayName?.text || '',
        formatted_address: placeDetails.formattedAddress || '',
        geometry: {
          location: {
            lat: placeDetails.location?.latitude,
            lng: placeDetails.location?.longitude
          }
        },
        rating: placeDetails.rating || 0,
        user_ratings_total: placeDetails.userRatingCount || 0,
        photos: placeDetails.photos?.map(photo => ({
          photo_reference: photo.name
        })) || [],
        place_id: placeDetails.id,
        types: placeDetails.types || [],
        website: placeDetails.websiteUri || '',
        international_phone_number: placeDetails.internationalPhoneNumber || '',
        reviews: placeDetails.reviews?.map(review => ({
          author_name: review.authorAttribution?.displayName || '',
          rating: review.rating || 0,
          text: review.text?.text || '',
          time: review.relativePublishTimeDescription || ''
        })) || [],
        opening_hours: {
          weekday_text: placeDetails.openingHours?.weekdayDescriptions || []
        },
        price_level: placeDetails.priceLevel || 0
      }
    };
    
    console.log(`Processed API response for placeId: ${placeId}`, transformedResponse);
    console.log("Transformed API Response:", transformedResponse);
    return NextResponse.json({ productDetails: transformedResponse });
  } catch (error) {
    console.error("Error fetching place details:", error);
    return NextResponse.json({ error: "Failed to fetch place details" }, { status: 500 });
  }
}
