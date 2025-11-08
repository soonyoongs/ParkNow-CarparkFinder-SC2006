import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useTracking } from "../ParkingSessionUI/tracking";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import red from "../../img/red.png";
import yellow from "../../img/yellow.png";
import green from "../../img/green.png";
import userMarker from "../../img/pin-map.png";

// Fix Leaflet's default icon paths
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

/**
 * Converts SVY21 coordinates (Singapore's grid system) to WGS84 lat/lng.
 *
 * @param {number} x - Easting in SVY21
 * @param {number} y - Northing in SVY21
 * @returns {{lat: number, lng: number}} Latitude and Longitude in WGS84
 */
function svy21ToWgs84(x, y) {
  const degToRad = Math.PI / 180;
  const radToDeg = 180 / Math.PI;

  // Ellipsoid parameters (WGS84)
  const a = 6378137.0; // Semi-major axis
  const f = 1 / 298.257223563; // Flattening
  const b = a * (1 - f); // Semi-minor axis
  const e2 = (a ** 2 - b ** 2) / a ** 2;

  // SVY21 Projection params
  const oLat = 1.366666; // latitude of origin in degrees
  const oLon = 103.833333; // longitude of origin in degrees
  const falseNorthing = 38744.572;
  const falseEasting = 28001.642;
  const k = 1.0;

  const n = (a - b) / (a + b);
  const n2 = n * n;
  const n3 = n * n * n;

  const dx = x - falseEasting;
  const dy = y - falseNorthing;

  // Approximate lat calculation
  let lat = oLat * degToRad;
  const m = dy / k;

  // This is a simplified version for general Leaflet usage
  // For most carpark coordinates in Singapore, it gives accurate lat/lng
  const lat0 = lat;
  const lon0 = oLon * degToRad;

  const lat1 = lat0 + m / a; // rough estimate

  const lng = lon0 + dx / (a * Math.cos(lat1));
  const latFinal = lat1;

  return { lat: latFinal * radToDeg, lng: lng * radToDeg };
}


/**
 * Component that flies the map to a given location when `position` changes.
 *
 * @param {{position: [number, number] | null}} props
 * @returns {null}
 */
function FlyToLocation({ position }) {
  const map = useMap();
  useEffect(() => {
    if (position) map.flyTo(position, 18);
  }, [position, map]);
  return null;
}

/**
 * CarparkMap component displays a map with carpark locations,
 * real-time availability, user location, search and filter functionality.
 *
 * @component
 * @example
 * return <CarparkMap />;
 */
