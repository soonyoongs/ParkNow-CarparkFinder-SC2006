from datetime import datetime
import random
import threading
import time
from typing import List, Dict, Optional
from persistent_data import CarparkDatabase
from systemobjects import User, Carpark, ParkingSession, ParkingFee
import requests

class AuthenticationControl:
    def __init__(self):
        self.db = CarparkDatabase.get_instance()
    
    def validate_credentials(self, email: str, password: str) -> Dict:
        user = self.db.get_user(email)
        if not user:
            return {"success": False, "message": "User not found"}
        
        if user.verify_password(password):
            return {"success": True, "user": user, "message": "Login successful"}
        else:
            return {"success": False, "message": "Invalid password"}
    
    def check_registered_account(self, email: str) -> bool:
        return self.db.get_user(email) is not None
    
    def grant_access(self, user: User) -> Dict:
        return {
            "access_granted": True,
            "user_id": user.user_id,
            "name": user.name,
            "vehicle_number": user.vehicle_number
        }
    
    def deny_access(self, reason: str) -> Dict:
        return {"access_granted": False, "reason": reason}
    
    def register_user(self, name: str, email: str, password: str, vehicle_number: str) -> Dict:
        if self.check_registered_account(email):
            return {"success": False, "message": "Email already registered"}
        
        user = User(name, email, password, vehicle_number)
        if self.db.add_user(user):
            return {"success": True, "message": "Registration successful", "user": {"name": user.name, "email": user.email, "password": user.hashed_password, "vehicle_number": user.vehicle_number}}
        else:
            return {"success": False, "message": "Registration failed"}

class CarparkDataControl:
    def __init__(self):
        self.db = CarparkDatabase.get_instance()
        self.cache = {}
        self.cache_timeout = 300  # 5分钟缓存
    
    def refresh_availability(self) -> bool:
        # 模拟从外部API获取最新数据
            try:
                avail_url = "https://api.data.gov.sg/v1/transport/carpark-availability"
                resp = requests.get(avail_url)
                resp.raise_for_status()
                avail_data = resp.json().get("items", [])[0].get("carpark_data", [])

                avail_lookup = {c['carpark_number']: int(c['carpark_info'][0]['lots_available']) for c in avail_data}

                for carpark in self.db.get_carparks():
                    if carpark.carpark_id in avail_lookup:
                        carpark.lots_available = avail_lookup[carpark.carpark_id]
            
                self.db.last_updated = datetime.now()
                return True
            except Exception as e:
                return self.handle_api_errors(e)
    
    def start_auto_refresh(self,interval=60):
    # Refreshes carpark availability every `interval` seconds in the background.
        def refresh_loop():
            while True:
                success = self.refresh_availability()
                if success:
                    print(f"[{datetime.now().strftime('%H:%M:%S')}] Availability refreshed.")
                else:
                    print(f"[{datetime.now().strftime('%H:%M:%S')}] Failed to refresh availability.")
                time.sleep(interval)
    
        thread = threading.Thread(target=refresh_loop, daemon=True)
        thread.start()
    
    def cache_data(self, key: str, data: any) -> None:
        self.cache[key] = {
            'data': data,
            'timestamp': datetime.now()
        }
    
    def get_cached_data(self, key: str) -> Optional[any]:
        if key in self.cache:
            cache_entry = self.cache[key]
            if (datetime.now() - cache_entry['timestamp']).total_seconds() < self.cache_timeout:
                return cache_entry['data']
        return None
    
    def handle_api_errors(self, error: Exception) -> bool:
        print(f"API Error: {error}")
        # 在实际应用中，这里会有更复杂的错误处理逻辑
        return False

class ParkingLocationControl:
    def __init__(self):
        self.db = CarparkDatabase.get_instance()
    
    def save_car_location(self, user_id: str, level_number: str, lot_number: str) -> Dict:
        session = ParkingSession(level_number, lot_number)
        
        if self.db.add_parking_session(session):
            return {
                "success": True,
                "message": "Car location saved successfully",
                "session_id": session.session_id,
                "location": f"Level {level_number}, Lot {lot_number}"
            }
        else:
            return {
                "success": False,
                "message": "Failed to save car location"
            }
    
    # def adjust_manual_location(self, session_id: str, new_level: str, new_lot: str) -> Dict:
    #     session = self.db.get_parking_session(session_id)
    #     if not session:
    #         return {"success": False, "message": "Session not found"}
        
    #     session.level_number = new_level
    #     session.lot_number = new_lot
        
    #     if self.db.update_parking_session(session):
    #         return {
    #             "success": True,
    #             "message": "Location adjusted successfully",
    #             "new_location": f"Level {new_level}, Lot {new_lot}"
    #         }
    #     else:
    #         return {"success": False, "message": "Failed to adjust location"}
    
    # def send_confirmation(self, session_id: str) -> Dict:
    #     session = self.db.get_parking_session(session_id)
    #     if session:
    #         return {
    #             "success": True,
    #             "message": "Location confirmed",
    #             "session_id": session_id,
    #             "location": f"Level {session.level_number}, Lot {session.lot_number}",
    #             "start_time": session.start_time
    #         }
    #     else:
    #         return {"success": False, "message": "Session not found"}

