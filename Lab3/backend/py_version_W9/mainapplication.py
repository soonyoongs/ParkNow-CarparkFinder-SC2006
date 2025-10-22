from typing import Dict
from flask import Flask, request, jsonify
import requests
from flask_cors import CORS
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

app = Flask(__name__)
CORS(app, supports_credentials=True, resources= {r"/api/*":{"origins": "http://localhost:3000"}})
backend = ParkingAppBackend()

# to be further developed
# @app.route('/register', methods=['POST'])
# def register():
#     data = request.get_json()
#     result = backend.register_user(
#         name=data['name'],
#         email=data['email'],
#         password=data['password'],
#         vehicle_number=data['vehicle_number']
#     )
#     return jsonify(result)

# Sample users (for testing)
SAMPLE_USERS = [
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
@app.route('/api/auth/login', methods=['POST'])
def login():
        data = request.get_json()
        email = data.get("email")
        password = data.get("password")

        db = CarparkDatabase.get_instance()
        user = db.get_user(email)

    # Look for the user in sample users
        # user = next((u for u in SAMPLE_USERS if u["email"] == email and u["password"] == password), None)

        if user:
            return jsonify({
                "access_granted": True,
                "user_id": user["user_id"],
                "name": user["name"]
            })
        else:
            return jsonify({
                "access_granted": False,
                "message": "Invalid email or password"
        })

@app.route('/api/carparks', methods =['GET'])
def get_carparks():
    try:
        # Carpark info
        info_url = "https://data.gov.sg/api/action/datastore_search?resource_id=d_23f946fa557947f93a8043bbef41dd09&limit=500"
        info_resp = requests.get(info_url)
        info_data = info_resp.json()

        # Carpark availability
        avail_url = "https://api.data.gov.sg/v1/transport/carpark-availability"
        avail_resp = requests.get(avail_url)
        avail_data = avail_resp.json()

        # Merge both datasets into a single object
        result = {
            "info": info_data.get("result", {}).get("records", []),
            "availability": avail_data.get("items", [])[0].get("carpark_data", [])
        }

        return jsonify(result)

    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/discover', methods=['GET'])
def discover():
    filters = {
        "min_available_lots": float(requests.args.get('min_available_lots', 0)),
        "max_hourly_rate": float(requests.args.get('max_hourly_rate', 999))
    }
    result = backend.discover_nearby_carparks(filters)
    return jsonify(result)

@app.route('/api/start', methods=['POST'])
def start_parking():
    data = request.get_json()
    result = backend.start_parking_session(
        user_id=data['user_id'],
        level=data['level'],
        lot=data['lot']
    )
    return jsonify(result)

@app.route('/status/<session_id>', methods=['GET'])
def parking_status(session_id):
    result = backend.get_parking_status(session_id)
    return jsonify(result)

@app.route('/end/<session_id>', methods=['POST'])
def end_parking(session_id):
    result = backend.end_parking_session(session_id)
    return jsonify(result)

@app.route('/navigate', methods=['GET'])
def navigate():
    carpark_name = request.args.get('carpark_name')
    result = backend.get_navigation_to_carpark(carpark_name)
    return jsonify(result)

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)