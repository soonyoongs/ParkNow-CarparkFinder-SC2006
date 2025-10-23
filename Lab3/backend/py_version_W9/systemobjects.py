from datetime import datetime, timedelta
from typing import List, Dict, Optional
from enum import Enum
import hashlib
import uuid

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
    def __init__(self, name: str, location: str, total_lots: int, 
                 parking_rate: List[float], operating_hours: str):
        self.name = name
        self.location = location
        self.total_lots = total_lots
        self.available_lots = total_lots
        self.parking_rate = parking_rate
        self.operating_hours = operating_hours
        self.parking_lots = [ParkingLot(i) for i in range(total_lots)]
        self.last_updated = datetime.now()
    
    def get_available_lots(self) -> int:
        available = sum(1 for lot in self.parking_lots if lot.get_availability())
        self.available_lots = available
        return available
    
    def get_location(self) -> str:
        return self.location
    
    def update_lot_availability(self, lot_id: int, available: bool) -> bool:
        if 0 <= lot_id < len(self.parking_lots):
            self.parking_lots[lot_id].update_availability(available)
            self.get_available_lots()  # 更新可用车位计数
            self.last_updated = datetime.now()
            return True
        return False

class ParkingSession:
    def __init__(self, level_number: str, lot_number: str):
        self.session_id = str(uuid.uuid4())
        self.start_time = datetime.now()
        self.end_time = None
        self.level_number = level_number
        self.lot_number = lot_number
    
    def calculate_parking_duration(self) -> int:
        end_time = self.end_time or datetime.now()
        duration = end_time - self.start_time
        return int(duration.total_seconds() // 60)  # 返回分钟数
    
    def end_parking_session(self) -> bool:
        self.end_time = datetime.now()
        return True

class ParkingFee:
    def __init__(self, session_id: str, hourly_rate: float):
        self.session_id = session_id
        self.hourly_rate = hourly_rate
        self.total_fee = 0.0
    
    def calculate_fee(self) -> float:
        # 获取会话信息
        from persistent_data import CarparkDatabase
        session = CarparkDatabase.get_instance().get_parking_session(self.session_id)
        if not session:
            return 0.0
        
        duration_minutes = session.calculate_parking_duration()
        hours = duration_minutes / 60.0
        
        # 计算费用（不足1小时按1小时计算）
        self.total_fee = self.hourly_rate * (hours if hours.is_integer() else int(hours) + 1)
        return self.total_fee
    
    def generate_receipt(self) -> Dict:
        from persistent_data import CarparkDatabase
        session = CarparkDatabase.get_instance().get_parking_session(self.session_id)
        return {
            "session_id": self.session_id,
            "start_time": session.start_time,
            "end_time": session.end_time,
            "duration_minutes": session.calculate_parking_duration(),
            "total_fee": self.total_fee,
            "hourly_rate": self.hourly_rate
        }