class CarparkDiscoveryControl:
    def __init__(self):
        self.db = CarparkDatabase.get_instance()
        self.data_control = CarparkDataControl()
    
    def fetch_nearby_carparks(self, user_location: Dict, radius_km: float = 5.0) -> List[Carpark]:
        # 在实际应用中，这里会根据用户位置和半径过滤停车场
        # 现在返回所有停车场作为示例
        self.data_control.refresh_availability()
        return self.db.get_carparks()
    
    def apply_filters(self, carparks: List[Carpark], filters: Dict) -> List[Carpark]:
        return self.db.filter_carparks(filters)
    
    def mark_full_carparks(self, carparks: List[Carpark]) -> List[Dict]:
        result = []
        for carpark in carparks:
            status = "FULL" if carpark.get_available_lots() == 0 else "AVAILABLE"
            result.append({
                "carpark": carpark,
                "status": status,
                "available_lots": carpark.get_available_lots()
            })
        return result

# class NavigationControl:
#     def __init__(self):
#         from boundaryClass import GPSInterface
#         self.gps_interface = GPSInterface()
    
    # def generate_directions(self, start_location: Dict, end_carpark: Carpark) -> Dict:
    #     # 模拟生成导航路线
    #     try:
    #         start_coords = self.gps_interface.get_location()
            
    #         directions = {
    #             "start": start_location,
    #             "destination": end_carpark.get_location(),
    #             "distance_km": 2.5,  # 模拟距离
    #             "estimated_time_minutes": 15,
    #             "steps": [
    #                 f"Start from {start_location}",
    #                 f"Head north on Main St for 1.2 km",
    #                 f"Turn right onto {end_carpark.location}",
    #                 f"Destination will be on the right"
    #             ]
    #         }
    #         return directions
    #     except Exception as e:
    #         return self.handle_gps_signal_failure(e)
    
    # def handle_gps_signal_failure(self, error: Exception) -> Dict:
    #     return {
    #         "success": False,
    #         "error": "GPS signal failure",
    #         "message": "Please check your GPS connection and try again"
    #     }
    
    # def calculate_travel_time(self, distance_km: float, traffic_condition: str = "normal") -> int:
    #     # 根据距离和交通状况计算预计时间
    #     base_speed = 30  # km/h in normal traffic
    #     if traffic_condition == "heavy":
    #         base_speed = 15
    #     elif traffic_condition == "light":
    #         base_speed = 40
        
    #     travel_time_hours = distance_km / base_speed
    #     return int(travel_time_hours * 60)  # 返回分钟数

class ParkingTimerControl:
    def __init__(self):
        self.db = CarparkDatabase.get_instance()
    
    def start_parking(self, user_id: str, carpark_id: str, level: str, lot: str) -> Optional[ParkingSession]:
        """Starts a new parking session."""
        session = ParkingSession(
            user_id=user_id,
            carpark_id=carpark_id,
            level=level,
            lot_number=lot
        )
        if self.db.add_parking_session(session):
            return session
        return None
    
    def stop_parking(self, session_id: str) -> Dict:
        """Stops a parking session and calculates the final fee."""
        session = self.db.get_parking_session(session_id)
        if not session:
            return {"success": False, "message": "Session not found"}
        
        session.end_parking_session()
        duration = session.calculate_parking_duration()
        
        # Create fee calculator (new logic)
        fee_calculator = ParkingFee(session_id)
        final_fee = fee_calculator.calculate_fee()
        
        self.db.update_parking_session(session)
        
        return {
            "success": True,
            "session_id": session_id,
            "start_time": session.start_time,
            "end_time": session.end_time,
            "duration_minutes": duration,
            "final_fee": final_fee
        }
    
    def is_parking_active(self, session_id: str) -> bool:
        session = self.db.get_parking_session(session_id)
        return session is not None and session.status == "active"
    
    def update_duration_fee(self, session_id: str) -> Dict:
        """Updates the current duration and estimated fee for an active session."""
        session = self.db.get_parking_session(session_id)
        if not session:
            return {"success": False, "message": "Session not found"}
        
        duration = session.calculate_parking_duration()
        
        # Create fee calculator (new logic)
        fee_calculator = ParkingFee(session_id)
        current_fee = fee_calculator.calculate_fee()
        
        return {
            "success": True,
            "session_id": session_id,
            "duration_minutes": duration,
            "current_fee": current_fee
        }
    
    # def send_reminders(self, session_id: str, reminder_type: str = "duration") -> bool:
    #     session = self.db.get_parking_session(session_id)
    #     if not session:
    #         return False
        
    #     duration = session.calculate_parking_duration()
        
    #     if reminder_type == "duration" and duration >= 60:
    #         print(f"Reminder: You have been parked for {duration} minutes.")
    #         return True
    #     elif reminder_type == "completion" and duration >= 120: # 示例：停车2小时
    #         print(f"Reminder: Parking session {session_id} ending soon.")
    #         return True
        
    #     return False
