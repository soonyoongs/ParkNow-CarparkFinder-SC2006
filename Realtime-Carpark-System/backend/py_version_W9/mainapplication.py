# -*- coding: utf-8 -*-
from typing import Dict
from flask import Flask, request, jsonify
import requests
from flask_cors import CORS
from boundaryClass import AuthenticationInterface, UserInterface
from controlClass import AuthenticationControl, ParkingTimerControl, CarparkDataControl
from systemobjects import ParkingSession
from persistent_data import CarparkDatabase
from datetime import datetime

class ParkingAppBackend:
    def __init__(self):
        self.db = CarparkDatabase.get_instance()
        self.auth_interface = AuthenticationInterface()
        self.user_interface = UserInterface()
        self.auth_control = AuthenticationControl()
        self.timer_control = ParkingTimerControl()
        self.data_control = CarparkDataControl()
    
    def register_user(self, name: str, email: str, password: str, vehicle_number: str) -> Dict:
        return self.auth_control.register_user(name, email, password, vehicle_number)
    
    def login(self, email: str, password: str) -> Dict:
        return self.auth_interface.login_screen(email, password)
    
    def get_parking_status(self, session_id: str) -> Dict:
        """Gets the current status and fee for a session."""
        return self.timer_control.update_duration_fee(session_id)
    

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
            print("Datetime parse error:", e)
            return jsonify({"success": False, "error": f"Invalid datetime: {str(e)}"}), 400

        print("Parsed datetime:", start_time)


        session = ParkingSession(carpark_id, start_time, weekday)
        fee = session.get_parking_fee()  # pass weekday if needed in your logic
        print("Fee:", fee)
        return jsonify({"success": True, "fee": fee})
    
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 400

    

# ## updated user feedback - to be further developed in the future
# @app.route('/api/feedback/rate', methods=['POST'])
# def rate_feedback():
#     """Endpoint for users to submit an hourly rate for a carpark."""
#     data = request.get_json()
#     carpark_id = data.get('carpark_id')
#     rate = data.get('rate')
    
#     if not carpark_id or rate is None:
#         return jsonify({"success": False, "message": "Missing carpark_id or rate"}), 400
    
#     try:
#         # Ensure rate is a float
#         rate_float = float(rate)
#     except ValueError:
#         return jsonify({"success": False, "message": "Invalid rate format, must be a number."}), 400
    
#     if rate_float < 0:
#         return jsonify({"success": False, "message": "Rate cannot be negative."}), 400

#     result = backend.submit_rate_feedback(carpark_id, rate_float)
#     return jsonify(result)

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)