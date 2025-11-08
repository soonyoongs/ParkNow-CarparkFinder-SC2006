from datetime import datetime
from typing import Dict
from controlClass import  CarparkDiscoveryControl, ParkingTimerControl

class GPSInterface:
    def get_location(self) -> Dict:

        return {
            "latitude": 1.3521,
            "longitude": 103.8198,
            "accuracy": 10.0,
            "timestamp": datetime.now()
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
        self.timer_control = ParkingTimerControl()
    