from typing import Dict
from flask import Flask, request, jsonify
import requests
from flask_cors import CORS
from boundaryClass import AuthenticationInterface, UserInterface
from controlClass import AuthenticationControl, ParkingLocationControl, ParkingTimerControl, CarparkDataControl
from systemobjects import ParkingFee, ParkingSession
from persistent_data import CarparkDatabase
from datetime import datetime

class ParkingAppBackend:
    def __init__(self):
        self.db = CarparkDatabase.get_instance()
        self.auth_interface = AuthenticationInterface()
        self.user_interface = UserInterface()
        self.auth_control = AuthenticationControl()
        # self.location_control = ParkingLocationControl()
        self.timer_control = ParkingTimerControl()
        self.data_control = CarparkDataControl()
    
    def register_user(self, name: str, email: str, password: str, vehicle_number: str) -> Dict:
        return self.auth_control.register_user(name, email, password, vehicle_number)
    
    def login(self, email: str, password: str) -> Dict:
        return self.auth_interface.login_screen(email, password)
    
    # def discover_nearby_carparks(self, filters: Dict = None) -> Dict:
    #     user_location = self.user_interface.gps_interface.get_location()
    #     nearby_carparks = self.user_interface.discovery_control.fetch_nearby_carparks(user_location)
        
    #     if filters:
    #         nearby_carparks = self.user_interface.discovery_control.apply_filters(nearby_carparks, filters)
        
    #     map_data = self.user_interface.render_map(nearby_carparks)
    #     return map_data
    
    # def start_parking_session(self, user_id: str, carpark_id: str, level: str, lot: str) -> Dict:
    #     """Starts a parking session."""
    #     session = self.timer_control.start_parking(user_id, carpark_id, level, lot)
    #     self.db.add_parking_session(session)
    #     if session:
    #         return {"success": True, "session_id": session.session_id}
    #     else:
    #         return {"success": False, "message": "Failed to start session"}
    
    # def get_parking_status(self, session_id: str) -> Dict:
    #     """Gets the current status and fee for a session."""
    #     return self.timer_control.update_duration_fee(session_id)
    
    # ##now much simpler, cuz handled in controlClass alr
    # def end_parking_session(self, session_id: str) -> Dict:
    #     """Ends a parking session and returns the final details."""
    #     return self.timer_control.stop_parking(session_id)
    
    def submit_rate_feedback(self, carpark_id: str, rate: float) -> Dict:
        """Submits user feedback for a carpark's hourly rate."""
        success = self.db.update_carpark_rate(carpark_id, rate)
        return {"success": success}

app = Flask(__name__)
CORS(app, supports_credentials=True, resources= {r"/api/*":{"origins": "http://localhost:3000"}})
backend = ParkingAppBackend()
backend.data_control.start_auto_refresh(interval=60)
# Sample users (for testing)

@app.route('/api/createacc', methods=['POST', 'OPTIONS'])
def createacc():
    if request.method == 'OPTIONS':
        response = app.make_default_options_response()
        return response
    data = request.get_json()
    existing_user = backend.db.get_user(data['email'])
    if existing_user:
        return jsonify({"error": "Email already registered"}), 400
    result = backend.register_user(
        name=data['name'],
        email=data['email'],
        password=data['password'],
        vehicle_number=data['vehicleNumber']
    )

    return jsonify(result)

@app.route('/api/auth/login', methods=['POST'])
def login():
        data = request.get_json()
        email = data.get("email")
        password = data.get("password")

        db = CarparkDatabase.get_instance()
        user = db.get_user(email)
       

    # Look for the user in sample users
        # user = next((u for u in SAMPLE_USERS if u["email"] == email and u["password"] == password), None)

        if user and getattr(user, "hashed_password", None) == user._hash_password(password):
            return jsonify({
                "access_granted": True,
                "user_id": user.user_id,
                "name": user.name
            })
        else:
            return jsonify({
                "access_granted": False,
                "message": "Invalid email or password"
        })

