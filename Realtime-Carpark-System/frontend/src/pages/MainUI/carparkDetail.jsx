import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTracking } from "../ParkingSessionUI/tracking";

/**
 * CarparkDetail component displays detailed information for a selected carpark.
 * It allows the user to start a parking session, navigate to the carpark on Google Maps,
 * and view available lots by type.
 *
 * @component
 * @example
 * return <CarparkDetail />;
 */
export default function CarparkDetail() {
  const { startTracking, isTracking, startLocation } = useTracking();
  const [carpark, setCarpark] = useState(null);
  const navigate = useNavigate();

   /**
   * Load the selected carpark from localStorage when component mounts.
   */
  useEffect(() => {
    const cp = JSON.parse(localStorage.getItem("selectedCarpark"));
    if (cp) setCarpark(cp);
  }, []);

   /**
   * Starts a parking session at the given carpark.
   * Handles cases for:
   * - No prior sessions
   * - Active session at the same or different carpark
   * - Previously stopped session
   * Saves the carpark to localStorage and updates sessionStorage accordingly.
   *
   * @param {Object} cp - Carpark object selected by the user
   */
  const saveCurrentLocation = (cp) => {
    const allSaved = JSON.parse(localStorage.getItem("allSavedLocations") || "[]");
    const alreadySaved = allSaved.some((item) => item.car_park_no === cp.car_park_no);

    const activeSession = JSON.parse(sessionStorage.getItem("tracking_activeSession") || "null");
    const lastStopped = JSON.parse(sessionStorage.getItem("tracking_lastStopped") || "null");

    // CASE 1: No prior sessions -> start immediately
    if (!activeSession && !lastStopped) {
      if (!alreadySaved) allSaved.push(cp);
      localStorage.setItem("allSavedLocations", JSON.stringify(allSaved));

      sessionStorage.setItem(
        "tracking_active_session",
        JSON.stringify({ car_park_no: cp.car_park_no, startTime: new Date().toISOString() })
      );
      sessionStorage.setItem(
        "tracking_activeSession",
        JSON.stringify({ car_park_no: cp.car_park_no, startTime: new Date().toISOString() })
      );

      alert("🚗 Starting your parking session!");
      startTracking(cp);
      navigate("/track");
      return;
    }

    // If there's an active session at same carpark -> redirect to tracking
    if (activeSession && activeSession.car_park_no === cp.car_park_no) {
      alert("You already have an active parking session at this location. Redirecting to tracking page...");
      navigate("/track");
      return;
    }

    // If there's active session at another carpark -> confirm ending it
    if (activeSession && activeSession.car_park_no !== cp.car_park_no) {
      const msg = [
        `⚠️ Active parking session detected at ${activeSession.car_park_no || activeSession.address || "another location"}.`,
        `Do you want to end that session and start a new one at ${cp.car_park_no || cp.address || "this location"}?`,
      ].join("\n\n");

      const confirmNew = window.confirm(msg);
      if (!confirmNew) return; // user cancelled

      // move active -> lastStopped and clear active
      sessionStorage.setItem("tracking_lastStopped", JSON.stringify(activeSession));
      sessionStorage.removeItem("tracking_activeSession");
    }

    // If there is a previously stopped session at this carpark -> confirm before starting
    if (lastStopped && lastStopped.car_park_no === cp.car_park_no) {
      const confirmRestart = window.confirm(
        "You had a previous (stopped) parking session at this location. Start a new session here?"
      );
      if (!confirmRestart) return;
      // clear lastStopped if user chooses to start new
      sessionStorage.removeItem("tracking_lastStopped");
    }

    // Start new session (covers cases after confirmations)
    if (!alreadySaved) {
      allSaved.push(cp);
      localStorage.setItem("allSavedLocations", JSON.stringify(allSaved));
    }

    sessionStorage.setItem(
      "tracking_activeSession",
      JSON.stringify({ car_park_no: cp.car_park_no, startTime: new Date().toISOString() })
    );

    alert("🚗 Starting new parking session at this location...");
    startTracking(cp);
    navigate("/track");
  };

  /**
   * Opens Google Maps in a new tab for navigation to the carpark.
   *
   * @param {Object} cp - Carpark object
   */
  const handleNavigate = (cp) => {
    window.open(
      `https://www.google.com/maps/search/?api=1&query=${cp.latitude},${cp.longitude}`,
      "_blank"
    );
  };

  if (!carpark) {
    return <p className="p-4">No carpark selected.</p>;
  }

  return (
    <div className="max-w-md mx-auto mt-8 p-4 bg-white shadow rounded-lg">
      <h2 className="text-xl font-semibold mb-4 text-center">Carpark Details</h2>

      <div id="carpark-info" className="carpark-detail">
        <p>
          <strong>Carpark Number:</strong> {carpark.car_park_no}
        </p>
        <p>
          <strong>Address:</strong> {carpark.address}
        </p>
        <p>
          <strong>Type:</strong> {carpark.car_park_type}
        </p>
        <p>
          <strong>System:</strong> {carpark.type_of_parking_system}
        </p>
        <p>
          <strong>Free Parking:</strong> {carpark.free_parking}
        </p>
        <p>
          <strong>Night Parking:</strong> {carpark.night_parking}
        </p>
        <p>
          <strong>Available Lots:</strong> {carpark.lots_available} / {carpark.total_lots}
        </p>
        {carpark.lot_breakdown &&
          Object.entries(carpark.lot_breakdown).map(([type, data]) => {
            const lotNames = {
              C: "Car",
              H: "Heavy Vehicle",
              Y: "Motorcycle",
              S: "Motorcycle with side car",
            };

            if (!(type in lotNames)) return null;
            if (data.total === 0) return null;
            const label = lotNames[type];
            return (
              <div key={type}>
                {label}: {data.available} / {data.total}
              </div>
            );
          })}
      </div>

      <div className="mt-6 flex flex-col gap-2">
        <button
          id="save-location-btn"
          onClick={() => saveCurrentLocation(carpark)}
          className="bg-blue-600 text-white py-2 rounded hover:bg-blue-700"
        >
          Start Parking Here!
        </button>
        <button
          id="navigate-btn"
          onClick={() => handleNavigate(carpark)}
          className="bg-green-600 text-white py-2 rounded hover:bg-green-700"
        >
          Navigate
        </button>

        <button onClick={() => navigate("/main")}>Back</button>
      </div>
    </div>
  );
}


