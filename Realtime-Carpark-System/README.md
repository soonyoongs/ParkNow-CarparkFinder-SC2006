# 🚗 Real-Time Carpark Availability and Tracking System

A web-based application that displays **real-time carpark availability** in Singapore using an interactive **map interface**.  
Users can **filter carparks**, **view live lot data**, **navigate via Google Maps**, and **track their parking sessions**.  

---

## 🌟 Features

- 🗺️ **Interactive Map** — Displays carpark markers with live availability data.  
- 🚦 **Real-Time Updates** — Data auto-refreshes every minute via Data.gov.sg API.  
- 🧭 **Navigation Integration** — Redirects to Google Maps for step-by-step driving directions.  
- 🎯 **Advanced Filters** — Filter carparks by availability, type (HDB, mall, etc.), or distance.  
- ⏱️ **Parking Session Tracker** — Start/stop sessions and view estimated parking time and cost.  
- 🛡️ **Secure Backend** — Flask API with CORS, HTTPS, and hashed password support (for admin).  

---

## 🏗️ Tech Stack

| Layer | Technology |
|--------|-------------|
| **Frontend** | React.js, Tailwind CSS, Axios |
| **Backend** | Python Flask (RESTful API), Flask-CORS |
| **External APIs** | Data.gov.sg Carpark Availability API |


---

## ⚙️ Project Structure
<pre>  
real-time-carpark-system/ │
├── backend/
|   └── py_version_W9
│       └── mainapplication.py
│   └── requirements.txt
│
├── frontend/
│   └── docs/
|       └── index.html
|   ├── src/
│   ├── package.json
│   └── public/
│
└── README.md 
 </pre>


---

## 🧩 Prerequisites

Before starting, ensure you have:

- [Node.js](https://nodejs.org/en/) (v18 or above)
- [Python](https://www.python.org/downloads/) (v3.9 or above)
- [Git](https://git-scm.com/)
- API keys for:
  - **Google Maps API**
  - **Data.gov.sg Carpark Availability API** (public keyless endpoint)

---

## 🚀 Local Deployment

### 1️⃣ Clone the Repository
```bash
git clone https://github.com/<your-username>/Realtime-Carpark-System.git
cd Realtime-Carpark-System
```
### 2️⃣ Backend Setup
```bash
cd backend
python -m venv venv
source venv/bin/activate   # On Windows: venv\Scripts\activate
pip install -r requirements.txt
```
Create a .env file in /backend and include:
```env
FLASK_APP=app.py
FLASK_ENV=development
API_BASE_URL=https://api.data.gov.sg/v1/transport/carpark-availability
GOOGLE_MAPS_API_KEY=your_google_maps_api_key
```
Run the backend:
```bash
flask run
```
The Flask server should start at http://localhost:5000

---

### 3️⃣ Frontend Setup (React)
```bash
cd ../frontend
npm install
```

Create a .env file in /frontend and include:
```env
REACT_APP_BACKEND_URL=http://localhost:5000
REACT_APP_GOOGLE_MAPS_API_KEY=your_google_maps_api_key
```

Start the frontend at /src:
```bash
npm start
```

The React app should start at http://localhost:3000

---

### 🔑 API Endpoints (Backend Overview)
| Endpoint | Method | Description|
|--------|-------------| --------|
| `/api/createacc` | POST, OPTIONS | Create account |
| `/api/auth/login`| POST | Login |
| `/api/carparks` | GET | Retrieve all carpark availability data |
| `/api/calculate_fee` | POST, OPTIONS | Calculate estimated parking fee |

---

This project is developed for educational purposes!

---

### 👨‍💻 Author
SC2006 SCS7 Group E 
| Name | Username |
|--------|-------------|
| Woo Jia Ern | soonyoongs |
| Ye Qianshu| qianshu01 |
| Vaishnav Yesha Jitesh | yesha41 |
| Zhang Junzhe | zhangjz123456 |
