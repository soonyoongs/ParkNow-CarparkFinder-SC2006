// ==== GLOBALS ====
let map, markers = [];
let allCarparks = [];
let trackInterval, startTime;

// ---- SVY21 TO LAT/LNG ----
function svy21ToWgs84(x, y) {
  const a = 6378137;
  const f = 1 / 298.257223563;
  const lon0 = 103.83333333333333 * Math.PI / 180;
  const lat0 = 1.366666 * Math.PI / 180;
  const falseN = 38744.572;
  const falseE = 28001.642;

  const northing = y - falseN;
  const easting = x - falseE;

  const lat = lat0 + northing / a;
  const lon = lon0 + easting / (a * Math.cos(lat0));

  return { lat: lat * 180 / Math.PI, lng: lon * 180 / Math.PI };
}

// ==== INIT MAP ====
async function initMap() {
  map = L.map('map').setView([1.3521, 103.8198], 12);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(map);

  map.locate({ setView: true, maxZoom: 16 });
  map.on('locationfound', e => {
    L.marker(e.latlng).addTo(map).bindPopup("You are here").openPopup();
  });

  await fetchCarparks();
  setupSearch();
}

// ==== FETCH CARPARKS + PLOT ====
async function fetchCarparks() {
  try {
    // 1️⃣ Carpark Info
    const infoRes = await fetch(
      'https://data.gov.sg/api/action/datastore_search?resource_id=23f946fa-5579-47f9-3a80-43bbef41dd09&limit=5000'
    );
    const infoData = await infoRes.json();
    const infoRecords = infoData.result.records;

    // 2️⃣ Real-time Availability
    const availRes = await fetch('https://api.data.gov.sg/v1/transport/carpark-availability');
    const availData = await availRes.json();
    const availability = availData.items[0].carpark_data;

    // 3️⃣ Merge Data
    allCarparks = infoRecords.map(cp => {
      const avail = availability.find(a => a.carpark_number === cp.car_park_no);
      const lots_available = avail ? avail.carpark_info[0].lots_available : "N/A";
      const coords = svy21ToWgs84(parseFloat(cp.x_coord), parseFloat(cp.y_coord));
      return { ...cp, latitude: coords.lat, longitude: coords.lng, lots_available };
    }).filter(cp => cp.latitude && cp.longitude);

    // 4️⃣ Remove old markers
    markers.forEach(m => map.removeLayer(m));
    markers = [];

    // 5️⃣ Add markers
    allCarparks.forEach(cp => {
      const marker = L.marker([cp.latitude, cp.longitude]).addTo(map);
      marker.bindPopup(`
        <b>${cp.car_park_no}</b><br>
        Type: ${cp.car_park_type}<br>
        System: ${cp.type_of_parking_system}<br>
        Free Parking: ${cp.free_parking}<br>
        Night Parking: ${cp.night_parking}<br>
        Available Lots: ${cp.lots_available}<br>
        <button onclick="selectCarpark('${cp.car_park_no}')">Details</button>
      `);
      markers.push(marker);
    });

    // Enable search after data loads
    const input = document.getElementById('search-input');
    const btn = document.getElementById('search-btn');
    if(input) input.disabled = false;
    if(btn) btn.disabled = false;

  } catch(err) {
    console.error("Error fetching carparks:", err);
    alert("Failed to load carpark data. Open the console for details.");
  }
}

// ==== SEARCH SETUP ====
function setupSearch() {
  const searchBtn = document.getElementById('search-btn');
  if (!searchBtn) return;

  searchBtn.onclick = () => {
    const query = document.getElementById('search-input').value.trim().toLowerCase();
    if (!allCarparks || allCarparks.length === 0) {
      alert("Carpark data not loaded yet, please wait.");
      return;
    }

    const results = allCarparks.filter(cp => cp.car_park_no.toLowerCase().includes(query));
    const ul = document.getElementById('search-results');
    ul.innerHTML = '';

    if (results.length === 0) {
      ul.innerHTML = '<li>No carparks found.</li>';
      return;
    }

    results.forEach(cp => {
      const li = document.createElement('li');
      li.innerText = `Carpark: ${cp.car_park_no} | Available: ${cp.lots_available}`;
      li.onclick = () => selectCarpark(cp.car_park_no);
      ul.appendChild(li);
    });
  };
}

// ==== SELECT CARPARK ====
function selectCarpark(carparkNumber) {
  const cp = allCarparks.find(c => c.car_park_no === carparkNumber);
  if (!cp) return;
  localStorage.setItem('selectedCarpark', JSON.stringify(cp));
  window.location.href = 'detail.html';
}

// ==== DETAIL PAGE ====
function loadCarparkDetail() {
  const cp = JSON.parse(localStorage.getItem('selectedCarpark'));
  if (!cp) return;

  const infoDiv = document.getElementById('carpark-info');
  infoDiv.innerHTML = `
    <p>Carpark Number: ${cp.car_park_no}</p>
    <p>Type: ${cp.car_park_type}</p>
    <p>System: ${cp.type_of_parking_system}</p>
    <p>Free Parking: ${cp.free_parking}</p>
    <p>Night Parking: ${cp.night_parking}</p>
    <p>Available Lots: ${cp.lots_available}</p>
  `;

  const saveBtn = document.getElementById('save-location-btn');
  if (saveBtn) {
    saveBtn.onclick = () => {
      saveCurrentLocation(cp);
      alert('Location saved!');
      window.location.href = 'track.html';
    };
  }

  const navBtn = document.getElementById('navigate-btn');
  if (navBtn) {
    navBtn.onclick = () => {
      window.open(`https://www.google.com/maps/search/?api=1&query=${cp.latitude},${cp.longitude}`, '_blank');
    };
  }
}

// ==== SAVE LOCATION ====
function saveCurrentLocation(cp) {
  let allSaved = JSON.parse(localStorage.getItem('allSavedLocations') || '[]');
  if (!allSaved.some(item => item.car_park_no === cp.car_park_no)) {
    allSaved.push(cp);
  }
  localStorage.setItem('allSavedLocations', JSON.stringify(allSaved));
}

// ==== SAVED LOCATIONS PAGE ====
function loadSavedLocations() {
  const saved = JSON.parse(localStorage.getItem('allSavedLocations') || '[]');
  const ul = document.getElementById('saved-list');
  ul.innerHTML = '';

  if (saved.length === 0) {
    ul.innerHTML = '<li>No saved locations.</li>';
    return;
  }

  saved.forEach(cp => {
    const li = document.createElement('li');
    li.innerText = cp.car_park_no + ' | Available: ' + cp.lots_available;

    const navBtn = document.createElement('button');
    navBtn.innerText = 'Navigate';
    navBtn.onclick = () => {
      window.open(`https://www.google.com/maps/search/?api=1&query=${cp.latitude},${cp.longitude}`, '_blank');
    };

    li.appendChild(navBtn);
    ul.appendChild(li);
  });
}

// ==== TRACK PAGE ====
function startTracking() {
  startTime = new Date();
  trackInterval = setInterval(updateTracking, 1000);
}

function updateTracking() {
  const elapsed = Math.floor((new Date() - startTime) / 1000);
  const minutes = Math.floor(elapsed / 60);
  const seconds = elapsed % 60;
  document.getElementById('elapsed-time').innerText = `${minutes}:${seconds.toString().padStart(2,'0')}`;

  const fee = (elapsed / 3600 * 1.5).toFixed(2); // Example $1.5/hour
  document.getElementById('fee').innerText = fee;
}

function stopTracking() {
  clearInterval(trackInterval);
  alert('Parking stopped!');
  window.location.href = 'home.html';
}
