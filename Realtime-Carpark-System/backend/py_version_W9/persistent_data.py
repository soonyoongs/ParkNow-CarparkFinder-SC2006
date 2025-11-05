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
        self.users = []
        sample_users = [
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
        for su in sample_users:
            try:
                # create a User object using the same constructor your app uses
                uobj = User(su["name"], su["email"], su["password"], su["vehicle_number"])
                uobj.user_id = su["user_id"]
                # add_user will convert the User object into the internal dict format
                self.add_user(uobj)
            except Exception:
               # fallback: if User constructor differs, append as dict to avoid missing sample data
                if not any(x["email"] == su["email"] for x in self.users):
                    self.users.append({
                        "user_id": su["user_id"],
                        "name": su["name"],
                        "email": su["email"],
                        "password": su["password"],
                        "vehicle_number": su["vehicle_number"]
                    })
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
            carpark_id="CP1",
            name="Central Parking",
            location="123 Main St",
            total_lots=50,
            parking_rate=[5.0],
            operating_hours="24/7",
            free_parking="NO",
            user_defined_rate=None
        )
        carpark2 = Carpark(
            carpark_id="CP2",
            name="City Square Mall",
            location="456 Market Ave",
            total_lots=120,
            parking_rate=[3.0],
            operating_hours="7am - 11pm",
            free_parking="SUN & PH FR 6PM-11PM", # This one will be free on Sundays
            user_defined_rate=None
        )
        carpark3 = Carpark(
            carpark_id="CP3",
            name="Suburban Lot",
            location="789 Oak Rd",
            total_lots=80,
            parking_rate=[2.5],
            operating_hours="24/7",
            free_parking="NO",
            user_defined_rate=None
        )
        
        self.carpark_list = [carpark1, carpark2, carpark3]
    
    def get_carparks(self) -> List[Carpark]:
        return self.carpark_list
    
    def add_user(self, user: User) -> bool:
        if user.email in [u["email"] for u in self.users]:
            return False
        
        self.users.append({
            "user_id": user.user_id,
            "name": user.name,
            "email": user.email,
            "password": user.hashed_password, # Store hashed password
            "vehicle_number": user.vehicle_number
        })
        return True
    
    def get_user(self, email: str) -> Optional[User]:
        user_data = next((u for u in self.users if u["email"] == email), None)
        if user_data:
             # Re-create User object (simplified for this example)
             # In a real app, you'd fetch the hashed pass
             user = User(user_data["name"], user_data["email"], "dummy_password", user_data["vehicle_number"])
             user.user_id = user_data["user_id"]
             user.hashed_password = user_data["password"]
             return user
        return None
    
    def add_parking_session(self, session: ParkingSession) -> bool:
        self.parking_sessions[session.session_id] = session
        return True
    
    def get_parking_session(self, session_id: str) -> Optional[ParkingSession]:
        return self.parking_sessions.get(session_id)
    
    def get_active_session(self, user_id):
        cursor = self.conn.cursor()
        cursor.execute("SELECT * FROM parking_sessions WHERE user_id = ? AND end_time IS NULL", (user_id,))
        return cursor.fetchone()

    def update_parking_session(self, session: ParkingSession) -> bool:
        if session.session_id in self.parking_sessions:
            self.parking_sessions[session.session_id] = session
            return True
        return False
    
    def get_carpark_by_id(self, carpark_id: str) -> Optional[Carpark]:
        """Finds a carpark by its ID."""
        return next((c for c in self.carpark_list if c.carpark_id == carpark_id), None)

    def update_carpark_rate(self, carpark_id: str, rate: float) -> bool:
        """Updates the user-defined rate for a carpark."""
        carpark = self.get_carpark_by_id(carpark_id)
        if carpark:
            carpark.user_defined_rate = rate
            return True
        return False

    def search_carparks(self, search_keyword: str) -> List[Carpark]:
        keyword = search_keyword.lower()
        return [carpark for carpark in self.carpark_list 
                if keyword in carpark.name.lower() or keyword in carpark.location.lower()]
    
    # def filter_carparks(self, filter_criteria: Dict) -> List[Carpark]:
    #     filtered = self.carpark_list
        
    #     # 按可用车位过滤
    #     if 'min_available_lots' in filter_criteria:
    #         filtered = [c for c in filtered if c.get_available_lots() >= filter_criteria['min_available_lots']]
        
    #     # 按价格过滤 --> type of carpark
    #     if 'max_hourly_rate' in filter_criteria:
    #         # This logic is now complex, as rates vary.
    #         # For simplicity, we'll filter by user_defined_rate if it exists, or a default.
    #         # This part may need more refinement based on desired filter behavior.
    #         max_rate = filter_criteria['max_hourly_rate']
    #         temp_filtered = []
    #         for c in filtered:
    #             if c.user_defined_rate is not None:
    #                 if c.user_defined_rate <= max_rate:
    #                     temp_filtered.append(c)
    #             else:
    #                 # Default heuristic: check against peak rate ($0.60/30min = $1.20/hr)
    #                 if 1.20 <= max_rate: # Assuming peak rate is the one to check
    #                     temp_filtered.append(c)
    #         filtered = temp_filtered
            
    #     # 按营业时间过滤
    #     if 'operating_hours' in filter_criteria:
    #         filtered = [c for c in filtered if c.operating_hours == filter_criteria['operating_hours']]
            
    #     return filtered
