from datetime import datetime
from typing import List, Dict
from controlClass import  CarparkDiscoveryControl, NavigationControl, ParkingTimerControl, ParkingLocationControl
from systemobjects import Carpark


class GPSInterface:
    def get_location(self) -> Dict:
        # 模拟GPS获取位置
        return {
            "latitude": 1.3521,
            "longitude": 103.8198,
            "accuracy": 10.0,
            "timestamp": datetime.now()
        }
    
    def send_location(self, location: Dict) -> bool:
        print(f"Location sent: {location}")
        return True
    
    def show_gps_signal_status(self) -> Dict:
        return {
            "status": "strong",
            "satellites": 8,
            "last_update": datetime.now()
        }

class AuthenticationInterface:
    def __init__(self):
        from controlClass import AuthenticationControl
        self.auth_control = AuthenticationControl()
    
    def login_screen(self, email: str, password: str) -> Dict:
        result = self.auth_control.validate_credentials(email, password)
        
        if result["success"]:
            access_result = self.auth_control.grant_access(result["user"])
            self.confirm_login(access_result)
            return access_result
        else:
            error_result = self.auth_control.deny_access(result["message"])
            self.show_error(error_result["reason"])
            return error_result
    
    def show_error(self, error_message: str) -> None:
        print(f"Authentication Error: {error_message}")
    
    def confirm_login(self, login_result: Dict) -> None:
        if login_result["access_granted"]:
            print(f"Login confirmed for user: {login_result['name']}")
        else:
            print("Login failed")

class UserInterface:
    def __init__(self):
        self.discovery_control = CarparkDiscoveryControl()
        self.navigation_control = NavigationControl()
        self.timer_control = ParkingTimerControl()
        self.location_control = ParkingLocationControl()
        self.gps_interface = GPSInterface()
    
    def render_map(self, carparks: List[Carpark]) -> Dict:
        marked_carparks = self.discovery_control.mark_full_carparks(carparks)
        
        return {
            "carparks": [
                {
                    "name": item["carpark"].name,
                    "location": item["carpark"].location,
                    "status": item["status"],
                    "available_lots": item["available_lots"],
                    "coordinates": self._get_simulated_coordinates(item["carpark"].location)
                }
                for item in marked_carparks
            ],
            "last_updated": datetime.now()
        }
    
    def _get_simulated_coordinates(self, location: str) -> Dict:
        # 模拟根据地址生成坐标
        import hashlib
        hash_obj = hashlib.md5(location.encode())
        hash_hex = hash_obj.hexdigest()
        
        # 使用哈希值生成模拟坐标
        lat = 1.3 + (int(hash_hex[:8], 16) % 1000) / 10000.0
        lng = 103.7 + (int(hash_hex[8:16], 16) % 1000) / 10000.0
        
        return {"latitude": lat, "longitude": lng}
    
    def show_carpark_info(self, carpark: Carpark) -> Dict:
        return {
            "name": carpark.name,
            "location": carpark.location,
            "available_lots": carpark.get_available_lots(),
            "total_lots": carpark.total_lots,
            "hourly_rates": carpark.parking_rate,
            "operating_hours": carpark.operating_hours,
            "last_updated": carpark.last_updated
        }
    
    def search_input(self, search_keyword: str) -> List[Carpark]:
        from persistent_data import CarparkDatabase
        db = CarparkDatabase.get_instance()
        return db.search_carparks(search_keyword)
    
    def filter_input(self, filter_criteria: Dict) -> List[Carpark]:
        from persistent_data import CarparkDatabase
        db = CarparkDatabase.get_instance()
        return db.filter_carparks(filter_criteria)
    
    def display_timer(self, session_id: str) -> Dict:
        return self.timer_control.update_duration_fee(session_id)
    
    def show_navigation(self, carpark: Carpark) -> Dict:
        user_location = self.gps_interface.get_location()
        return self.navigation_control.generate_directions(user_location, carpark)
