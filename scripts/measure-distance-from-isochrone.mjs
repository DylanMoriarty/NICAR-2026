import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import booleanPointInPolygon from '@turf/boolean-point-in-polygon';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Sport names matching the isochrone files
const sports = [
  'alpine',
  'biathlon',
  'bobsled',
  'crosscountry',
  'curling',
  'figureskating',
  'freestyle',
  'hockey',
  'luge',
  'nordiccombined',
  'skeleton',
  'skijumping',
  'skimountaineering',
  'snowboard',
  'speedskating'
];

console.log('Starting cities-isochrones processing...');

// Read cities data
const citiesPath = path.join(__dirname, '../raw/us-cities.geojson');
console.log(`Reading cities from: ${citiesPath}`);
const citiesData = JSON.parse(fs.readFileSync(citiesPath, 'utf-8'));
console.log(`Loaded ${citiesData.features.length} cities`);

// Load all sport isochrones
const sportIsochrones = {};
sports.forEach(sport => {
  const sportPath = path.join(__dirname, `../processed/sports-isochrones/${sport}.geojson`);
  console.log(`Reading ${sport} isochrones...`);
  sportIsochrones[sport] = JSON.parse(fs.readFileSync(sportPath, 'utf-8'));
});

console.log('\nProcessing cities...');

// Process each city
citiesData.features = citiesData.features.map((city, index) => {
  if (index % 1000 === 0) {
    console.log(`Processing city ${index + 1}/${citiesData.features.length}...`);
  }
  
  // For each sport, check if city is within isochrone
  sports.forEach(sport => {
    const isochrone = sportIsochrones[sport];
    let isWithin = false;
    
    // Check if the city point is within any of the isochrone polygons
    for (const feature of isochrone.features) {
      if (booleanPointInPolygon(city, feature)) {
        isWithin = true;
        break;
      }
    }
    
    // Mark as 'n' (nearby) if within isochrone, 'f' (far) if not
    city.properties[sport] = isWithin ? 'n' : 'f';
  });
  
  return city;
});

// Write output
const outputPath = path.join(__dirname, '../../data/cities.json');
console.log(`\nWriting output to: ${outputPath}`);
fs.writeFileSync(outputPath, JSON.stringify(citiesData));

console.log('✓ Processing complete!');
console.log(`Total cities processed: ${citiesData.features.length}`);

// Print sample
const sampleCity = citiesData.features[0];
console.log('\nSample city:', sampleCity.properties.NAME || 'Unknown');
console.log('Sport attributes:');
sports.forEach(sport => {
  console.log(`  ${sport}: ${sampleCity.properties[sport]}`);
});
