from datetime import datetime, time
from typing import List, Dict, Optional
from enum import Enum
import hashlib
import uuid
import math

class User:
    def __init__(self, name: str, email: str, password: str, vehicle_number: str):
        self.user_id = str(uuid.uuid4())
        self.name = name
        self.email = email
        self.hashed_password = self._hash_password(password)
        self.vehicle_number = vehicle_number
    
    def _hash_password(self, password: str) -> str:
        return hashlib.sha256(password.encode()).hexdigest()
    
    def verify_password(self, password: str) -> bool:
        return self.hashed_password == self._hash_password(password)

class ParkingLot:
    def __init__(self, lot_id: int):
        self.lot_id = lot_id
        self.availability = True
        self.last_updated = datetime.now()
    
    def get_availability(self) -> bool:
        return self.availability
    
    def update_availability(self, available: bool) -> None:
        self.availability = available
        self.last_updated = datetime.now()

class Carpark:
    def __init__(self, carpark_id: str, name: str, location: str, total_lots: int, 
                 parking_rate: List[float], operating_hours: str, 
                 free_parking: str, user_defined_rate: Optional[float] = None):
        self.carpark_id = carpark_id
        self.location = location
        self.total_lots = total_lots
        self.lots_available = total_lots
        self.parking_rate = parking_rate # Kept for compatibility, but logic overridden
        self.operating_hours = operating_hours
        self.last_updated = datetime.now()
        self.free_parking = free_parking
        self.user_defined_rate = user_defined_rate
    
    def get_available_lots(self) -> int:
        # 模拟可用车位数
        return self.lots_available
    
    def update_available_lots(self, count: int) -> None:
        self.lots_available = count
        self.last_updated = datetime.now()

class ParkingStatus(Enum):
    ACTIVE = "active"
    COMPLETED = "completed"

class ParkingSession:
    def __init__(self, carpark_id: str, start_time, weekday):
        self.session_id = str(uuid.uuid4())
        self.carpark_id = carpark_id
        self.start_time = start_time
        self.weekday = weekday;
        self.end_time: Optional[datetime] = None
        # self.status = ParkingStatus.ACTIVE
        self.parking_fee = ParkingFee(self)
    
    def calculate_parking_duration(self) -> int:
        end_time = self.end_time or datetime.now()
        duration = end_time - self.start_time
        return int(duration.total_seconds()//60) 
    
    def get_parking_fee(self):
        return self.parking_fee.calculate_fee()
    
    # def end_parking_session(self) -> bool:
    #     self.end_time = datetime.now()
    #     self.status = ParkingStatus.COMPLETED
    #     return True

class ParkingFee:
    def __init__(self, session):
        self.session = session
        self.total_fee = 0.0
    
    def calculate_fee(self) -> float:
        from persistent_data import CarparkDatabase
        session = self.session
        if not session:
            return 0.0
        
        db = CarparkDatabase.get_instance()
        carpark = db.get_carpark_by_id(session.carpark_id) if session.carpark_id else None
        if not carpark:
            # Fallback or error
            return 0.0 
        
        duration_minutes = session.calculate_parking_duration()
        if duration_minutes <= 0:
            return 0.0

        # 1. Check for user-defined rate override
        if carpark.user_defined_rate is not None:
            # Calculate based on hourly rate, rounding up to the next hour
            hours = math.ceil(duration_minutes / 60.0)
            self.total_fee = carpark.user_defined_rate * hours
            return self.total_fee

        # 2. Standard parking logic
        start_time = session.start_time
        weekday = start_time.weekday() # Monday is 0, Sunday is 6
        current_time = start_time.time()

        # Check for Sunday (weekday == 6)
        if weekday == 6:
            # Check for free parking
            if carpark.free_parking.upper() != "NO":
                self.total_fee = 0.0
                return self.total_fee
            else:
                # Flat rate for Sunday
                self.total_fee = 1.50
                return self.total_fee
        
        # Check for Saturday (weekday == 5)
        if weekday == 5:
            # Flat rate for Saturday (based on "on Sundays" logic)
            self.total_fee = 1.50
            return self.total_fee

        # Check for Weekday (Mon-Fri, weekday < 5)
        peak_start = time(7, 0, 0)
        peak_end = time(17, 0, 0)

        if peak_start <= current_time < peak_end:
            # Weekday Peak: $0.60 per 30 minutes
            # Use ceil to round up to the next 30-min block
            num_30_min_blocks = math.ceil(duration_minutes / 30.0)
            self.total_fee = num_30_min_blocks * 0.60
            return self.total_fee
        else:
            # Weekday Evening/Early Morning: Flat rate
            self.total_fee = 1.50
            return self.total_fee
    
    # def generate_receipt(self) -> Dict:
    #     from persistent_data import CarparkDatabase
    #     session = CarparkDatabase.get_instance().get_parking_session(self.session_id)
    #     if not session:
    #         return {}
            
    #     return {
    #         "session_id": self.session_id,
    #         "start_time": session.start_time,
    #         "end_time": session.end_time,
    #         "duration_minutes": session.calculate_parking_duration(),
    #         "total_fee": self.total_fee,
    #         "carpark_id": session.carpark_id
    #     }
