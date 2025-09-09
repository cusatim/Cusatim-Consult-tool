#!/usr/bin/env python3

import requests
import json
import time
import random
import string
from typing import Dict, Any, Tuple, Optional

class AuthSystemValidator:
    def __init__(self, base_url: str = "http://localhost:3002"):
        self.base_url = base_url
        self.session = requests.Session()
        self.test_user_email = f"test.user.{random.randint(1000, 9999)}@example.com"
        self.test_user_password = "TestPassword123!"
        self.test_user_name = "Test User"
        
    def generate_unique_user(self) -> Tuple[str, str, str]:
        """Generate unique user credentials for testing"""
        unique_id = ''.join(random.choices(string.ascii_lowercase + string.digits, k=8))
        email = f"testuser.{unique_id}@example.com"
        password = "TestPassword123!"
        name = f"Test User {unique_id}"
        return email, password, name
        
    def print_status(self, test_name: str, status: str, details: str = ""):
        """Print test status with formatting"""
        status_emoji = "✅" if status == "PASS" else "❌" if status == "FAIL" else "⚠️"
        print(f"{status_emoji} {test_name}: {status}")
        if details:
            print(f"   → {details}")

    def test_api_health(self) -> bool:
        """Test NextAuth API endpoint health"""
        print("\n🔍 TESTING API ENDPOINT HEALTH")
        
        try:
            # Test session endpoint
            response = self.session.get(f"{self.base_url}/api/auth/session")
            if response.status_code == 200:
                self.print_status("Session endpoint health", "PASS", f"Status: {response.status_code}")
            else:
                self.print_status("Session endpoint health", "FAIL", f"Expected 200, got {response.status_code}")
                return False
                
            # Test signin endpoint
            response = self.session.get(f"{self.base_url}/api/auth/signin")
            if response.status_code in [200, 302]:
                self.print_status("Signin endpoint health", "PASS", f"Status: {response.status_code}")
            else:
                self.print_status("Signin endpoint health", "FAIL", f"Expected 200/302, got {response.status_code}")
                return False
                
            return True
        except Exception as e:
            self.print_status("API health check", "FAIL", f"Exception: {str(e)}")
            return False

    def test_route_protection(self) -> bool:
        """Test that protected routes redirect unauthenticated users"""
        print("\n🛡️ TESTING ROUTE PROTECTION")
        
        protected_routes = [
            "/dashboard",
            "/playbooks",
            "/settings"
        ]
        
        all_passed = True
        for route in protected_routes:
            try:
                response = self.session.get(f"{self.base_url}{route}", allow_redirects=False)
                if response.status_code in [302, 307]:
                    self.print_status(f"Route protection for {route}", "PASS", f"Redirected with {response.status_code}")
                else:
                    self.print_status(f"Route protection for {route}", "FAIL", f"Expected redirect, got {response.status_code}")
                    all_passed = False
            except Exception as e:
                self.print_status(f"Route protection for {route}", "FAIL", f"Exception: {str(e)}")
                all_passed = False
                
        return all_passed

    def test_user_registration(self) -> Tuple[bool, Optional[str]]:
        """Test user registration flow"""
        print("\n📝 TESTING USER REGISTRATION")
        
        email, password, name = self.generate_unique_user()
        
        try:
            registration_data = {
                "name": name,
                "email": email,
                "password": password
            }
            
            response = self.session.post(
                f"{self.base_url}/api/auth/register",
                json=registration_data,
                headers={"Content-Type": "application/json"}
            )
            
            if response.status_code == 201:
                self.print_status("User registration", "PASS", f"User created successfully")
                return True, email
            else:
                try:
                    error_data = response.json()
                    self.print_status("User registration", "FAIL", f"Status: {response.status_code}, Error: {error_data}")
                except:
                    self.print_status("User registration", "FAIL", f"Status: {response.status_code}, Response: {response.text}")
                return False, None
                
        except Exception as e:
            self.print_status("User registration", "FAIL", f"Exception: {str(e)}")
            return False, None

    def test_signin_with_credentials(self, email: str, password: str) -> bool:
        """Test signing in with credentials"""
        print("\n🔑 TESTING SIGN IN WITH CREDENTIALS")
        
        try:
            # First, get the signin page to extract any CSRF tokens or form data
            signin_response = self.session.get(f"{self.base_url}/auth/signin")
            
            # Now attempt to sign in via NextAuth callback
            signin_data = {
                "email": email,
                "password": password,
                "callbackUrl": f"{self.base_url}/dashboard"
            }
            
            # Use NextAuth's credentials signin endpoint
            response = self.session.post(
                f"{self.base_url}/api/auth/callback/credentials",
                data=signin_data,
                headers={
                    "Content-Type": "application/x-www-form-urlencoded"
                },
                allow_redirects=False
            )
            
            if response.status_code in [302, 200]:
                self.print_status("Credentials signin", "PASS", f"Status: {response.status_code}")
                
                # Check if we can access the session
                session_response = self.session.get(f"{self.base_url}/api/auth/session")
                if session_response.status_code == 200:
                    try:
                        session_data = session_response.json()
                        if session_data and 'user' in session_data:
                            self.print_status("Session creation", "PASS", f"User authenticated: {session_data['user'].get('email')}")
                            return True
                        else:
                            self.print_status("Session creation", "FAIL", "No user in session")
                            return False
                    except:
                        self.print_status("Session creation", "FAIL", "Invalid session response")
                        return False
                else:
                    self.print_status("Session creation", "FAIL", f"Session endpoint returned {session_response.status_code}")
                    return False
            else:
                self.print_status("Credentials signin", "FAIL", f"Expected 200/302, got {response.status_code}")
                return False
                
        except Exception as e:
            self.print_status("Credentials signin", "FAIL", f"Exception: {str(e)}")
            return False

    def test_dashboard_access_when_authenticated(self) -> bool:
        """Test accessing dashboard when authenticated"""
        print("\n🏠 TESTING AUTHENTICATED DASHBOARD ACCESS")
        
        try:
            response = self.session.get(f"{self.base_url}/dashboard")
            if response.status_code == 200:
                self.print_status("Dashboard access (authenticated)", "PASS", "Successfully accessed dashboard")
                return True
            else:
                self.print_status("Dashboard access (authenticated)", "FAIL", f"Expected 200, got {response.status_code}")
                return False
        except Exception as e:
            self.print_status("Dashboard access (authenticated)", "FAIL", f"Exception: {str(e)}")
            return False

    def test_signout_flow(self) -> bool:
        """Test signing out"""
        print("\n🚪 TESTING SIGN OUT FLOW")
        
        try:
            # Sign out
            response = self.session.post(f"{self.base_url}/api/auth/signout", allow_redirects=False)
            
            if response.status_code in [302, 200]:
                self.print_status("Sign out", "PASS", f"Status: {response.status_code}")
                
                # Verify session is cleared
                session_response = self.session.get(f"{self.base_url}/api/auth/session")
                if session_response.status_code == 200:
                    try:
                        session_data = session_response.json()
                        if not session_data or not session_data.get('user'):
                            self.print_status("Session cleared", "PASS", "Session successfully cleared")
                            return True
                        else:
                            self.print_status("Session cleared", "FAIL", "Session still contains user data")
                            return False
                    except:
                        self.print_status("Session cleared", "PASS", "Session cleared (empty response)")
                        return True
                else:
                    self.print_status("Session cleared", "FAIL", f"Session check failed with {session_response.status_code}")
                    return False
            else:
                self.print_status("Sign out", "FAIL", f"Expected 200/302, got {response.status_code}")
                return False
                
        except Exception as e:
            self.print_status("Sign out", "FAIL", f"Exception: {str(e)}")
            return False

    def run_comprehensive_validation(self) -> Dict[str, Any]:
        """Run complete authentication system validation"""
        print("🧪 COMPREHENSIVE AUTHENTICATION SYSTEM VALIDATION")
        print("=" * 60)
        
        results = {
            "api_health": False,
            "route_protection": False,
            "user_registration": False,
            "signin_flow": False,
            "dashboard_access": False,
            "signout_flow": False,
            "overall_status": "FAIL"
        }
        
        # Test API health
        results["api_health"] = self.test_api_health()
        
        # Test route protection
        results["route_protection"] = self.test_route_protection()
        
        # Test user registration
        registration_success, test_email = self.test_user_registration()
        results["user_registration"] = registration_success
        
        if registration_success and test_email:
            # Test signin
            signin_success = self.test_signin_with_credentials(test_email, "TestPassword123!")
            results["signin_flow"] = signin_success
            
            if signin_success:
                # Test dashboard access when authenticated
                results["dashboard_access"] = self.test_dashboard_access_when_authenticated()
                
                # Test signout
                results["signout_flow"] = self.test_signout_flow()
        
        # Determine overall status
        all_tests_passed = all(results[key] for key in results if key != "overall_status")
        results["overall_status"] = "PASS" if all_tests_passed else "FAIL"
        
        return results

    def print_final_report(self, results: Dict[str, Any]):
        """Print final validation report"""
        print("\n" + "=" * 60)
        print("🎯 FINAL VALIDATION REPORT")
        print("=" * 60)
        
        status_emoji = "✅" if results["overall_status"] == "PASS" else "❌"
        print(f"\n{status_emoji} OVERALL STATUS: {results['overall_status']}")
        
        print("\n📊 DETAILED RESULTS:")
        test_names = {
            "api_health": "NextAuth API Health",
            "route_protection": "Route Protection",
            "user_registration": "User Registration",
            "signin_flow": "Sign In Flow",
            "dashboard_access": "Dashboard Access",
            "signout_flow": "Sign Out Flow"
        }
        
        for key, name in test_names.items():
            status = "✅ PASS" if results[key] else "❌ FAIL"
            print(f"  • {name}: {status}")
        
        if results["overall_status"] == "PASS":
            print("\n🎉 AUTHENTICATION SYSTEM IS PRODUCTION-READY!")
            print("   All critical authentication flows are working correctly.")
        else:
            print("\n⚠️ AUTHENTICATION SYSTEM REQUIRES ATTENTION!")
            failed_tests = [test_names[key] for key, status in results.items() 
                           if key != "overall_status" and not status]
            print("   Failed tests:", ", ".join(failed_tests))

def main():
    validator = AuthSystemValidator()
    results = validator.run_comprehensive_validation()
    validator.print_final_report(results)
    
    # Exit with appropriate code
    exit(0 if results["overall_status"] == "PASS" else 1)

if __name__ == "__main__":
    main()