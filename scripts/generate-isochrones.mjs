import fs from 'fs';
import path from 'path';

// Configuration variables
const MAPBOX_TOKEN = ''; // Add Token here
const CONTOURS_MINUTES = 60; // Drive time in minutes
const TRAFFIC_PROFILE = 'driving-traffic'; // Options: driving, driving-traffic, walking, cycling
const DEPART_AT = '2026-01-17T12:00'; // ISO 8601 timestamp for traffic calculation

// Parse command line arguments
const args = process.argv.slice(2);
if (args.length < 2) {
  console.error('Usage: node generate-isochrones.mjs <input-geojson-path> <output-geojson-path>');
  console.error('Example: node generate-isochrones.mjs ../processed/sports/alpine.geojson ../processed/alpine-isochrones.geojson');
  process.exit(1);
}

const inputPath = path.resolve(args[0]);
const outputPath = path.resolve(args[1]);

// Check if input file exists
if (!fs.existsSync(inputPath)) {
  console.error(`Error: Input file not found: ${inputPath}`);
  process.exit(1);
}

// Read and parse the input GeoJSON
const inputData = JSON.parse(fs.readFileSync(inputPath, 'utf-8'));

if (!inputData.features || !Array.isArray(inputData.features)) {
  console.error('Error: Input file is not a valid GeoJSON FeatureCollection');
  process.exit(1);
}

console.log(`Loaded ${inputData.features.length} features from ${inputPath}`);
console.log(`Configuration:`);
console.log(`  Profile: ${TRAFFIC_PROFILE}`);
console.log(`  Minutes: ${CONTOURS_MINUTES}`);
console.log(`  Depart at: ${DEPART_AT}`);
console.log('');

// Function to fetch isochrone for a single point
async function fetchIsochrone(lng, lat, index) {
  const url = `https://api.mapbox.com/isochrone/v1/mapbox/${TRAFFIC_PROFILE}/${lng},${lat}?contours_minutes=${CONTOURS_MINUTES}&polygons=true&denoise=1&depart_at=${encodeURIComponent(DEPART_AT)}&access_token=${MAPBOX_TOKEN}`;
  
  try {
    const response = await fetch(url);
    
    if (!response.ok) {
      console.error(`  ✗ Feature ${index + 1}: HTTP ${response.status} - ${response.statusText}`);
      return null;
    }
    
    const data = await response.json();
    console.log(`  ✓ Feature ${index + 1}: Generated isochrone`);
    return data;
  } catch (error) {
    console.error(`  ✗ Feature ${index + 1}: ${error.message}`);
    return null;
  }
}

// Function to add delay between API calls
function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Main processing function
async function processIsochrones() {
  const allFeatures = [];
  
  console.log('Generating isochrones...\n');
  
  for (let i = 0; i < inputData.features.length; i++) {
    const feature = inputData.features[i];
    const [lng, lat] = feature.geometry.coordinates;
    
    const isochroneData = await fetchIsochrone(lng, lat, i);
    
    if (isochroneData && isochroneData.features) {
      // Add original feature properties to each isochrone feature
      isochroneData.features.forEach(isoFeature => {
        isoFeature.properties = {
          ...isoFeature.properties,
          ...feature.properties,
          source_lng: lng,
          source_lat: lat
        };
      });
      
      allFeatures.push(...isochroneData.features);
    }
    
    // Add a small delay to avoid rate limiting (600 requests/minute = ~100ms per request)
    if (i < inputData.features.length - 1) {
      await delay(150);
    }
  }
  
  // Create output GeoJSON
  const outputGeojson = {
    type: 'FeatureCollection',
    features: allFeatures
  };
  
  // Ensure output directory exists
  const outputDir = path.dirname(outputPath);
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }
  
  // Write to file
  fs.writeFileSync(outputPath, JSON.stringify(outputGeojson, null, 2));
  
  console.log('');
  console.log(`✓ Successfully generated ${allFeatures.length} isochrone features`);
  console.log(`✓ Saved to ${outputPath}`);
}

// Run the script
processIsochrones().catch(error => {
  console.error('Error:', error);
  process.exit(1);
});
