import { BrowserRouter, Routes, Route } from "react-router-dom";
import {LoginUI} from "./pages/LoginUI/Login";
import CreateAccount from "./pages/LoginUI/CreateAccount"; 
import CarparkMap from "./pages/MainUI/MainPage";
import CarparkDetail from "./pages/MainUI/carparkDetail";
import FilterCarparks from "./pages/MainUI/filter";
import TrackParking from "./pages/ParkingSessionUI/tracking";
import ProtectedRoute from "./components/ProtectedRoute";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public route (before login) */}
        <Route path="/login" element={<LoginUI />} />
        <Route path="/create-account" element={<CreateAccount />} /> 

        {/* Protected routes (pages only accesible after login*/}
        <Route
          path="/main"
          element={
            <ProtectedRoute>
              <CarparkMap />
            </ProtectedRoute>
          }
        />
        <Route
          path="/filter"
          element={
            <ProtectedRoute>
              <FilterCarparks />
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






