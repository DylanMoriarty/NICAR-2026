window.addEventListener('DOMContentLoaded', async function() {
	const urlParams = new URLSearchParams(window.location.search);
	const sport = urlParams.get('sport');
	console.log('sport param:', sport);

	async function loadJSON(url) {
		try {
			const resp = await fetch(url);
			if (!resp.ok) throw new Error(`HTTP ${resp.status}: ${resp.statusText}`);
			return await resp.json();
		} catch (err) {
			console.error('Failed to load', url, err);
			return null;
		}
	}

	const usTopo = await loadJSON('./../static-data/us-geo.json');
	const facilityTopo = await loadJSON('./../output/sports-topo.json');

	// Setup SVG
	const svg = d3.select('#map');
	const width = 600;
	const height = 400;

	// Projection and path
	const projection = d3.geoAlbersUsa();
	const path = d3.geoPath(projection);

	// Features
	const stateLines = topojson.feature(usTopo, usTopo.objects.statelines);
	const stateOutline = topojson.feature(usTopo, usTopo.objects['us-outline']);
	const sportData = topojson.feature(facilityTopo, facilityTopo.objects[`${sport}-simplified`]);

	// Fit projection to outline
	projection.fitSize([width, height], stateOutline);

  // append the <defs> element where filters, etc. are defined
  const defs = svg.append('defs');
  
  // create/append the filter for isochrone drop shadow
  const filter = defs.append('filter')
    .attr('id', `isochrone-shadow-${sport}`)
    .attr('x', '-50%')
    .attr('y', '-50%')
    .attr('width', '200%')
    .attr('height', '200%');
  
  // the glow filter needs three parts: a blur, a color, and a composite of the two as its final result
  filter.append('feGaussianBlur')
    .attr('in', 'SourceAlpha')
    .attr('stdDeviation', 1.1)
    .attr('result', 'blur');
  
  filter.append('feOffset')
    .attr('in', 'blur')
    .attr('dx', 0.25)
    .attr('dy', 0.75)
    .attr('result', 'offsetBlur');
  
  // Set shadow color and opacity here
  filter.append('feFlood')
    .attr('flood-color', 'black')  // Change color here (e.g., 'blue', '#333', 'rgba(0,0,0,0.5)')
    .attr('flood-opacity', 0.25)    // Change opacity here (0-1)
    .attr('result', 'color');
  
  filter.append('feComposite')
    .attr('in', 'color')
    .attr('in2', 'offsetBlur')
    .attr('operator', 'in')
    .attr('result', 'shadow');
  
  const feMerge = filter.append('feMerge');
  feMerge.append('feMergeNode')
    .attr('in', 'shadow');
  feMerge.append('feMergeNode')
    .attr('in', 'SourceGraphic');
	
	// Draw outline
	svg.selectAll('.outline')
		.data(stateOutline.features)
		.enter()
		.append('path')
		.attr('class', 'outline')
		.attr('d', path)
		.style('stroke-width', 0.25)
		.style('fill', 'white')
		.style('stroke', '#777777')
		.style('filter', `url(#isochrone-shadow-${sport})`);

	// Draw state lines
	svg.selectAll('.state')
		.data(stateLines.features)
		.enter()
		.append('path')
		.attr('class', 'state')
		.attr('d', path)
		.style('stroke-width', 0.5)
		.style('fill', 'none')
		.style('stroke', '#d5d5d5');

	// Draw sport facilities
	svg.selectAll(`.sport-${sport}`)
		.data(sportData.features)
		.enter()
		.append('path')
		.attr('class', `sport-${sport}`)
		.attr('d', path)
		.style('fill', '#abceff')
		.style('stroke', '#338aff')
		.style('stroke-width', 1)
		.style('opacity', 1)
		.style('filter', `url(#isochrone-shadow-${sport})`);
	
	// Download SVG after rendering
	setTimeout(function() {
		const svgElement = document.getElementById('map');
		const serializer = new XMLSerializer();
		let source = serializer.serializeToString(svgElement);
		// Add XML declaration and SVG namespace if missing
		if (!source.match(/^<svg[^>]+xmlns="http:\/\/www.w3.org\/2000\/svg"/)) {
			source = source.replace(/^<svg/, '<svg xmlns="http://www.w3.org/2000/svg"');
		}
		source = '<?xml version="1.0" standalone="no"?>\r\n' + source;
		const url = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(source);
		const a = document.createElement('a');
		a.href = url;
		a.download = `${sport}-map.svg`;
		document.body.appendChild(a);
		a.click();
		document.body.removeChild(a);
	}, 500); // Wait for D3 to finish rendering
});


