import { useState, useEffect, createContext, useContext } from "react";
import { useNavigate } from "react-router-dom";

/**
 * Context for tracking parking sessions.
 * Stores session state, start location, elapsed time, and provides functions
 * to start, stop, and reset tracking.
 */
const TrackingContext = createContext(null);

/**
 * Provider component for parking tracking.
 * Wrap your app or relevant component tree with this provider to maintain
 * tracking state across routes.
 *
 * @param {Object} props
 * @param {React.ReactNode} props.children - child components to wrap
 */
export function TrackingProvider({ children }) {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  /** Whether a parking session is currently active */
  const [isTracking, setIsTracking] = useState(false);

  /** Timestamp of the current session start */
  const [sessionStart, setSessionStart] = useState(null);

  /**
   * Start location object for the session, persisted in sessionStorage.
   * Example: { car_park_no, address, latitude, longitude }
   */
  const [startLocation, setStartLocation] = useState(() => {
    try {
      const raw = sessionStorage.getItem("tracking_startLocation");
      return raw ? JSON.parse(raw) : null;
    } catch {
     return null;
    }
  });

/** Update elapsed time every second if tracking is active */
  useEffect(() => {
    let interval = null;
    if (isTracking) {
      const start = sessionStart ?? Date.now();
      if (!sessionStart) setSessionStart(start);
      interval = setInterval(() => {
        setElapsedSeconds(Math.floor((Date.now() - start) / 1000));
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isTracking, sessionStart]);

  /**
   * Start a parking session.
   *
   * @param {Object|null} location - Optional carpark location to start session at
   * @property {string} location.car_park_no - Carpark number
   * @property {string} location.address - Carpark address
   */
  const startTracking = (location = null) => {
    const start = new Date()
    const weekday = start.getDay(); // 0 (Sun) to 6 (Sat)
    console.log("Starting tracking at:", new Date(start).toISOString());
    setSessionStart(start);
    setElapsedSeconds(0);
    setIsTracking(true);
    if (location) {
      setStartLocation(location);
      try { sessionStorage.setItem("tracking_startLocation", JSON.stringify(location)); 
        sessionStorage.removeItem("tracking_lastStopped"); // clear previous stopped marker
      } catch {}
    }
    
    //send info to backend to calculate initial fee
    fetch("http://localhost:5000/api/calculate_fee", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      carpark_id: location?.carpark_id || location?.car_park_no,
      start_time: start.toISOString(),
      weekday: weekday
    })
  })
    .then((res) => res.json())
    .then((data) => {
      console.log("Initial fee calculation from backend:", data.fee);
    })
    .catch((err) => console.error("Failed to calculate fee:", err));
  };

  /**
   * Stop the current parking session.
   * Saves last stopped location and removes active session state.
   */
  const stopTracking = () => {
    setIsTracking(false);
  
    try {
      if (startLocation) {
        sessionStorage.setItem("tracking_lastStopped", JSON.stringify(startLocation));
        sessionStorage.removeItem("tracking_activeSession");
      } 
      // remove live startLocation so provider reflects stopped state
      setStartLocation(null);
      sessionStorage.removeItem("tracking_startLocation");
    } catch (e) {
      console.error("Error persisting last stopped location:", e);
    }

    try {
      if (startLocation && startLocation.car_park_no) {
        const allSaved = JSON.parse(localStorage.getItem("allSavedLocations") || "[]");
        const filtered = allSaved.filter(item => item.car_park_no !== startLocation.car_park_no);
        localStorage.setItem("allSavedLocations", JSON.stringify(filtered));
      }
    } catch (e) {
      // ignore storage errors
      console.error("Error updating saved locations on stop:", e);
    }
  };

  /** Reset all tracking state and elapsed time */
  const resetTracking = () => {
    setIsTracking(false);
    setSessionStart(null);
    setElapsedSeconds(0);
    setStartLocation(null);
    try { sessionStorage.removeItem("tracking_startLocation"); } catch {}
  };

  return (
    <TrackingContext.Provider
      value={{
        elapsedSeconds,
        isTracking,
        sessionStart,
        startTracking,
        stopTracking,
        resetTracking,
        startLocation
      }}
    >
      {children}
    </TrackingContext.Provider>
  );
}

/** Custom hook to access tracking context */
export function useTracking() {
  return useContext(TrackingContext);
}

/**
 * TrackParking component
 * UI for displaying elapsed parking time, estimated fee,
 * and stopping the current parking session.
 *
 * Consumes tracking context from TrackingProvider.
 */
export default function TrackParking() {
  const { elapsedSeconds, isTracking, stopTracking, startLocation } = useTracking();
  const [showSummary, setShowSummary] = useState(false);
  const navigate = useNavigate();

  const minutes = Math.floor(elapsedSeconds / 60);
  const seconds = elapsedSeconds % 60;
  const fee = ((elapsedSeconds / 3600) * 1.5).toFixed(2); // $1.50/hr

  const handleStop = () => {
    stopTracking();
    setShowSummary(true);
  };

  const goBack = () => navigate("/main");

  // Label for the current tracked location
  let locLabel = "No location recorded";
  if (startLocation) {
    const cpno =  startLocation.car_park_no;
    const addr = startLocation.address;
    const parts = [];
  if (cpno) parts.push(String(cpno));
  if (addr) parts.push(String(addr));
  
  if (parts.length > 0) {
    locLabel = parts.join(" -- ");
  } 
  else {
    locLabel = "Saved location";
  }
  }
  return (
    <div className="max-w-md mx-auto mt-10 p-6 bg-white rounded-lg shadow text-center">
      {!showSummary ? (
        <>
          <h1>Track Parking</h1>

          <div id="parking-info" className="space-y-2 mb-6">
            <p><strong>Parking Location: </strong>{locLabel}</p>
            <p className="text-lg">
              Elapsed Time:{" "}
              <span id="elapsed-time" className="font-mono">
                {minutes}:{seconds.toString().padStart(2, "0")}
              </span>
            </p>
            <p className="text-lg">
              Estimated Fee: $<span id="fee">{fee}</span>
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <button
              onClick={handleStop}
              className="bg-red-600 text-white py-2 rounded hover:bg-red-700"
            >
              Stop Tracking
            </button>
            <button
              onClick={goBack}
              className="bg-gray-500 text-white py-2 rounded hover:bg-gray-600"
            >
              Back
            </button>
          </div>
        </>
      ) : (
        <>
          <h1 className="text-2xl font-semibold mb-6">Parking Summary</h1>
          <p className="text-lg">
            Total Time Parked:{" "}
            <span className="font-mono">
              {minutes}:{seconds.toString().padStart(2, "0")}
            </span>
          </p>
          <p className="text-lg">
            Total Fee: $<span className="font-mono">{fee}</span>
          </p>
          <button
            onClick={goBack}
            className="mt-6 bg-gray-500 text-white py-2 rounded hover:bg-gray-600"
          >
            Back
          </button>
        </>
      )}
    </div>
  );
}
