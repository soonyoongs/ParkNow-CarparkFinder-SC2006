import { useState, useEffect } from "react";

export default function TrackParking() {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isTracking, setIsTracking] = useState(true);
  const [showSummary, setShowSummary] = useState(false); // Controls summary view

  // 🕒 Timer effect
  useEffect(() => {
    if (!isTracking) return;

    const startTime = new Date();
    const interval = setInterval(() => {
      const elapsed = Math.floor((new Date() - startTime) / 1000);
      setElapsedSeconds(elapsed);
    }, 1000);

    return () => clearInterval(interval);
  }, [isTracking]);

  // 🧮 Derived values
  const minutes = Math.floor(elapsedSeconds / 60);
  const seconds = elapsedSeconds % 60;
  const fee = ((elapsedSeconds / 3600) * 1.5).toFixed(2); // $1.50/hr

  // 🛑 Stop tracking and show summary
  const stopTracking = () => {
    setIsTracking(false);
    setShowSummary(true);
  };

  // 🔙 Back to main page
  const goBack = () => {
    window.location.href = "/main";
  };

  return (
    <div className="max-w-md mx-auto mt-10 p-6 bg-white rounded-lg shadow text-center">
      {!showSummary ? (
        <>
          <h1 className="text-2xl font-semibold mb-6">Track Parking</h1>

          <div id="parking-info" className="space-y-2 mb-6">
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
              onClick={stopTracking}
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
