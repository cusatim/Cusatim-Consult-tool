#!/usr/bin/env python3
"""
Complete User Flow Validation Test
Tests the entire user journey from registration to playbook creation
"""

import requests
import json
import random
import string
import time
from datetime import datetime

class FlowValidator:
    def __init__(self, base_url="http://localhost:3002"):
        self.base_url = base_url
        self.session = requests.Session()
        self.test_results = {}
        self.errors = []
        
    def generate_test_email(self):
        return f"test-flow-{random.randint(100000, 999999)}@example.com"
    
    def log_result(self, test_name, success, details=None, severity="INFO"):
        """Log test results with severity levels"""
        result = {
            "success": success,
            "timestamp": datetime.now().isoformat(),
            "details": details,
            "severity": severity
        }
        self.test_results[test_name] = result
        
        status = "✅" if success else "❌"
        print(f"{status} [{severity}] {test_name}")
        if details:
            print(f"    Details: {details}")
        if not success:
            self.errors.append(f"{test_name}: {details}")
    
    def test_health_check(self):
        """Test basic server health"""
        try:
            response = self.session.get(f"{self.base_url}/api/health")
            success = response.status_code == 200
            self.log_result("Health Check", success, f"Status: {response.status_code}")
            return success
        except Exception as e:
            self.log_result("Health Check", False, str(e), "CRITICAL")
            return False
    
    def test_new_user_registration(self):
        """Test new user registration flow"""
        test_email = self.generate_test_email()
        test_password = "TestPass123!"
        
        # Test registration endpoint
        try:
            reg_data = {
                "name": "Test User",
                "email": test_email,
                "password": test_password
            }
            
            response = self.session.post(
                f"{self.base_url}/api/auth/register",
                json=reg_data,
                headers={"Content-Type": "application/json"}
            )
            
            if response.status_code == 200:
                self.log_result("User Registration", True, f"User created: {test_email}")
                return test_email, test_password
            else:
                self.log_result("User Registration", False, 
                              f"Status: {response.status_code}, Response: {response.text}", "HIGH")
                return None, None
                
        except Exception as e:
            self.log_result("User Registration", False, str(e), "HIGH")
            return None, None
    
    def test_user_signin(self, email, password):
        """Test user sign-in flow"""
        try:
            # Test sign-in page accessibility
            signin_page = self.session.get(f"{self.base_url}/auth/signin")
            if signin_page.status_code != 200:
                self.log_result("Sign-in Page Access", False, 
                              f"Status: {signin_page.status_code}", "HIGH")
                return False
            
            self.log_result("Sign-in Page Access", True)
            
            # Test credentials authentication
            auth_data = {
                "email": email,
                "password": password,
                "csrfToken": "dummy-token",  # In real app, extract from page
                "callbackUrl": f"{self.base_url}/dashboard",
                "json": "true"
            }
            
            response = self.session.post(
                f"{self.base_url}/api/auth/signin/credentials",
                data=auth_data,
                allow_redirects=False
            )
            
            # Check for redirect (302) or success
            if response.status_code in [200, 302]:
                self.log_result("User Authentication", True, 
                              f"Status: {response.status_code}")
                
                # Check if we have session cookies
                has_session = any('next-auth' in cookie.name.lower() 
                                for cookie in self.session.cookies)
                if has_session:
                    self.log_result("Session Creation", True)
                    return True
                else:
                    self.log_result("Session Creation", False, "No session cookies found", "MEDIUM")
                    return False
            else:
                self.log_result("User Authentication", False, 
                              f"Status: {response.status_code}", "HIGH")
                return False
                
        except Exception as e:
            self.log_result("User Authentication", False, str(e), "HIGH")
            return False
    
    def test_redirect_to_onboarding(self):
        """Test that new users are redirected to onboarding"""
        try:
            response = self.session.get(f"{self.base_url}/dashboard", allow_redirects=False)
            
            # Should redirect to onboarding for new users
            if response.status_code in [302, 307]:
                redirect_location = response.headers.get('location', '')
                if '/onboarding' in redirect_location:
                    self.log_result("Onboarding Redirect", True, 
                                  f"Redirected to: {redirect_location}")
                    return True
                else:
                    self.log_result("Onboarding Redirect", False, 
                                  f"Wrong redirect: {redirect_location}", "HIGH")
                    return False
            else:
                # Check if onboarding page loads directly
                onboarding_response = self.session.get(f"{self.base_url}/onboarding")
                success = onboarding_response.status_code == 200
                self.log_result("Onboarding Page Access", success, 
                              f"Status: {onboarding_response.status_code}")
                return success
                
        except Exception as e:
            self.log_result("Onboarding Redirect", False, str(e), "HIGH")
            return False
    
    def test_onboarding_completion(self):
        """Test onboarding completion flow"""
        try:
            # First, access onboarding page
            onboarding_page = self.session.get(f"{self.base_url}/onboarding")
            if onboarding_page.status_code != 200:
                self.log_result("Onboarding Page Load", False, 
                              f"Status: {onboarding_page.status_code}", "HIGH")
                return False
            
            self.log_result("Onboarding Page Load", True)
            
            # Test onboarding completion API
            profile_data = {
                "industry": "healthcare",
                "role": "consultant", 
                "organizationSize": "medium",
                "techComfortLevel": "intermediate"
            }
            
            response = self.session.post(
                f"{self.base_url}/api/onboarding/complete",
                json=profile_data,
                headers={"Content-Type": "application/json"}
            )
            
            if response.status_code == 200:
                self.log_result("Onboarding Completion", True, 
                              "Profile data submitted successfully")
                return True
            else:
                self.log_result("Onboarding Completion", False, 
                              f"Status: {response.status_code}, Response: {response.text}", "HIGH")
                return False
                
        except Exception as e:
            self.log_result("Onboarding Completion", False, str(e), "HIGH")
            return False
    
    def test_dashboard_access(self):
        """Test dashboard accessibility after onboarding"""
        try:
            response = self.session.get(f"{self.base_url}/dashboard")
            success = response.status_code == 200
            
            if success:
                # Check for basic dashboard elements
                content = response.text.lower()
                has_recommendations = any(keyword in content for keyword in 
                                        ['template', 'recommendation', 'dashboard'])
                
                if has_recommendations:
                    self.log_result("Dashboard Content", True, "Dashboard loaded with content")
                else:
                    self.log_result("Dashboard Content", False, 
                                  "Dashboard missing expected content", "MEDIUM")
            
            self.log_result("Dashboard Access", success, f"Status: {response.status_code}")
            return success
            
        except Exception as e:
            self.log_result("Dashboard Access", False, str(e), "HIGH")
            return False
    
    def test_templates_page(self):
        """Test templates page accessibility - CRITICAL FIX VALIDATION"""
        try:
            response = self.session.get(f"{self.base_url}/templates")
            success = response.status_code == 200
            
            if success:
                self.log_result("Templates Page Access", True, "Templates page loads successfully")
                
                # Test with query parameters
                filtered_response = self.session.get(
                    f"{self.base_url}/templates?industry=healthcare"
                )
                filtered_success = filtered_response.status_code == 200
                self.log_result("Templates Filtering", filtered_success, 
                              f"Filter status: {filtered_response.status_code}")
                return success and filtered_success
            else:
                self.log_result("Templates Page Access", False, 
                              f"Status: {response.status_code} - CRITICAL FAILURE", "CRITICAL")
                return False
                
        except Exception as e:
            self.log_result("Templates Page Access", False, f"CRITICAL: {str(e)}", "CRITICAL")
            return False
    
    def test_playbook_creation(self):
        """Test playbook creation flow"""
        try:
            # Test basic playbook create page
            response = self.session.get(f"{self.base_url}/playbook/create")
            success = response.status_code == 200
            
            if success:
                self.log_result("Playbook Create Page", True, "Basic page loads")
                
                # Test with template parameter
                template_response = self.session.get(
                    f"{self.base_url}/playbook/create?template=healthcare-strategy"
                )
                template_success = template_response.status_code == 200
                self.log_result("Playbook Template Selection", template_success,
                              f"Template flow status: {template_response.status_code}")
                return success and template_success
            else:
                self.log_result("Playbook Create Page", False,
                              f"Status: {response.status_code}", "HIGH")
                return False
                
        except Exception as e:
            self.log_result("Playbook Creation", False, str(e), "HIGH")
            return False
    
    def test_route_protection(self):
        """Test server-side route protection"""
        # Create new session without authentication
        unauth_session = requests.Session()
        
        protected_routes = [
            "/dashboard",
            "/onboarding", 
            "/templates",
            "/playbook/create"
        ]
        
        all_protected = True
        
        for route in protected_routes:
            try:
                response = unauth_session.get(f"{self.base_url}{route}", allow_redirects=False)
                
                # Should redirect to signin (302/307) or return 401
                if response.status_code in [302, 307, 401]:
                    redirect_location = response.headers.get('location', '')
                    if '/auth/signin' in redirect_location or response.status_code == 401:
                        self.log_result(f"Route Protection: {route}", True,
                                      f"Properly protected (Status: {response.status_code})")
                    else:
                        self.log_result(f"Route Protection: {route}", False,
                                      f"Wrong redirect: {redirect_location}", "HIGH")
                        all_protected = False
                else:
                    self.log_result(f"Route Protection: {route}", False,
                                  f"Route not protected (Status: {response.status_code})", "CRITICAL")
                    all_protected = False
                    
            except Exception as e:
                self.log_result(f"Route Protection: {route}", False, str(e), "HIGH")
                all_protected = False
        
        return all_protected
    
    def run_complete_flow_test(self):
        """Run the complete user flow test"""
        print("🚀 Starting Complete User Flow Validation")
        print("=" * 60)
        
        # 1. Health check
        if not self.test_health_check():
            print("❌ CRITICAL: Server not responding, aborting tests")
            return False
        
        # 2. Test route protection first
        print("\n🔒 Testing Route Protection...")
        self.test_route_protection()
        
        # 3. Test new user registration
        print("\n👤 Testing User Registration...")
        email, password = self.test_new_user_registration()
        if not email:
            print("❌ CRITICAL: Cannot proceed without user registration")
            return False
        
        # 4. Test user sign-in
        print("\n🔑 Testing User Authentication...")
        if not self.test_user_signin(email, password):
            print("❌ CRITICAL: Authentication failed, aborting flow test")
            return False
        
        # 5. Test onboarding redirect and completion
        print("\n📋 Testing Onboarding Flow...")
        self.test_redirect_to_onboarding()
        self.test_onboarding_completion()
        
        # 6. Test dashboard access
        print("\n🏠 Testing Dashboard...")
        self.test_dashboard_access()
        
        # 7. Test templates page (CRITICAL FIX)
        print("\n📄 Testing Templates Page (Critical Fix Validation)...")
        templates_success = self.test_templates_page()
        
        # 8. Test playbook creation
        print("\n📚 Testing Playbook Creation...")
        self.test_playbook_creation()
        
        return self.generate_final_report()
    
    def generate_final_report(self):
        """Generate comprehensive validation report"""
        print("\n" + "=" * 60)
        print("📊 FINAL VALIDATION REPORT")
        print("=" * 60)
        
        total_tests = len(self.test_results)
        passed_tests = sum(1 for result in self.test_results.values() if result["success"])
        success_rate = (passed_tests / total_tests) * 100 if total_tests > 0 else 0
        
        print(f"\n📈 OVERALL METRICS:")
        print(f"   Total Tests: {total_tests}")
        print(f"   Passed: {passed_tests}")
        print(f"   Failed: {total_tests - passed_tests}")
        print(f"   Success Rate: {success_rate:.1f}%")
        
        # Categorize issues by severity
        critical_failures = [name for name, result in self.test_results.items() 
                           if not result["success"] and result.get("severity") == "CRITICAL"]
        
        high_failures = [name for name, result in self.test_results.items() 
                        if not result["success"] and result.get("severity") == "HIGH"]
        
        medium_failures = [name for name, result in self.test_results.items() 
                          if not result["success"] and result.get("severity") == "MEDIUM"]
        
        print(f"\n🚨 ISSUE BREAKDOWN:")
        print(f"   Critical Issues: {len(critical_failures)}")
        print(f"   High Priority: {len(high_failures)}")
        print(f"   Medium Priority: {len(medium_failures)}")
        
        if critical_failures:
            print(f"\n🔴 CRITICAL FAILURES:")
            for failure in critical_failures:
                print(f"   - {failure}")
        
        if high_failures:
            print(f"\n🟡 HIGH PRIORITY FAILURES:")
            for failure in high_failures:
                print(f"   - {failure}")
        
        # MVP Readiness Assessment
        print(f"\n🎯 MVP READINESS ASSESSMENT:")
        
        critical_flow_working = (
            self.test_results.get("User Registration", {}).get("success", False) and
            self.test_results.get("User Authentication", {}).get("success", False) and
            self.test_results.get("Onboarding Page Load", {}).get("success", False) and
            self.test_results.get("Dashboard Access", {}).get("success", False) and
            self.test_results.get("Templates Page Access", {}).get("success", False)
        )
        
        if success_rate >= 85 and len(critical_failures) == 0:
            print("   ✅ PHASE 0 MVP: READY FOR PRODUCTION")
            print("   All critical user journeys are functional")
        elif critical_flow_working and len(critical_failures) == 0:
            print("   ⚠️  PHASE 0 MVP: MOSTLY READY")
            print("   Core user flow works, minor issues present")
        else:
            print("   ❌ PHASE 0 MVP: NOT READY")
            print("   Critical issues blocking user success")
        
        # Specific fix validation
        templates_working = self.test_results.get("Templates Page Access", {}).get("success", False)
        route_protection_count = sum(1 for name in self.test_results.keys() 
                                   if "Route Protection" in name and self.test_results[name]["success"])
        
        print(f"\n🔧 CRITICAL FIX VALIDATION:")
        print(f"   ✅ Templates Route Fixed: {'Yes' if templates_working else 'No'}")
        print(f"   ✅ Route Protection: {route_protection_count}/4 routes protected")
        
        return success_rate >= 85 and len(critical_failures) == 0

if __name__ == "__main__":
    validator = FlowValidator()
    success = validator.run_complete_flow_test()
    
    if success:
        print("\n🎉 VALIDATION COMPLETE: System ready for users!")
    else:
        print("\n⚠️  VALIDATION COMPLETE: Issues found, see report above")