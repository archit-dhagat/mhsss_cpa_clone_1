/**
 * Guyana's ten administrative regions, with the principal town of each.
 * Used as schematic tiles (not a map) on the landing page.
 */
export interface Region {
  number: number;
  name: string;
  town: string;
}

export const REGIONS: Region[] = [
  { number: 1, name: "Barima-Waini", town: "Mabaruma" },
  { number: 2, name: "Pomeroon-Supenaam", town: "Anna Regina" },
  { number: 3, name: "Essequibo Islands-West Demerara", town: "Vreed en Hoop" },
  { number: 4, name: "Demerara-Mahaica", town: "Georgetown" },
  { number: 5, name: "Mahaica-Berbice", town: "Fort Wellington" },
  { number: 6, name: "East Berbice-Corentyne", town: "New Amsterdam" },
  { number: 7, name: "Cuyuni-Mazaruni", town: "Bartica" },
  { number: 8, name: "Potaro-Siparuni", town: "Mahdia" },
  { number: 9, name: "Upper Takutu-Upper Essequibo", town: "Lethem" },
  { number: 10, name: "Upper Demerara-Berbice", town: "Linden" },
];
