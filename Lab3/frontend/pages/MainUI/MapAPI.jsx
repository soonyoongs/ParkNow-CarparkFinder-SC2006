import React, { useEffect } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "../styles/styles.css";

// --- Helper: SVY21 to Lat/Lng ---
function svy21ToLatLon(x, y) {
  const a = 6378137;
  const f = 1 / 298.257223563;
  const oLat = 1.366666; // 1°22'N in radians
  const oLon = 103.833333; // 103°50'E in radians
  const No = 38744.572;
  const Eo = 28001.642;
  const k = 1;

  const b = a * (1 - f);
  const e2 = (2 * f) - (f * f);
  const e4 = e2 * e2;
  const e6 = e4 * e2;

  const M = (y - No) / k;
  const mu = M / (a * (1 - e2 / 4 - 3 * e4 / 64 - 5 * e6 / 256));
  const e1 = (1 - Math.sqrt(1 - e2)) / (1 + Math.sqrt(1 - e2));

  const J1 = (3 * e1 / 2 - 27 * e1 ** 3 / 32);
  const J2 = (21 * e1 ** 2 / 16 - 55 * e1 ** 4 / 32);
  const J3 = (151 * e1 ** 3 / 96);
  const J4 = (1097 * e1 ** 4 / 512);

  const fp = mu + J1 * Math.sin(2 * mu) + J2 * Math.sin(4 * mu) + J3 * Math.sin(6 * mu) + J4 * Math.sin(8 * mu);
  const ePrime2 = (e2 / (1 - e2));

  const C1 = ePrime2 * Math.cos(fp) ** 2;
  const T1 = Math.tan(fp) ** 2;
  const R1 = a * (1 - e2) / Math.pow(1 - e2 * Math.sin(fp) ** 2, 1.5);
  const N1 = a / Math.sqrt(1 - e2 * Math.sin(fp) ** 2);

  const D = (x - Eo) / (N1 * k);

  let lat = fp - (N1 * Math.tan(fp) / R1) *
    (D ** 2 / 2 - (5 + 3 * T1 + 10 * C1 - 4 * C1 ** 2 - 9 * ePrime2) * D ** 4 / 24 +
    (61 + 90 * T1 + 298 * C1 + 45 * T1 ** 2 - 252 * ePrime2 - 3 * C1 ** 2) * D ** 6 / 720);
  let lon = (D - (1 + 2 * T1 + C1) * D ** 3 / 6 +
    (5 - 2 * C1 + 28 * T1 - 3 * C1 ** 2 + 8 * ePrime2 + 24 * T1 ** 2) * D ** 5 / 120) / Math.cos(fp);

  lat = lat * (180 / Math.PI) + oLat;
  lon = lon * (180 / Math.PI) + oLon;

  return [lat, lon];
}

export const MainUI = () => {
  const [map, setMap] = useState(null);
  const [carparks, setCarparks] = useState([]);
  const [search, setSearch] = useState("");

  // Load map once
  useEffect(() => {
    const mapInstance = L.map("map").setView([1.3521, 103.8198], 12);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
    }).addTo(mapInstance);

    setMap(mapInstance);
  }, []);

  // Load data once map is ready
  useEffect(() => {
    if (!map) return;

    async function loadCarparkData() {
      try {
        const [availabilityRes, infoRes] = await Promise.all([
          fetch("https://api.data.gov.sg/v1/transport/carpark-availability"),
          fetch("https://api.data.gov.sg/v1/transport/carpark-information"),
        ]);

        const availabilityData = await availabilityRes.json();
        const infoData = await infoRes.json();

        const availability = availabilityData.items[0].carpark_data;
        const info = infoData.data.carpark_information;

        const merged = availability
          .map((cp) => {
            const match = info.find(
              (i) => i.carpark_number === cp.carpark_number
            );
            if (!match) return null;
            const [lat, lng] = svy21ToLatLon(
              parseFloat(match.x_coord),
              parseFloat(match.y_coord)
            );

            return {
              carpark_number: cp.carpark_number,
              available: cp.carpark_info[0].lots_available,
              total: cp.carpark_info[0].total_lots,
              lat,
              lng,
            };
          })
          .filter(Boolean);

        setCarparks(merged);
      } catch (err) {
        console.error("Error loading data:", err);
      }
    }

    loadCarparkData();
  }, [map]);

  // Display markers
  useEffect(() => {
    if (!map || carparks.length === 0) return;

    map.eachLayer((layer) => {
      if (layer instanceof L.CircleMarker) {
        map.removeLayer(layer);
      }
    });

    carparks
      .filter((cp) =>
        cp.carpark_number.toLowerCase().includes(search.toLowerCase())
      )
      .forEach((cp) => {
        const percent = (cp.available / cp.total) * 100;
        const color =
          percent > 50
            ? "green"
            : percent > 20
            ? "yellow"
            : percent > 5
            ? "orange"
            : "red";

        L.circleMarker([cp.lat, cp.lng], {
          radius: 6,
          color,
          fillOpacity: 0.8,
        })
          .addTo(map)
          .bindPopup(
            `<b>${cp.carpark_number}</b><br>Available: ${cp.available}/${cp.total}`
          );
      });
  }, [map, carparks, search]);

  return (
    <div>
      <header>🚗 Real-time Carpark System</header>

      <div className = "search-container">
        <input
          type="text"
          placeholder="🔎 Search carparks..."
          className = "search-bar"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div id="map"></div>

      {/* Legend */}
      <div className = "legend">
        <h4>Legend</h4>
        <div>
          <span style={{ color: "green" }}>●</span> &nbsp; Lots > 50%
        </div>
        <div>
          <span style={{ color: "yellow" }}>●</span> &nbsp; 20–50%
        </div>
        <div>
          <span style={{ color: "orange" }}>●</span> &nbsp; 5–20%
        </div>
        <div>
          <span style={{ color: "red" }}>●</span> &nbsp; < 5%
        </div>
      </div>
    </div>
  );
};
