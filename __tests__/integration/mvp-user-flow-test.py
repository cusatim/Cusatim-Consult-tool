#!/usr/bin/env python3
"""
MVP Phase 0 User Flow Validation Script
Tests the complete user journey from signup to first template selection
"""

import requests
import json
import time
import uuid
from typing import Dict, Any, Optional

# Application configuration
BASE_URL = "http://localhost:3002"
TEST_EMAIL = f"test-user-{uuid.uuid4().hex[:8]}@example.com"
TEST_PASSWORD = "TestPass123!"
TEST_NAME = "Test User"

class MVPFlowTester:
    def __init__(self):
        self.session = requests.Session()
        self.user_id = None
        self.session_token = None
        self.test_results = []
        
    def log_result(self, test_name: str, success: bool, message: str, data: Any = None):
        """Log test result"""
        result = {
            "test": test_name,
            "success": success,
            "message": message,
            "timestamp": time.time(),
            "data": data
        }
        self.test_results.append(result)
        status = "✓ PASS" if success else "✗ FAIL"
        print(f"{status} - {test_name}: {message}")
        
    def test_1_signup_flow(self) -> bool:
        """Test 1: New User Sign-Up Experience"""
        print("\n=== TEST 1: NEW USER SIGN-UP EXPERIENCE ===")
        
        try:
            # Check signup page loads
            response = self.session.get(f"{BASE_URL}/auth/signup")
            if response.status_code != 200:
                self.log_result("Signup Page Access", False, f"Page returned {response.status_code}")
                return False
            
            self.log_result("Signup Page Access", True, "Signup page loads successfully")
            
            # Attempt user registration
            signup_data = {
                "name": TEST_NAME,
                "email": TEST_EMAIL,
                "password": TEST_PASSWORD
            }
            
            response = self.session.post(f"{BASE_URL}/api/auth/register", 
                                       json=signup_data,
                                       headers={"Content-Type": "application/json"})
            
            if response.status_code != 200:
                self.log_result("User Registration", False, f"Registration failed: {response.text}")
                return False
                
            self.log_result("User Registration", True, "User account created successfully")
            
            # Test automatic sign-in after registration
            signin_data = {
                "email": TEST_EMAIL,
                "password": TEST_PASSWORD,
                "redirect": "false"
            }
            
            response = self.session.post(f"{BASE_URL}/api/auth/signin/credentials",
                                       json=signin_data,
                                       headers={"Content-Type": "application/json"})
            
            if response.status_code not in [200, 302]:
                self.log_result("Auto Sign-in", False, f"Auto sign-in failed: {response.status_code}")
                return False
                
            self.log_result("Auto Sign-in", True, "User automatically signed in after registration")
            return True
            
        except Exception as e:
            self.log_result("Signup Flow Error", False, f"Unexpected error: {str(e)}")
            return False
            
    def test_2_onboarding_redirect(self) -> bool:
        """Test 2: Onboarding Redirect Logic"""
        print("\n=== TEST 2: ONBOARDING REDIRECT LOGIC ===")
        
        try:
            # Check if dashboard redirects new users to onboarding
            response = self.session.get(f"{BASE_URL}/dashboard", allow_redirects=False)
            
            # Should get onboarding status check first
            status_response = self.session.get(f"{BASE_URL}/api/auth/onboarding-status")
            
            if status_response.status_code != 200:
                self.log_result("Onboarding Status Check", False, f"Status check failed: {status_response.status_code}")
                return False
                
            status_data = status_response.json()
            
            if status_data.get("onboardingCompleted"):
                self.log_result("Onboarding Detection", False, "New user incorrectly marked as having completed onboarding")
                return False
                
            self.log_result("Onboarding Detection", True, "System correctly identifies new user needs onboarding")
            
            # Test onboarding page accessibility
            onboarding_response = self.session.get(f"{BASE_URL}/onboarding")
            if onboarding_response.status_code != 200:
                self.log_result("Onboarding Page Access", False, f"Onboarding page inaccessible: {onboarding_response.status_code}")
                return False
                
            self.log_result("Onboarding Page Access", True, "Onboarding page loads for new users")
            return True
            
        except Exception as e:
            self.log_result("Onboarding Redirect Error", False, f"Error: {str(e)}")
            return False
            
    def test_3_onboarding_completion(self) -> bool:
        """Test 3: Onboarding Form Completion"""
        print("\n=== TEST 3: ONBOARDING FORM COMPLETION ===")
        
        try:
            # Test profile completion with realistic data
            profile_data = {
                "industry": "Healthcare",
                "role": "Executive Leadership", 
                "organizationSize": "enterprise",
                "techComfortLevel": 7
            }
            
            response = self.session.post(f"{BASE_URL}/api/onboarding/profile",
                                       json=profile_data,
                                       headers={"Content-Type": "application/json"})
            
            if response.status_code != 200:
                self.log_result("Profile Submission", False, f"Profile submission failed: {response.text}")
                return False
                
            self.log_result("Profile Submission", True, "User profile saved successfully")
            
            # Verify profile data was saved
            profile_response = self.session.get(f"{BASE_URL}/api/onboarding/profile")
            if profile_response.status_code != 200:
                self.log_result("Profile Retrieval", False, f"Cannot retrieve saved profile: {profile_response.status_code}")
                return False
                
            saved_profile = profile_response.json()
            if not saved_profile.get("success"):
                self.log_result("Profile Verification", False, "Saved profile data not accessible")
                return False
                
            self.log_result("Profile Verification", True, "Profile data persisted correctly")
            
            # Check onboarding completion status
            status_response = self.session.get(f"{BASE_URL}/api/auth/onboarding-status")
            status_data = status_response.json()
            
            if not status_data.get("onboardingCompleted"):
                self.log_result("Onboarding Completion Flag", False, "Onboarding not marked as completed")
                return False
                
            self.log_result("Onboarding Completion Flag", True, "Onboarding correctly marked as completed")
            return True
            
        except Exception as e:
            self.log_result("Onboarding Completion Error", False, f"Error: {str(e)}")
            return False
            
    def test_4_personalized_dashboard(self) -> bool:
        """Test 4: Personalized Dashboard Experience"""
        print("\n=== TEST 4: PERSONALIZED DASHBOARD EXPERIENCE ===")
        
        try:
            # Access dashboard as completed user
            response = self.session.get(f"{BASE_URL}/dashboard")
            
            if response.status_code != 200:
                self.log_result("Dashboard Access", False, f"Dashboard inaccessible: {response.status_code}")
                return False
                
            dashboard_html = response.text
            
            # Check for personalization indicators
            personalization_checks = [
                ("Industry Mention", "Healthcare" in dashboard_html),
                ("Role Recognition", "Executive Leadership" in dashboard_html or "Executive" in dashboard_html),
                ("Welcome Message", "Welcome" in dashboard_html),
                ("CTA Buttons", "Create" in dashboard_html or "Start" in dashboard_html),
                ("Progress Indicators", "Profile Complete" in dashboard_html or "Complete" in dashboard_html)
            ]
            
            all_checks_passed = True
            for check_name, check_result in personalization_checks:
                if check_result:
                    self.log_result(f"Dashboard - {check_name}", True, f"{check_name} found in dashboard")
                else:
                    self.log_result(f"Dashboard - {check_name}", False, f"{check_name} missing from dashboard")
                    all_checks_passed = False
                    
            # Check for empty state vs personalized content
            has_empty_states = "no playbooks" in dashboard_html.lower() or "get started" in dashboard_html.lower()
            has_personalized_content = "healthcare" in dashboard_html.lower() and "recommended" in dashboard_html.lower()
            
            if has_empty_states and not has_personalized_content:
                self.log_result("Dashboard Personalization", False, "Dashboard shows empty states instead of personalized recommendations")
                return False
            elif has_personalized_content:
                self.log_result("Dashboard Personalization", True, "Dashboard shows personalized content based on profile")
            else:
                self.log_result("Dashboard Personalization", False, "Dashboard personalization unclear")
                return False
                
            return all_checks_passed
            
        except Exception as e:
            self.log_result("Dashboard Experience Error", False, f"Error: {str(e)}")
            return False
            
    def test_5_template_selection(self) -> bool:
        """Test 5: Template Selection & First Value"""
        print("\n=== TEST 5: TEMPLATE SELECTION & FIRST VALUE ===")
        
        try:
            # Test playbook creation endpoint
            create_response = self.session.get(f"{BASE_URL}/playbook/create")
            
            if create_response.status_code != 200:
                self.log_result("Playbook Creation Access", False, f"Creation page inaccessible: {create_response.status_code}")
                return False
                
            self.log_result("Playbook Creation Access", True, "Playbook creation page accessible")
            
            # Test template endpoint existence
            template_response = self.session.get(f"{BASE_URL}/templates")
            
            # Template endpoint might not exist yet, so we'll check the create page
            creation_html = create_response.text
            
            # Look for template-related functionality
            template_indicators = [
                ("Template Options", "template" in creation_html.lower()),
                ("Healthcare Templates", "healthcare" in creation_html.lower()),
                ("Industry Templates", "strategy" in creation_html.lower() or "playbook" in creation_html.lower())
            ]
            
            template_functionality_exists = False
            for indicator_name, indicator_present in template_indicators:
                if indicator_present:
                    self.log_result(f"Template - {indicator_name}", True, f"{indicator_name} found")
                    template_functionality_exists = True
                else:
                    self.log_result(f"Template - {indicator_name}", False, f"{indicator_name} not found")
                    
            if not template_functionality_exists:
                self.log_result("Template Selection", False, "No template selection functionality found")
                return False
                
            # Test if URL parameters work for template selection
            healthcare_template_response = self.session.get(f"{BASE_URL}/playbook/create?template=healthcare-strategy")
            if healthcare_template_response.status_code == 200:
                self.log_result("Template Parameter Handling", True, "Template URL parameters work")
            else:
                self.log_result("Template Parameter Handling", False, "Template URL parameters not working")
                
            return template_functionality_exists
            
        except Exception as e:
            self.log_result("Template Selection Error", False, f"Error: {str(e)}")
            return False
            
    def test_6_return_user_flow(self) -> bool:
        """Test 6: Return User Experience"""
        print("\n=== TEST 6: RETURN USER EXPERIENCE ===")
        
        try:
            # Simulate return visit by accessing dashboard directly
            dashboard_response = self.session.get(f"{BASE_URL}/dashboard")
            
            if dashboard_response.status_code != 200:
                self.log_result("Return User Dashboard Access", False, f"Dashboard inaccessible for return user: {dashboard_response.status_code}")
                return False
                
            # Check that onboarding is skipped
            status_response = self.session.get(f"{BASE_URL}/api/auth/onboarding-status")
            status_data = status_response.json()
            
            if not status_data.get("onboardingCompleted"):
                self.log_result("Return User Onboarding Skip", False, "Return user incorrectly sent to onboarding")
                return False
                
            self.log_result("Return User Dashboard Access", True, "Return user goes directly to dashboard")
            self.log_result("Return User Onboarding Skip", True, "Return user skips onboarding correctly")
            
            # Check that profile data persists
            profile_response = self.session.get(f"{BASE_URL}/api/onboarding/profile")
            if profile_response.status_code == 200:
                profile_data = profile_response.json()
                if profile_data.get("success") and profile_data.get("data"):
                    self.log_result("Return User Profile Persistence", True, "User profile data persists between sessions")
                else:
                    self.log_result("Return User Profile Persistence", False, "User profile data not persisting")
                    return False
            else:
                self.log_result("Return User Profile Persistence", False, "Cannot access profile data for return user")
                return False
                
            return True
            
        except Exception as e:
            self.log_result("Return User Flow Error", False, f"Error: {str(e)}")
            return False
            
    def generate_report(self) -> Dict[str, Any]:
        """Generate comprehensive test report"""
        passed_tests = [r for r in self.test_results if r["success"]]
        failed_tests = [r for r in self.test_results if not r["success"]]
        
        critical_failures = []
        high_failures = []
        medium_failures = []
        
        # Categorize failures by severity
        for failure in failed_tests:
            test_name = failure["test"]
            if any(critical in test_name.lower() for critical in ["signup", "registration", "signin", "onboarding"]):
                critical_failures.append(failure)
            elif any(high in test_name.lower() for high in ["dashboard", "redirect", "profile"]):
                high_failures.append(failure)
            else:
                medium_failures.append(failure)
                
        success_rate = len(passed_tests) / len(self.test_results) * 100 if self.test_results else 0
        
        report = {
            "test_summary": {
                "total_tests": len(self.test_results),
                "passed": len(passed_tests),
                "failed": len(failed_tests),
                "success_rate": f"{success_rate:.1f}%"
            },
            "failure_severity": {
                "critical": len(critical_failures),
                "high": len(high_failures), 
                "medium": len(medium_failures)
            },
            "critical_failures": critical_failures,
            "high_failures": high_failures,
            "medium_failures": medium_failures,
            "user_journey_assessment": self.assess_user_journey(),
            "recommendations": self.generate_recommendations()
        }
        
        return report
        
    def assess_user_journey(self) -> Dict[str, Any]:
        """Assess overall user journey completion potential"""
        journey_steps = {
            "signup_possible": any("User Registration" in r["test"] and r["success"] for r in self.test_results),
            "onboarding_accessible": any("Onboarding Page Access" in r["test"] and r["success"] for r in self.test_results),
            "onboarding_completable": any("Profile Submission" in r["test"] and r["success"] for r in self.test_results),
            "dashboard_personalized": any("Dashboard Personalization" in r["test"] and r["success"] for r in self.test_results),
            "template_selection_available": any("Template Selection" in r["test"] and r["success"] for r in self.test_results)
        }
        
        completed_steps = sum(journey_steps.values())
        total_steps = len(journey_steps)
        
        journey_completion_rate = completed_steps / total_steps * 100
        
        if journey_completion_rate >= 80:
            journey_status = "FUNCTIONAL - Users can complete most of the journey"
        elif journey_completion_rate >= 60:
            journey_status = "PARTIALLY FUNCTIONAL - Some key steps work"
        else:
            journey_status = "BROKEN - Critical journey steps are failing"
            
        return {
            "steps": journey_steps,
            "completion_rate": f"{journey_completion_rate:.1f}%",
            "status": journey_status,
            "estimated_user_success_rate": f"{max(0, journey_completion_rate - 20):.1f}%"  # Account for real-world friction
        }
        
    def generate_recommendations(self) -> list:
        """Generate actionable recommendations based on test results"""
        recommendations = []
        
        failed_tests = [r for r in self.test_results if not r["success"]]
        
        # Critical issues
        critical_failures = [f for f in failed_tests if any(c in f["test"].lower() for c in ["signup", "registration", "signin"])]
        if critical_failures:
            recommendations.append({
                "priority": "CRITICAL",
                "issue": "User registration/authentication broken",
                "impact": "Users cannot create accounts or sign in",
                "recommendation": "Fix authentication flow immediately - this blocks all user adoption"
            })
            
        # Onboarding issues
        onboarding_failures = [f for f in failed_tests if "onboarding" in f["test"].lower()]
        if onboarding_failures:
            recommendations.append({
                "priority": "HIGH", 
                "issue": "Onboarding flow has critical gaps",
                "impact": "New users get stuck and cannot reach personalized experience",
                "recommendation": "Fix onboarding completion logic and profile data persistence"
            })
            
        # Personalization issues
        personalization_failures = [f for f in failed_tests if "personalization" in f["test"].lower() or "dashboard" in f["test"].lower()]
        if personalization_failures:
            recommendations.append({
                "priority": "HIGH",
                "issue": "Dashboard personalization not working", 
                "impact": "Users see generic empty states instead of relevant guidance",
                "recommendation": "Implement profile-to-template intelligence as promised"
            })
            
        # Template selection issues
        template_failures = [f for f in failed_tests if "template" in f["test"].lower()]
        if template_failures:
            recommendations.append({
                "priority": "MEDIUM",
                "issue": "Template selection functionality missing or broken",
                "impact": "Users cannot achieve 'first value' through template selection", 
                "recommendation": "Build working template selection flow with real templates"
            })
            
        return recommendations

