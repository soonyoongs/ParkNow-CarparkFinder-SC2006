import { useState, useEffect } from "react";

export default function TrackParking() {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isTracking, setIsTracking] = useState(true);
  const [isSummary, setIsSummary] = useState(false);

  useEffect(() => {
    if (!isTracking) return;

    const startTime = new Date();
    const interval = setInterval(() => {
      const elapsed = Math.floor((new Date() - startTime) / 1000);
      setElapsedSeconds(elapsed);
    }, 1000);

    return () => clearInterval(interval);
  }, [isTracking]);

  const minutes = Math.floor(elapsedSeconds / 60);
  const seconds = elapsedSeconds % 60;
  const fee = ((elapsedSeconds / 3600) * 1.5).toFixed(2); // $1.50/hr

  const stopTracking = () => {
    setIsTracking(false);
    setIsSummary(true);
  };

  const handleOk = () => {
    window.location.href = "/main"; // redirect to main page
  };

  return (
    <div className="max-w-md mx-auto mt-10 p-6 bg-white rounded-lg shadow text-center">
      {!isSummary ? (
        <>
          <h1 className="text-2xl font-semibold mb-6">Track Parking</h1>

          <div id="parking-info" className="space-y-2 mb-6">
            <p className="text-lg">
              Elapsed Time:{" "}
              <span id="elapsed-time" className="font-mono">
                {minutes}:{seconds.toString().padStart(2, "0")}
              </span>
            </p>
            <p
