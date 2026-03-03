import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { csvParse } from 'd3-dsv';

// Define __dirname for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Define the input and output paths
const inputPath = path.join(__dirname, '../static-data/latest-sports.csv');
const outputDir = path.join(__dirname, '../processed-sports');

// Define the sport columns to filter by
const sports = [
  'Hockey',
  'Luge',
  'Bobsled',
  'Skeleton',
  'Alpine',
  'CrossCountry',
  'Curling',
  'Freestyle',
  'NordicCombined',
  'SkiJumping',
  'Snowboard',
  'FigureSkating',
  'Speedskating',
  'Biathlon',
  'Snowboard',
  'SkiMountaineering'
];

// Ensure the output directory exists
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

// Read and parse the CSV file
const csvContent = fs.readFileSync(inputPath, 'utf-8');
const data = csvParse(csvContent);

console.log(`Loaded ${data.length} rows from ${inputPath}`);

// Process each sport
sports.forEach(sport => {
  // Filter rows where the sport column has an 'X'
  const filteredData = data.filter(row => {
    const value = row[sport];
    return value && value.trim().toUpperCase() === 'X';
  });

  console.log(`${sport}: ${filteredData.length} rows`);

  // Convert filtered data to GeoJSON
  const features = filteredData.map(row => {
    const lng = parseFloat(row.ClubLongitude);
    const lat = parseFloat(row.ClubLatitude);
    
    // Create a copy of the row without lat/lng for properties
    const properties = { ...row };
    delete properties.lat;
    delete properties.lng;
    
    return {
      type: 'Feature',
      geometry: {
        type: 'Point',
        coordinates: [lng, lat]
      },
      properties: {
        sport: sport
      }
    };
  });

  const geojson = {
    type: 'FeatureCollection',
    features
  };

  // Write to file
  const outputPath = path.join(outputDir, `${sport.toLowerCase()}.geojson`);
  fs.writeFileSync(outputPath, JSON.stringify(geojson, null, 2));
  
  console.log(`  → Saved to ${outputPath}`);
});

console.log('\nProcessing complete!');