def main():
    print("🚀 STARTING MVP PHASE 0 USER FLOW VALIDATION")
    print(f"Testing application at: {BASE_URL}")
    print(f"Test user email: {TEST_EMAIL}")
    print("=" * 60)
    
    tester = MVPFlowTester()
    
    # Run all tests in sequence
    tests = [
        tester.test_1_signup_flow,
        tester.test_2_onboarding_redirect, 
        tester.test_3_onboarding_completion,
        tester.test_4_personalized_dashboard,
        tester.test_5_template_selection,
        tester.test_6_return_user_flow
    ]
    
    for test in tests:
        try:
            test()
            time.sleep(1)  # Brief pause between tests
        except Exception as e:
            print(f"Test failed with error: {e}")
            
    # Generate and display report
    print("\n" + "=" * 60)
    print("📊 FINAL REALITY CHECK REPORT")
    print("=" * 60)
    
    report = tester.generate_report()
    
    print(f"\n📈 TEST SUMMARY:")
    print(f"  Total Tests: {report['test_summary']['total_tests']}")
    print(f"  Passed: {report['test_summary']['passed']}")
    print(f"  Failed: {report['test_summary']['failed']}")
    print(f"  Success Rate: {report['test_summary']['success_rate']}")
    
    print(f"\n🚨 FAILURE SEVERITY:")
    print(f"  Critical: {report['failure_severity']['critical']}")
    print(f"  High: {report['failure_severity']['high']}")
    print(f"  Medium: {report['failure_severity']['medium']}")
    
    print(f"\n👤 USER JOURNEY ASSESSMENT:")
    print(f"  Journey Completion Rate: {report['user_journey_assessment']['completion_rate']}")
    print(f"  Status: {report['user_journey_assessment']['status']}")
    print(f"  Estimated Real User Success Rate: {report['user_journey_assessment']['estimated_user_success_rate']}")
    
    if report['critical_failures']:
        print(f"\n💥 CRITICAL FAILURES:")
        for failure in report['critical_failures']:
            print(f"  - {failure['test']}: {failure['message']}")
            
    if report['recommendations']:
        print(f"\n🎯 ACTIONABLE RECOMMENDATIONS:")
        for rec in report['recommendations']:
            print(f"  [{rec['priority']}] {rec['issue']}")
            print(f"    Impact: {rec['impact']}")
            print(f"    Fix: {rec['recommendation']}")
            print()
            
    # Save full report to file
    with open("/Users/ronjohnson/Desktop/Playbook Builder/Consulting-Doc-Tool/mvp-flow-test-report.json", "w") as f:
        json.dump(report, f, indent=2, default=str)
        
    print(f"\n📄 Full report saved to: mvp-flow-test-report.json")
    
    return report

if __name__ == "__main__":
    main()