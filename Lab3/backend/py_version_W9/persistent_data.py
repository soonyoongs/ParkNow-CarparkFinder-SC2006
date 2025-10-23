import json
import threading
from datetime import datetime
from typing import List, Dict, Optional
from systemobjects import Carpark, User, ParkingSession
class CarparkDatabase:
    _instance = None
    _lock = threading.Lock()
    
    def __init__(self):
        self.carpark_list: List[Carpark] = []
        #Sample Users: list of dicts
        self.users = [
            {
                "user_id": "1",
                "name": "John Doe",
                "email": "john@example.com",
                "password": "password123",
                "vehicle_number": "ABC123"
            },
            {
                "user_id": "2",
                "name": "Jane Smith",
                "email": "jane@example.com",
                "password": "mypassword",
                "vehicle_number": "XYZ789"
            }
        ]
        self.parking_sessions: Dict[str, ParkingSession] = {}
        self.last_updated = datetime.now()
        
        # 初始化示例数据
        self._initialize_sample_data()
    
    @classmethod
    def get_instance(cls):
        if cls._instance is None:
            with cls._lock:
                if cls._instance is None:
                    cls._instance = cls()
        return cls._instance
    
    def _initialize_sample_data(self):
        # 创建示例停车场
        carpark1 = Carpark(
            name="Central Parking",
            location="123 Main St",
            total_lots=50,
            parking_rate=[5.0, 4.0, 3.0],  # 不同时段的费率
            operating_hours="24/7"
        )
        
        carpark2 = Carpark(
            name="Mall Parking",
            location="456 Oak Ave",
            total_lots=100,
            parking_rate=[6.0, 5.0, 4.0],
            operating_hours="6:00-22:00"
        )
        
        self.carpark_list = [carpark1, carpark2]
    
    def get_carparks(self) -> List[Carpark]:
        return self.carpark_list
    
    def add_user(self, user: User) -> bool:
        if user.email in self.users:
            return False
        self.users[user.email] = user
        return True
    
    def get_user(self, email: str) -> Optional[User]:
        # return self.users.get(email)
        return next((u for u in self.users if u["email"] == email), None)
    
    def add_parking_session(self, session: ParkingSession) -> bool:
        self.parking_sessions[session.session_id] = session
        return True
    
    def get_parking_session(self, session_id: str) -> Optional[ParkingSession]:
        return self.parking_sessions.get(session_id)
    
    def update_parking_session(self, session: ParkingSession) -> bool:
        if session.session_id in self.parking_sessions:
            self.parking_sessions[session.session_id] = session
            return True
        return False
    
    def search_carparks(self, search_keyword: str) -> List[Carpark]:
        keyword = search_keyword.lower()
        return [carpark for carpark in self.carpark_list 
                if keyword in carpark.name.lower() or keyword in carpark.location.lower()]
    
    def filter_carparks(self, filter_criteria: Dict) -> List[Carpark]:
        filtered = self.carpark_list
        
        # 按可用车位过滤
        if 'min_available_lots' in filter_criteria:
            filtered = [c for c in filtered if c.get_available_lots() >= filter_criteria['min_available_lots']]
        
        # 按价格过滤
        if 'max_hourly_rate' in filter_criteria:
            filtered = [c for c in filtered if min(c.parking_rate) <= filter_criteria['max_hourly_rate']]
        
        return filtered
