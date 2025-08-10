import { NextResponse } from "next/server";

// Updated to use the new Places API instead of the legacy one
const BASE_URL = "https://places.googleapis.com/v1";
const GOOGLE_API_KEY = process.env.GOOGLE_API_KEY;

export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const category = searchParams.get('category');
  const radius = searchParams.get("radius");
  const lat = searchParams.get("lat");
  const lng = searchParams.get("lng");
  
  // Using the new Places API searchNearby endpoint with text search
  // The Places API requires specific type identifiers, not free-form text
  // We'll use a combination of textQuery and includedTypes for better results
  
  // Map common categories to valid Place API types
  let placeTypes = ["school"];
  if (category.toLowerCase().includes("primary") || category.toLowerCase().includes("elementary")) {
    placeTypes = ["primary_school", "school"];
  } else if (category.toLowerCase().includes("secondary") || category.toLowerCase().includes("high")) {
    placeTypes = ["secondary_school", "school"];
  } else if (category.toLowerCase().includes("university") || category.toLowerCase().includes("college")) {
    placeTypes = ["university", "school"];
  }
  
  // Ensure we're always searching for educational institutions
  if (!placeTypes.includes("school")) {
    placeTypes.push("school");
  }
  
  // The correct format for locationRestriction according to the API error message
  const requestBody = {
    // Use a more specific query that combines the category with 'school' to improve relevance
    textQuery: category.toLowerCase().includes('school') ? category : category + ' school',
    maxResultCount: 20,
    // Note: includedTypes is not supported by the searchText endpoint
    locationBias: {
      circle: {
        center: {
          latitude: parseFloat(lat),
          longitude: parseFloat(lng)
        },
        radius: parseFloat(radius)
      }
    }
  };

  // Using locationBias instead of locationRestriction as per the Places API v1 requirements
  console.log("Searching with new Places API:", JSON.stringify(requestBody));
  
  try {
    const res = await fetch(
      `${BASE_URL}/places:searchText`,
      {
        method: 'POST',
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": GOOGLE_API_KEY,
          "X-Goog-FieldMask": "places.displayName,places.formattedAddress,places.location,places.rating,places.userRatingCount,places.photos,places.id,places.types"
        },
        body: JSON.stringify(requestBody)
      }
    );
    
    const newApiResponse = await res.json();
    
    // Filter results to only include places that have 'school' in their types
    const schoolPlaces = newApiResponse.places?.filter(place => {
      // Check if the place has types and if any of them include 'school'
      return place.types && place.types.some(type => 
        type.toLowerCase() === 'school' || 
        type.toLowerCase() === 'primary_school' || 
        type.toLowerCase() === 'secondary_school' || 
        type.toLowerCase() === 'university'
      );
    });
    
    // Transform the response to match the format expected by the frontend
    const transformedResponse = {
      results: schoolPlaces?.map(place => ({
        name: place.displayName?.text || '',
        formatted_address: place.formattedAddress || '',
        geometry: {
          location: {
            lat: place.location?.latitude,
            lng: place.location?.longitude
          }
        },
        rating: place.rating || 0,
        user_ratings_total: place.userRatingCount || 0,
        photos: place.photos?.map(photo => ({
          photo_reference: photo.name
        })) || [],
        place_id: place.id,
        types: place.types || [] // Include types for debugging
      })) || []
    };
    
    return NextResponse.json({ product: transformedResponse });
  } catch (error) {
    console.error("Error fetching from Places API:", error);
    return NextResponse.json({ error: "Failed to fetch places" }, { status: 500 });
  }
}
