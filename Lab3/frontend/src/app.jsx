import { BrowserRouter, Routes, Route } from "react-router-dom";
import {LoginUI} from "./LoginUI/Login";
import CarparkMap from "./MainUI/MainPage";
import CarparkDetail from "./MainUI/carparkDetail";
import TrackParking from "./ParkingSession/tracking";
import {ProtectedRoute} from "./components/ProtectedRoute";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public route (before login) */}
        <Route path="/login" element={<LoginUI />} />

        {/* Protected routes (pages only accesible after login*/}
        <Route
          path="/home"
          element={
            <ProtectedRoute>
              <Home />
            </ProtectedRoute>
          }
        />
        <Route
          path="/details"
          element={
            <ProtectedRoute>
              <CarparkDetail />
            </ProtectedRoute>
          }
        />
        <Route
          path="/track"
          element={
            <ProtectedRoute>
              <TrackParking />
            </ProtectedRoute>
          }
        />

        {/* Redirect all unknown paths to login */}
        <Route path="*" element={<LoginUI />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;


