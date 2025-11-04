from mainapplication import ParkingAppBackend
# 初始化应用
app = ParkingAppBackend()

# 用户注册
registration_result = app.register_user(
    name="John Doe",
    email="john@example.com",
    password="password123",
    vehicle_number="ABC123"
)
print("Registration:", registration_result)

# 用户登录
login_result = app.login("john@example.com", "password123")
print("Login:", login_result)

# 发现附近停车场
nearby_carparks = app.discover_nearby_carparks({
    "min_available_lots": 1,
    "max_hourly_rate": 6.0
})
print("Nearby carparks:", nearby_carparks)

# 开始停车会话
if login_result["access_granted"]:
    parking_start = app.start_parking_session(
        user_id=login_result["user_id"],
        level="B2",
        lot="A15"
    )
    print("Parking started:", parking_start)
    
    # 获取停车状态
    status = app.get_parking_status(parking_start["session_id"])
    print("Parking status:", status)
    
    # 结束停车会话
    parking_end = app.end_parking_session(parking_start["session_id"])
    print("Parking ended:", parking_end)