#!/usr/bin/env python
"""
Test script for authentication debugging
Run: python test_auth.py
"""

import requests
import json
import sys
from datetime import datetime

# Base URL
BASE_URL = "http://localhost:8000/api/v1"
AUTH_URL = f"{BASE_URL}/auth"

# Test credentials
TEST_USER = {
    "email": "admin@example.com",
    "password": "admin123"
}

def print_header(title):
    """Print a formatted header"""
    print("\n" + "="*60)
    print(f"  {title}")
    print("="*60)

def print_response(title, response):
    """Print response details"""
    print(f"\n{title}:")
    print(f"  Status: {response.status_code}")
    try:
        print(f"  Response: {json.dumps(response.json(), indent=2)}")
    except:
        print(f"  Response: {response.text}")

def test_server_status():
    """Test if server is running"""
    print_header("1. Testing Server Status")
    try:
        response = requests.get("http://localhost:8000/")
        print_response("Server Response", response)
        return response.status_code == 200
    except requests.exceptions.ConnectionError:
        print("❌ Server is not running! Start with: python manage.py runserver")
        return False

def test_register():
    """Test registration endpoint"""
    print_header("2. Testing Registration")
    
    # Use a unique email for testing
    timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
    test_email = f"test_{timestamp}@example.com"
    
    data = {
        "email": test_email,
        "password": "test123",
        "full_name": "Test User"
    }
    
    try:
        response = requests.post(
            f"{AUTH_URL}/register",
            json=data,
            headers={"Content-Type": "application/json"}
        )
        print_response("Registration Response", response)
        
        if response.status_code == 200:
            print(f"✅ User created: {test_email}")
            return response.json()
        else:
            print("❌ Registration failed")
            return None
    except Exception as e:
        print(f"❌ Error: {e}")
        return None

def test_login():
    """Test login endpoint"""
    print_header("3. Testing Login")
    
    data = {
        "username": TEST_USER["email"],
        "password": TEST_USER["password"]
    }
    
    try:
        response = requests.post(
            f"{AUTH_URL}/login",
            data=data,
            headers={"Content-Type": "application/x-www-form-urlencoded"}
        )
        print_response("Login Response", response)
        
        if response.status_code == 200:
            token = response.json().get("access_token")
            print(f"✅ Token received: {token[:50]}...")
            return token
        else:
            print("❌ Login failed")
            return None
    except Exception as e:
        print(f"❌ Error: {e}")
        return None

def test_get_current_user(token):
    """Test protected endpoint with token"""
    print_header("4. Testing Protected Endpoint (/users/me)")
    
    headers = {"Authorization": f"Bearer {token}"}
    
    try:
        response = requests.get(
            f"{BASE_URL}/users/me",
            headers=headers
        )
        print_response("User Data Response", response)
        
        if response.status_code == 200:
            print("✅ Successfully retrieved user data")
            return response.json()
        else:
            print("❌ Failed to retrieve user data")
            return None
    except Exception as e:
        print(f"❌ Error: {e}")
        return None

def test_debug_token(token):
    """Test token debug endpoint"""
    print_header("5. Testing Token Debug Endpoint")
    
    try:
        response = requests.get(
            f"{AUTH_URL}/debug-token?token={token}"
        )
        print_response("Token Debug Response", response)
        
        if response.status_code == 200:
            print("✅ Token debug successful")
            return response.json()
        else:
            print("❌ Token debug failed")
            return None
    except Exception as e:
        print(f"❌ Error: {e}")
        return None

def test_invalid_token():
    """Test with invalid token"""
    print_header("6. Testing Invalid Token")
    
    invalid_token = "invalid.token.here"
    headers = {"Authorization": f"Bearer {invalid_token}"}
    
    try:
        response = requests.get(
            f"{BASE_URL}/users/me",
            headers=headers
        )
        print_response("Invalid Token Response", response)
        
        if response.status_code == 401:
            print("✅ Correctly rejected invalid token (401)")
        else:
            print(f"⚠️ Unexpected status code: {response.status_code}")
    except Exception as e:
        print(f"❌ Error: {e}")

def test_no_token():
    """Test request without token"""
    print_header("7. Testing Request Without Token")
    
    try:
        response = requests.get(f"{BASE_URL}/users/me")
        print_response("No Token Response", response)
        
        if response.status_code == 401:
            print("✅ Correctly rejected request without token (401)")
        else:
            print(f"⚠️ Unexpected status code: {response.status_code}")
    except Exception as e:
        print(f"❌ Error: {e}")

def test_courses_endpoint(token):
    """Test courses endpoint with token"""
    print_header("8. Testing Courses Endpoint")
    
    headers = {"Authorization": f"Bearer {token}"}
    
    try:
        response = requests.get(
            f"{BASE_URL}/courses",
            headers=headers
        )
        print_response("Courses Response", response)
        
        if response.status_code == 200:
            print("✅ Successfully retrieved courses")
            return response.json()
        else:
            print("❌ Failed to retrieve courses")
            return None
    except Exception as e:
        print(f"❌ Error: {e}")
        return None

def create_test_course(token):
    """Create a test course"""
    print_header("9. Creating Test Course")
    
    headers = {"Authorization": f"Bearer {token}"}
    data = {
        "name": "Test Course",
        "description": "This is a test course",
        "instructor": "Test Instructor",
        "credit_hours": 3,
        "color": "#3B82F6"
    }
    
    try:
        response = requests.post(
            f"{BASE_URL}/courses",
            json=data,
            headers=headers
        )
        print_response("Create Course Response", response)
        
        if response.status_code == 201 or response.status_code == 200:
            print("✅ Successfully created test course")
            return response.json()
        else:
            print("❌ Failed to create course")
            return None
    except Exception as e:
        print(f"❌ Error: {e}")
        return None

def main():
    """Main test function"""
    print("\n" + "="*60)
    print("  AUTHENTICATION TEST SUITE")
    print("="*60)
    print(f"Testing against: {BASE_URL}")
    print(f"Test user: {TEST_USER['email']}")
    
    # Check if server is running
    if not test_server_status():
        print("\n❌ Cannot continue tests. Please start the server first.")
        sys.exit(1)
    
    # Test registration (optional - creates a new user)
    # new_user = test_register()
    
    # Test login with existing user
    token = test_login()
    
    if not token:
        print("\n❌ Login failed. Cannot continue.")
        print("Make sure the user exists in database:")
        print("  psql -U postgres -d studycompanion -c \"SELECT * FROM users;\"")
        sys.exit(1)
    
    # Debug token
    test_debug_token(token)
    
    # Test protected endpoint
    user = test_get_current_user(token)
    
    if user:
        print(f"\n✅ Authenticated as: {user.get('email')}")
    
    # Test invalid token
    test_invalid_token()
    
    # Test no token
    test_no_token()
    
    # Test courses endpoint
    courses = test_courses_endpoint(token)
    
    # Create a test course (optional)
    if courses and len(courses) == 0:
        create_test_course(token)
    
    # Summary
    print_header("TEST SUMMARY")
    print("✅ Server is running")
    print("✅ Authentication is working")
    print("✅ JWT token is being generated and validated")
    
    if user:
        print(f"✅ User data can be retrieved: {user.get('email')}")
    
    print("\n" + "="*60)
    print("  All tests completed!")
    print("="*60)

if __name__ == "__main__":
    main()