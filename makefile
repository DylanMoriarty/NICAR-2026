# Depdencies for this project - starting with programs you
# may need to setup outside of the install script:
# - brew
# - node
# - Chrome

# Once those are installed, you should be good to run this one.
#
# If you're following at NICAR, this should already be installed!
install:
	brew install wget
	npm install -g mapshaper
	npm install


#---------------#
#  EXAMPLE ONE  #
# Starting out simple – we will download a shapefile from census.gov, 
# join it a csv, and do some light processing with mapshaper to get
# it ready for usage.
#---------------#

# Download recipe
download_states:
#


# Same as above, but using local files (don't trust hotel wifi!)
local_states:
	mkdir -p raw
	mapshaper static-data/tl_2025_us_state.json -o raw/tl_2025_us_state.shp


# Join recipe
join_data:
#


#---------------#
#  EXAMPLE TWO  #
# Let's try a slightly more involved download - fetching all the
# incorporated places in the U.S., which TIGER hosts by individual
# state. These scripts will introduce you to makefile loops!
#---------------#

# A list variable – all FIPS codes for U.S. states 
STATEFIPS=01 02 04 05 06 08 09 10 11 12 13 15 16 17 18 19 20 21 22 23 24 25 26 27 28 29 30 31 32 33 34 35 36 37 38 39 40 41 42 44 45 46 47 48 49 50 51 53 54 55 56 60 66 69 72

# Download recipe that loops through each item in the list to
# complete the proper URL - and saves it based on that item as well.
download_cities:
#


# Backup version of the above, using local files
local_cities:
	for s in $(STATEFIPS); do \
		unzip -o static-data/urban-zips/$${s}_place.zip -d raw/; \
	done


# Another way to declare a list variable, using wildcard to target
# all place shapefiles in the raw folder.
PLACES=


# Join recipe that combines all those shapefiles into one
join_cities:
#


# Cookbook that calls the above recipes in order
FetchNationalCities:
#


#-----------------#
#  EXAMPLE THREE  #
# Best bit of makefiles is the plug and play nature of it - it's
# just a list of commands as you would write in the terminal
#-----------------#

# Create a folder for the exports, then run a node script to split
# up a csv into separate geojson files by sport
sports:
	mkdir -p processed-sports
	node scripts/split-by-sport.mjs


SPORTDATA=$(basename $(notdir $(wildcard processed-sports/*.geojson)))

# Loop through each sport and generate isochrones using another node
# script that calls Mapbox's API. We'll be skipping running this step,
# but leaving it in as an example! Also, you can pass variables into
# node scripts in this fashion.
generate-isochrones:
	for s in $(SPORTDATA); do \
		node scripts/generate-isochrones.mjs \
			processed-sports/$$s.geojson \
			processed-sports-isochrones/$$s.geojson; \
	done


# More familiar territory, using mapshaper to clean up.
cleanup-isochrones:
	mkdir -p output
	for s in $(SPORTDATA); do \
		mapshaper \
		static-data/isochrones/$$s.geojson \
		-dissolve2 \
		-clip static-data/us-boundary.shp \
		-simplify dp 2% keep-shapes \
		-o force output/$$s-simplified.json; \
	done


# Finally, we merge all those files together. Note the wildcard target
# actually works inline just as well. Up to you how you want to cook it!
merge-isochrones:
	mapshaper output/*-simplified.json \
		combine-files \
		-snap \
		-o output/sports-topo.json format=topojson


# We're lazy. We can now run through our whole workflow with a simple
# single command!
sports-factory:
#


#----------------#
#  EXAMPLE FOUR  #
# Finally, least make-file-y, but an example of calling a node script
# that then opens a headless browser to take screenshots of our 
# isochrones for each sport. Sometimes makefile can just be a convenient
# place to drop commands you might not use often in the terminal
#----------------#

server:
# 

run:
#


#---------#
#  UTILS  #
#---------#

scruffy:
	rm -r output
	rm -r processed-sports