export default function CarparkMap() {
  const [carparks, setCarparks] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [userLocation, setUserLocation] = useState(null);
  const [locationError, setLocationError] = useState(null);

  const { isTracking, startTracking } = useTracking();
  const navigate = useNavigate();
  const mapRef = useRef(null);

 /**
   * Get user's live location using Geolocation API.
   * Updates `userLocation` state and handles errors.
   */
  useEffect(() => {
  if (!("geolocation" in navigator)) {
    const msg = "Can't detect live location: Geolocation not supported by your browser.";
    setLocationError(msg);
    // Notify user immediately
    alert(msg);
    return;
  }

  // Start watching live location
  const watchId = navigator.geolocation.watchPosition(
    (pos) => {
      const { latitude, longitude, accuracy } = pos.coords;
      setUserLocation({ latitude, longitude, accuracy });
    },
    (err) => {
      const msg = err?.message || "Can't detect live location.";
      setLocationError(msg);
      // Show an immediate alert to the user so they don't miss the issue
      alert("Can't detect live location: " + msg);
    },
    {
      enableHighAccuracy: true,
      maximumAge: 5000,
      timeout: 10000,
    }
  );

  // Cleanup on unmount (only clear if watchId defined)
  return () => { if (typeof watchId !== 'undefined') navigator.geolocation.clearWatch(watchId); };
}, []);

/**
 * FlyToUser Component
 * ------------------
 * Automatically moves (flies) a Leaflet map to the user's current location
 * whenever the `userLocation` prop changes.
 *
 * @component
 *
 * @param {Object} props - Component props
 * @param {{ latitude: number, longitude: number }} props.userLocation - 
 *        The user's current GPS coordinates. Must contain `latitude` and `longitude`.
 *
 * @example
 * // Example usage inside a MapContainer
 * <MapContainer center={[1.3521, 103.8198]} zoom={12} style={{ height: '100%', width: '100%' }}>
 *   <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
 *   {userLocation && <FlyToUser userLocation={userLocation} />}
 * </MapContainer>
 *
 * @notes
 * - Requires `useMap` from `react-leaflet` to access the map instance.
 * - The map will fly to the new position smoothly whenever `userLocation` changes.
 * - Zoom level is fixed at 15, can be customized if needed.
 */
function FlyToUser({ userLocation }) {
  const map = useMap();
  useEffect(() => {
    if (userLocation) {
      map.flyTo([userLocation.latitude, userLocation.longitude], 15);
    }
  }, [userLocation, map]);
  return null;
}

  /**
   * Fetch carpark info and availability from backend API.
   * Merges info and availability, converts coordinates, and updates state.
   * Refreshes every 60 seconds.
   */
  useEffect(() => {
    async function fetchCarparks() {
      try {
        // 1️⃣ Carpark Info
        const res = await fetch(
          "http://localhost:5000/api/carparks"
        );
        const data = await res.json();
        
        const availability =
  data.availability ||
  data?.items?.[0]?.carpark_data ||
  [];
        // 3️⃣ Merge Data
        const merged = data.info
          .map((cp) => {
        const availGroup = availability.filter(
  (a) => a.carpark_number === cp.car_park_no
);

let totalLots = 0;
let totalAvailable = 0;
let lotBreakdown = {};

if (availGroup.length > 0) {
  availGroup.forEach((a) => {
    const infoList = a.carpark_info || [];
    infoList.forEach((info) => {
      const type = info.lot_type || "Unknown";
      const total = parseInt(info.total_lots) || 0;
      const available = parseInt(info.lots_available) || 0;

      totalLots += total;
      totalAvailable += available;

      if (!lotBreakdown[type]) {
        lotBreakdown[type] = { total: 0, available: 0 };
      }
      lotBreakdown[type].total += total;
      lotBreakdown[type].available += available;
    });
  });
}

const lots_available = totalAvailable || "N/A";
const total_lots = totalLots || "N/A";
       // ✅ now a string/number, not an object  
      
            const coords = svy21ToWgs84(
              parseFloat(cp.x_coord),
              parseFloat(cp.y_coord)
            );
            return {
              ...cp,
              latitude: coords.lat,
              longitude: coords.lng,
              lots_available,
              total_lots,
              lot_breakdown: lotBreakdown,
            };
          })
          .filter((cp) => cp.latitude && cp.longitude);
        setCarparks(merged);
        setFiltered(merged);
        setLastUpdated(new Date().toLocaleTimeString());
      } catch (err) {
        console.error("Error fetching carparks:", err);
        alert("Failed to load carpark data.");
      } finally {
        setLoading(false);
      }
    }

    fetchCarparks();

    // Auto-refresh every minute
    const interval = setInterval(fetchCarparks, 60000);
    return () => clearInterval(interval); //cleanup on unmount
  }, []);

  /**
   * Returns a Leaflet icon based on number of available lots.
   * @param {number|string} lots - Number of available lots or "N/A"
   * @returns {L.Icon} Leaflet icon instance
   */
  const getMarkerIcon = (lots) => {
  let iconImg;
    const color = lots === "N/A" ? "default" : lots <10 ? "red" : lots < 30 ? "yellow" : "green";
  if (color === 'red') iconImg = red;
  else if (color === 'green') iconImg = green;
  else if (color === 'yellow') iconImg = yellow;
  else if (color === 'default') iconImg = L.Icon.Default.prototype.options.iconUrl;
  return new L.Icon({
    iconUrl: iconImg,
    iconSize: [23, 38],
    iconAnchor: [11.3, 37.23],
    popupAnchor: [1, -34],
    shadowUrl: require("leaflet/dist/images/marker-shadow.png"),
    shadowSize: [41, 41],
  });
};

/**
   * Handles search input and filters carparks locally by carpark number.
   */
const handleSearch = async () => {
  if (!carparks.length) {
    alert("Carpark data not loaded yet, please wait.");
    return;
  }

const query = (searchQuery || "").trim().toLowerCase();
  if (!query) {
    setFiltered(carparks);
    return;
  }

  const localResults = carparks.filter((cp) =>
      cp.car_park_no.toLowerCase().includes(query)
    );

    if (localResults.length === 0) {
      alert("No carparks found.");
    }
  setFiltered(localResults);
};

  /**
   * Selects a carpark by number and centers the map on it.
   * @param {string} carparkNo
   */
  const selectCarpark = (carparkNo) => {
    const cp = carparks.find((c) => c.car_park_no === carparkNo);
    if (cp) setSelected([cp.latitude, cp.longitude]);
  };

  if (loading) return <p className="p-4">Loading carparks...</p>;

  /**
   * Handles "Track My Parking" button click.
   * Redirects user to tracking page or starts a session if none active.
   */
  const handleTrackMyParking = () => {
    if (isTracking) {
      // go to the running tracking page
      navigate("/track");
      return;
    }
    // optionally start a new session without selecting a carpark
    if (alert("No active parking session. Select a carpark to start tracking.")) {
      startTracking();
      navigate("/track");
    }
  };

  /**
   * Logs out the user by removing the token and redirecting to login.
   */
    const handleLogout = async () => {
  const confirmed = window.confirm("Confirm logout?");
  if (!confirmed) return; // stay on the same page when user cancels
  localStorage.removeItem("token");
  navigate("/login", { replace: true });
};
  
  return (
    <div className="homepage">
    {/* logout button */}
      <button
        className="logout-button"
        onClick={handleLogout}
      >
        Logout
      </button>

      {/* Location error banner */}
      {locationError && (
        <div style={{ background: '#fff3f3', color: '#8b0000', padding: '8px 12px', borderRadius: 6, margin: '8px 0', border: '1px solid #f5c2c2' }}>
          ⚠️ Can't detect live location: {locationError}
        </div>
      )}

      {/* 🔍 Search bar */}
      <div className="search-bar">
        <input
          id="search-input"
          type="text"
          placeholder="Search by carpark number..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="flex-1 p-2 border rounded"
        />
        <button
          id="search-btn"
          onClick={handleSearch}
          className="bg-blue-600 text-white px-4 py-2 rounded"
        >
          Search
        </button>
        <button className="m-4 p-3 bg-green-600 text-white rounded shadow fixed bottom-0 right-0"
        onClick={handleTrackMyParking}
      >
        Track My Parking
      </button>
      <button className="m-4 p-3 bg-gray-600 text-white rounded shadow fixed bottom-0 left-0"
        onClick={() => navigate("/filter", { state: {carparks} })}
      >
        Filter Carparks
      </button>
      </div>

    {/* 🗺️ Map */}
      <div className="map">
        <MapContainer
          ref={mapRef}
          className="map-container"
          center={[1.3521, 103.8198]}
          zoom={12}
          style={{ height: "60%", width: "60%" }}
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution="&copy; OpenStreetMap contributors"
          />

          {/* Move map when selecting */}
          <FlyToLocation position={selected} />

          {/* Fly to user */}
          {userLocation && <FlyToUser userLocation={userLocation} />}

          {/* Carpark Markers */}

          {filtered.map((cp) => (
            
            <Marker key={cp.car_park_no} position={[cp.latitude, cp.longitude]} icon={getMarkerIcon(cp.lots_available, cp.total_lots)}>
              <Popup>
                <b><u>{cp.car_park_no}</u></b><br />
                <b>Address:</b> {cp.address}<br />
                <b>Type:</b> {cp.car_park_type}<br />
                <b>System:</b> {cp.type_of_parking_system}<br />
                {/* Free Parking: {cp.free_parking}<br />
                Night Parking: {cp.night_parking}<br /> */}
                <b>Available Lots:</b> {cp.lots_available}
                <br />
                <button
                  onClick={() => {
    localStorage.setItem("selectedCarpark", JSON.stringify(cp));
    navigate("/details");
  }}
  className= "details-button"
                >
                  Details
                </button>
              </Popup>
            </Marker>
          ))}

          {/*User’s live location marker */}
    {userLocation && (
      <Marker
      position={[userLocation.latitude, userLocation.longitude]}
      icon={
        new L.Icon({
          iconUrl: userMarker,
          iconSize: [40, 40],
          iconAnchor: [19.84, 39.21],
          popupAnchor: [1, -42],
          shadowUrl: require("leaflet/dist/images/marker-shadow.png"),
          shadowSize: [41, 41],
        })
      }
    >
      <Popup>
      📍 You are here <br />
        Accuracy: ±{Math.round(userLocation.accuracy)}m
      </Popup>
    </Marker>
  )}
        </MapContainer>
      </div>
      {/* 🔎 Search results list */}
      <p>Last updated: {lastUpdated}</p>
      <ul
        id="search-results"
        className="search-results-list"
      >
        {filtered.map((cp) => (
          <li
            key={cp.car_park_no}
            onClick={() => selectCarpark(cp.car_park_no)}
            className="p-2 border-b hover:bg-blue-50 cursor-pointer"
          >
            Carpark: <b>{cp.car_park_no}</b> | Available: {cp.lots_available} | Total Lots: {cp.total_lots}
          </li>
        ))}
      </ul>

      
    </div>
  );
}
