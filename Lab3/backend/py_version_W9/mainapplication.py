from typing import Dict
from boundaryClass import AuthenticationInterface, UserInterface
from controlClass import AuthenticationControl, ParkingLocationControl, ParkingTimerControl
from systemobjects import ParkingFee
from persistent_data import CarparkDatabase

class ParkingAppBackend:
    def __init__(self):
        self.db = CarparkDatabase.get_instance()
        self.auth_interface = AuthenticationInterface()
        self.user_interface = UserInterface()
        self.auth_control = AuthenticationControl()
        self.location_control = ParkingLocationControl()
        self.timer_control = ParkingTimerControl()
    
    def register_user(self, name: str, email: str, password: str, vehicle_number: str) -> Dict:
        return self.auth_control.register_user(name, email, password, vehicle_number)
    
    def login(self, email: str, password: str) -> Dict:
        return self.auth_interface.login_screen(email, password)
    
    def discover_nearby_carparks(self, filters: Dict = None) -> Dict:
        user_location = self.user_interface.gps_interface.get_location()
        nearby_carparks = self.user_interface.discovery_control.fetch_nearby_carparks(user_location)
        
        if filters:
            nearby_carparks = self.user_interface.discovery_control.apply_filters(nearby_carparks, filters)
        
        map_data = self.user_interface.render_map(nearby_carparks)
        return map_data
    
    def start_parking_session(self, user_id: str, level: str, lot: str) -> Dict:
        result = self.location_control.save_car_location(user_id, level, lot)
        
        if result["success"]:
            # 启动计时器
            self.timer_control.activate_timer(result["session_id"])
        
        return result
    
    def end_parking_session(self, session_id: str) -> dict:
        session = self.db.get_parking_session(session_id)
        if not session:
            return {"success": False, "message": "Session not found"}
        
        session.end_parking_session()
        self.db.update_parking_session(session)
        
        # 计算费用
        carpark = self.db.get_carparks()[0] if self.db.get_carparks() else None
        hourly_rate = carpark.parking_rate[0] if carpark else 5.0
        
        fee_calculator = ParkingFee(session_id, hourly_rate)
        total_fee = fee_calculator.calculate_fee()
        receipt = fee_calculator.generate_receipt()
        
        return {
            "success": True,
            "session_id": session_id,
            "receipt": receipt,
            "total_fee": total_fee
        }
    
    def get_parking_status(self, session_id: str) -> Dict:
        return self.user_interface.display_timer(session_id)
    
    def get_navigation_to_carpark(self, carpark_name: str) -> Dict:
        db = CarparkDatabase.get_instance()
        carparks = db.search_carparks(carpark_name)
        
        if not carparks:
            return {"success": False, "message": "Carpark not found"}
        
        return self.user_interface.show_navigation(carparks[0])
