#!/usr/bin/env python
"""
Simple token test script
Run: python test_token.py
"""

import requests
import json

def test_token():
    """Simple token test"""
    
    print("Testing Authentication...")
    print("-" * 40)
    
    # Login
    login_url = "http://localhost:8000/api/v1/auth/login"
    login_data = {
        "username": "admin@example.com",
        "password": "admin123"
    }
    
    print("1. Logging in...")
    response = requests.post(login_url, data=login_data)
    
    if response.status_code != 200:
        print(f"❌ Login failed: {response.status_code}")
        print(f"Response: {response.text}")
        return
    
    token_data = response.json()
    token = token_data.get("access_token")
    
    if not token:
        print("❌ No token received")
        return
    
    print(f"✅ Token received: {token[:50]}...")
    
    # Test protected endpoint
    print("\n2. Testing protected endpoint...")
    headers = {"Authorization": f"Bearer {token}"}
    user_url = "http://localhost:8000/api/v1/users/me"
    
    user_response = requests.get(user_url, headers=headers)
    
    if user_response.status_code == 200:
        user_data = user_response.json()
        print(f"✅ User data retrieved: {user_data.get('email')}")
        print(f"   Name: {user_data.get('full_name')}")
        print(f"   ID: {user_data.get('id')}")
    else:
        print(f"❌ Failed: {user_response.status_code}")
        print(f"Response: {user_response.text}")
    
    print("\n" + "-" * 40)
    print("Test complete!")

if __name__ == "__main__":
    test_token()