@app.route('/api/carparks', methods =['GET'])
def get_carparks():
    try:
        backend.data_control.refresh_availability()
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
        print("Fetching carparks at: ", datetime.now().strftime("%Y-%m-%d %H:%M:%S"))
        return jsonify(result),200

    except Exception as e:
        return jsonify({"error": str(e)}), 500

# @app.route('/api/discover', methods=['GET'])
# def discover():
#     filters = {
#         "min_available_lots": float(requests.args.get('min_available_lots', 0)),
#         "max_hourly_rate": float(requests.args.get('max_hourly_rate', 999))
#     }
#     result = backend.discover_nearby_carparks(filters)
#     return jsonify(result)

# @app.route('/api/start', methods=['POST'])
# def start_parking():
#     data = request.get_json()
#     user_id = data.get("user_id")
#     session_id = data.get("session_id")
#     parking_rate = ParkingFee()
#     try:
#         # 1️⃣ Check if user has active session
#         active = backend.db.get_active_session(user_id)
#         if active:
#             return jsonify({
#                 "has_active": True,
#                 "message": "You already have an active parking session."
#             }), 200
        

#         result = backend.start_parking_session(
#         user_id=data['user_id'],
#         level=data['level'],
#         lot=data['lot'],
#         carpark_id=data['carpark_id'], # MODIFIED: Added carpark_id
#         )
#         return jsonify(result)

#     except Exception as e:
#         return jsonify({"error": str(e)}), 500

@app.route("/api/calculate_fee", methods=["POST", "OPTIONS"])
def calculate_fee_route():
    if request.method == 'OPTIONS':
        # preflight request — return 200/204 with headers (after_request adds headers)
        return ('', 204)
    try:
        data = request.get_json()
        carpark_id = data.get("carpark_id")
        start_time_str = data.get("start_time")
        weekday = data.get("weekday")
        print("Incoming data:", data)

        try:
            start_time = datetime.fromisoformat(start_time_str.replace("Z", "+00:00")).replace(tzinfo=None)
        except Exception as e:
            print("❌ Datetime parse error:", e)
            return jsonify({"success": False, "error": f"Invalid datetime: {str(e)}"}), 400

        print("✅ Parsed datetime:", start_time)
    # try:
    #     start_time = datetime.fromisoformat(start_time_str.replace("Z", "+00:00"))


        session = ParkingSession(carpark_id, start_time, weekday)
        fee = session.get_parking_fee()  # pass weekday if needed in your logic
        return jsonify({"success": True, "fee": fee})
    
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 400

    


# @app.route('/status/<session_id>', methods=['GET'])
# def parking_status(session_id):
#     result = backend.get_parking_status(session_id)
#     return jsonify(result)

# @app.route('/end/<session_id>', methods=['POST'])
# def end_parking(session_id):
#     result = backend.end_parking_session(session_id)
#     return jsonify(result)

# @app.route('/navigate', methods=['GET'])
# def navigate():
#     carpark_name = request.args.get('carpark_name')
#     result = backend.get_navigation_to_carpark(carpark_name)
#     return jsonify(result)

## updated user feedback
@app.route('/api/feedback/rate', methods=['POST'])
def rate_feedback():
    """Endpoint for users to submit an hourly rate for a carpark."""
    data = request.get_json()
    carpark_id = data.get('carpark_id')
    rate = data.get('rate')
    
    if not carpark_id or rate is None:
        return jsonify({"success": False, "message": "Missing carpark_id or rate"}), 400
    
    try:
        # Ensure rate is a float
        rate_float = float(rate)
    except ValueError:
        return jsonify({"success": False, "message": "Invalid rate format, must be a number."}), 400
    
    if rate_float < 0:
        return jsonify({"success": False, "message": "Rate cannot be negative."}), 400

    result = backend.submit_rate_feedback(carpark_id, rate_float)
    return jsonify(result)

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)