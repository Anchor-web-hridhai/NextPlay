/**
 * Cities and states, as a fixed list rather than a free-text box.
 *
 * The reason is not tidiness. Discovery and the "near me" opportunity tabs match
 * on the city string, so one person typing "Hyderabd" and another typing
 * "Hyderabad" puts them in different cities as far as the product is concerned —
 * a player silently disappears from searches and their local trials tab comes
 * back empty, with nothing on screen suggesting why. A picker makes that class
 * of bug impossible.
 *
 * Grouped by state so the list reads the way people think about where they are,
 * and so `region` gets filled in automatically instead of being asked for.
 */

export type StateGroup = {
  state: string;
  cities: string[];
};

export const LOCATIONS: readonly StateGroup[] = [
  { state: "Andhra Pradesh", cities: ["Visakhapatnam", "Vijayawada", "Guntur", "Tirupati", "Nellore"] },
  { state: "Assam", cities: ["Guwahati", "Silchar", "Dibrugarh"] },
  { state: "Bihar", cities: ["Patna", "Gaya", "Bhagalpur", "Muzaffarpur"] },
  { state: "Chandigarh", cities: ["Chandigarh"] },
  { state: "Chhattisgarh", cities: ["Raipur", "Bhilai", "Bilaspur"] },
  { state: "Delhi", cities: ["Delhi", "New Delhi", "Dwarka", "Rohini", "Noida", "Gurugram"] },
  { state: "Goa", cities: ["Panaji", "Margao", "Vasco da Gama", "Mapusa"] },
  { state: "Gujarat", cities: ["Ahmedabad", "Surat", "Vadodara", "Rajkot", "Gandhinagar"] },
  { state: "Haryana", cities: ["Faridabad", "Panipat", "Ambala", "Hisar", "Karnal"] },
  { state: "Himachal Pradesh", cities: ["Shimla", "Dharamshala", "Mandi"] },
  { state: "Jammu and Kashmir", cities: ["Srinagar", "Jammu"] },
  { state: "Jharkhand", cities: ["Ranchi", "Jamshedpur", "Dhanbad", "Bokaro"] },
  { state: "Karnataka", cities: ["Bengaluru", "Mysuru", "Mangaluru", "Hubballi", "Belagavi", "Davangere"] },
  { state: "Kerala", cities: ["Kochi", "Thiruvananthapuram", "Kozhikode", "Thrissur", "Kannur", "Kollam"] },
  { state: "Madhya Pradesh", cities: ["Bhopal", "Indore", "Jabalpur", "Gwalior", "Ujjain"] },
  { state: "Maharashtra", cities: ["Mumbai", "Pune", "Nagpur", "Nashik", "Thane", "Aurangabad", "Kolhapur"] },
  { state: "Manipur", cities: ["Imphal"] },
  { state: "Meghalaya", cities: ["Shillong"] },
  { state: "Mizoram", cities: ["Aizawl"] },
  { state: "Odisha", cities: ["Bhubaneswar", "Cuttack", "Rourkela", "Sambalpur"] },
  { state: "Puducherry", cities: ["Puducherry"] },
  { state: "Punjab", cities: ["Ludhiana", "Amritsar", "Jalandhar", "Patiala", "Mohali"] },
  { state: "Rajasthan", cities: ["Jaipur", "Jodhpur", "Udaipur", "Kota", "Ajmer", "Bikaner"] },
  { state: "Sikkim", cities: ["Gangtok"] },
  { state: "Tamil Nadu", cities: ["Chennai", "Coimbatore", "Madurai", "Tiruchirappalli", "Salem", "Erode"] },
  { state: "Telangana", cities: ["Hyderabad", "Secunderabad", "Warangal", "Nizamabad", "Karimnagar"] },
  { state: "Tripura", cities: ["Agartala"] },
  { state: "Uttar Pradesh", cities: ["Lucknow", "Kanpur", "Varanasi", "Agra", "Prayagraj", "Meerut", "Ghaziabad"] },
  { state: "Uttarakhand", cities: ["Dehradun", "Haridwar", "Haldwani"] },
  { state: "West Bengal", cities: ["Kolkata", "Howrah", "Siliguri", "Durgapur", "Asansol"] },
] as const;

export type Place = { city: string; state: string };

/** Flattened, for search. */
export const ALL_PLACES: readonly Place[] = LOCATIONS.flatMap((group) =>
  group.cities.map((city) => ({ city, state: group.state })),
);

/**
 * Matches on city or state, so typing "telangana" finds Hyderabad and typing
 * "hyd" finds it too.
 */
export function searchPlaces(query: string, limit = 40): Place[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return ALL_PLACES.slice(0, limit);

  const starts: Place[] = [];
  const contains: Place[] = [];

  for (const place of ALL_PLACES) {
    const city = place.city.toLowerCase();
    const state = place.state.toLowerCase();

    if (city.startsWith(needle)) starts.push(place);
    else if (city.includes(needle) || state.includes(needle)) contains.push(place);

    if (starts.length >= limit) break;
  }

  return [...starts, ...contains].slice(0, limit);
}

export function isKnownCity(city: string): boolean {
  const needle = city.trim().toLowerCase();
  return ALL_PLACES.some((place) => place.city.toLowerCase() === needle);
}

export function stateForCity(city: string): string | null {
  const needle = city.trim().toLowerCase();
  return (
    ALL_PLACES.find((place) => place.city.toLowerCase() === needle)?.state ??
    null
  );
}
