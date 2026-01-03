import requests
import time
import random
import threading

API_URL = "http://localhost:8001/api/logs"

NORMAL_PATHS = ["/home", "/about", "/contact", "/products", "/login", "/dashboard", "/api/data"]
ATTACK_PATHS = ["/wp-admin", "/.env", "/backup.sql", "/etc/passwd", "/shell.php"]
USER_AGENTS = [
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)",
    "Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X)",
    "Googlebot/2.1 (+http://www.google.com/bot.html)"
]

def generate_log(is_attack=False):
    if is_attack:
        log = {
            "source_ip": f"{random.randint(100,200)}.{random.randint(0,255)}.{random.randint(0,255)}.{random.randint(0,255)}",
            "method": "POST" if random.random() > 0.5 else "GET",
            "path": random.choice(ATTACK_PATHS),
            "status_code": random.choice([401, 403, 404, 500]),
            "bytes_sent": random.randint(50000, 1000000), # Large payload
            "user_agent": "sqlmap/1.4.7" if random.random() > 0.5 else "python-requests/2.25.1 scan"
        }
    else:
        log = {
            "source_ip": f"192.168.1.{random.randint(1, 255)}",
            "method": random.choice(["GET", "POST", "PUT"]),
            "path": random.choice(NORMAL_PATHS),
            "status_code": random.choice([200, 200, 200, 201, 301, 404]),
            "bytes_sent": random.randint(100, 5000),
            "user_agent": random.choice(USER_AGENTS)
        }
    return log

def run_traffic():
    print("Starting Traffic Generator...")
    print("Press Ctrl+C to stop.")
    
    try:
        while True:
            # 90% chance normal, 10% chance attack
            is_attack = random.random() > 0.90
            
            log_data = generate_log(is_attack)
            try:
                requests.post(API_URL, json=log_data)
                type_str = "ATTACK" if is_attack else "Normal"
                print(f"[{type_str}] {log_data['method']} {log_data['path']}")
            except Exception as e:
                print(f"Connection Error: {e}")
            
            # bursty traffic
            time.sleep(random.uniform(0.1, 1.0))
            
    except KeyboardInterrupt:
        print("\nStopping...")

if __name__ == "__main__":
    run_traffic()
