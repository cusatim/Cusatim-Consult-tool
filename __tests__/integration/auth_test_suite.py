#!/usr/bin/env python3
"""
Comprehensive Authentication System Test Suite
Tests all authentication flows including sign-up, sign-in, dashboard access, route protection, and password reset.
"""

import asyncio
import random
import string
from playwright.async_api import async_playwright, Page, Browser
from datetime import datetime

class AuthTestSuite:
    def __init__(self):
        self.base_url = "http://localhost:3000"
        self.test_results = []
        self.test_email = None
        self.test_password = "TestPassword123!"
        
    async def log_test(self, test_name: str, status: str, details: str = ""):
        """Log test results"""
        timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        result = {
            "test": test_name,
            "status": status,
            "details": details,
            "timestamp": timestamp
        }
        self.test_results.append(result)
        print(f"[{timestamp}] {test_name}: {status}")
        if details:
            print(f"  Details: {details}")
            
    def generate_test_email(self):
        """Generate a unique test email"""
        random_str = ''.join(random.choices(string.ascii_lowercase + string.digits, k=8))
        self.test_email = f"test_{random_str}@example.com"
        return self.test_email
        
    async def take_screenshot(self, page: Page, name: str):
        """Take a screenshot for debugging"""
        try:
            await page.screenshot(path=f"test_screenshot_{name}_{datetime.now().strftime('%H%M%S')}.png")
        except Exception as e:
            print(f"Screenshot failed: {e}")
            
    async def check_console_errors(self, page: Page):
        """Check for console errors"""
        errors = []
        def handle_console(msg):
            if msg.type == "error":
                errors.append(msg.text)
        
        page.on("console", handle_console)
        return errors

    async def test_landing_page_protection(self, page: Page):
        """Test 1: Landing Page Protection - should redirect unauthenticated users"""
        try:
            print("\n=== TEST 1: LANDING PAGE PROTECTION ===")
            
            # Navigate to main page
            response = await page.goto(self.base_url, wait_until="networkidle")
            await page.wait_for_timeout(2000)  # Wait for any redirects
            
            current_url = page.url
            await self.take_screenshot(page, "landing_page")
            
            # Check if redirected to sign-in page
            if "/auth/signin" in current_url:
                await self.log_test(
                    "Landing Page Protection", 
                    "PASS", 
                    f"Correctly redirected to sign-in page: {current_url}"
                )
                return True
            elif current_url == self.base_url or current_url == f"{self.base_url}/":
                # Check if sign-in form is present on the page
                signin_form = await page.locator('form[action*="signin"], [data-testid="signin-form"], input[type="email"] + input[type="password"]').count()
                if signin_form > 0:
                    await self.log_test(
                        "Landing Page Protection", 
                        "PASS", 
                        "Landing page shows sign-in form for unauthenticated users"
                    )
                    return True
                else:
                    await self.log_test(
                        "Landing Page Protection", 
                        "FAIL", 
                        f"No protection detected. URL: {current_url}, No sign-in form found"
                    )
                    return False
            else:
                await self.log_test(
                    "Landing Page Protection", 
                    "PARTIAL", 
                    f"Unexpected redirect to: {current_url}"
                )
                return False
                
        except Exception as e:
            await self.log_test(
                "Landing Page Protection", 
                "ERROR", 
                f"Test failed with error: {str(e)}"
            )
            return False

    async def test_signup_flow(self, page: Page):
        """Test 2: Sign Up Flow"""
        try:
            print("\n=== TEST 2: SIGN UP FLOW ===")
            
            # Navigate to sign up page
            await page.goto(f"{self.base_url}/auth/signup", wait_until="networkidle")
            await page.wait_for_timeout(1000)
            
            current_url = page.url
            await self.take_screenshot(page, "signup_page")
            
            # Check if signup page loads
            if "/auth/signup" not in current_url:
                await self.log_test("Sign Up Page Load", "FAIL", f"Could not reach signup page. URL: {current_url}")
                return False
            
            # Generate test credentials
            test_email = self.generate_test_email()
            
            # Look for signup form elements
            email_input = page.locator('input[type="email"], input[name*="email"], #email')
            password_input = page.locator('input[type="password"], input[name*="password"], #password')
            submit_button = page.locator('button[type="submit"], button:has-text("Sign Up"), button:has-text("Create"), [data-testid="signup-submit"]')
            
            # Check if form elements exist
            email_count = await email_input.count()
            password_count = await password_input.count()
            submit_count = await submit_button.count()
            
            if email_count == 0 or password_count == 0 or submit_count == 0:
                await self.log_test("Sign Up Form Elements", "FAIL", f"Missing form elements. Email: {email_count}, Password: {password_count}, Submit: {submit_count}")
                return False
            
            await self.log_test("Sign Up Form Elements", "PASS", "All required form elements found")
            
            # Test form validation (empty submission)
            await submit_button.first.click()
            await page.wait_for_timeout(1000)
            
            # Look for validation messages
            validation_messages = await page.locator('.error, [role="alert"], .invalid-feedback, .text-red, [data-testid*="error"]').count()
            if validation_messages > 0:
                await self.log_test("Form Validation", "PASS", "Validation messages displayed for empty form")
            else:
                await self.log_test("Form Validation", "PARTIAL", "No obvious validation messages found")
            
            # Fill out the form
            await email_input.first.fill(test_email)
            await password_input.first.fill(self.test_password)
            
            # Add confirm password if present
            confirm_password = page.locator('input[name*="confirm"], input[placeholder*="confirm"]')
            if await confirm_password.count() > 0:
                await confirm_password.first.fill(self.test_password)
            
            await self.take_screenshot(page, "signup_form_filled")
            
            # Submit the form
            await submit_button.first.click()
            await page.wait_for_timeout(3000)  # Wait for submission processing
            
            final_url = page.url
            await self.take_screenshot(page, "signup_result")
            
            # Check if signup was successful (redirect to dashboard or success page)
            if "/dashboard" in final_url or "/app" in final_url or final_url != current_url:
                await self.log_test("Sign Up Submission", "PASS", f"Signup successful, redirected to: {final_url}")
                return True
            else:
                # Check for error messages
                error_messages = await page.locator('.error, [role="alert"], .text-red, [data-testid*="error"]').all_text_contents()
                await self.log_test("Sign Up Submission", "FAIL", f"Signup failed. URL: {final_url}, Errors: {error_messages}")
                return False
                
        except Exception as e:
            await self.log_test("Sign Up Flow", "ERROR", f"Test failed with error: {str(e)}")
            return False

    async def test_signin_flow(self, page: Page):
        """Test 3: Sign In Flow"""
        try:
            print("\n=== TEST 3: SIGN IN FLOW ===")
            
            # If we don't have test credentials from signup, skip
            if not self.test_email:
                await self.log_test("Sign In Flow", "SKIP", "No test credentials available from signup")
                return False
            
            # Navigate to sign in page
            await page.goto(f"{self.base_url}/auth/signin", wait_until="networkidle")
            await page.wait_for_timeout(1000)
            
            await self.take_screenshot(page, "signin_page")
            
            # Find signin form elements
            email_input = page.locator('input[type="email"], input[name*="email"], #email')
            password_input = page.locator('input[type="password"], input[name*="password"], #password')
            submit_button = page.locator('button[type="submit"], button:has-text("Sign In"), button:has-text("Login"), [data-testid="signin-submit"]')
            
            # Fill in credentials
            await email_input.first.fill(self.test_email)
            await password_input.first.fill(self.test_password)
            
            await self.take_screenshot(page, "signin_form_filled")
            
            # Submit form
            current_url = page.url
            await submit_button.first.click()
            await page.wait_for_timeout(3000)
            
            final_url = page.url
            await self.take_screenshot(page, "signin_result")
            
            # Check if signin was successful
            if "/dashboard" in final_url or "/app" in final_url or final_url != current_url:
                await self.log_test("Sign In Flow", "PASS", f"Sign in successful, redirected to: {final_url}")
                return True
            else:
                error_messages = await page.locator('.error, [role="alert"], .text-red, [data-testid*="error"]').all_text_contents()
                await self.log_test("Sign In Flow", "FAIL", f"Sign in failed. URL: {final_url}, Errors: {error_messages}")
                return False
                
        except Exception as e:
            await self.log_test("Sign In Flow", "ERROR", f"Test failed with error: {str(e)}")
            return False

    async def test_dashboard_access(self, page: Page):
        """Test 4: Dashboard Access (for authenticated users)"""
        try:
            print("\n=== TEST 4: DASHBOARD ACCESS ===")
            
            current_url = page.url
            
            # If not already on dashboard, try to navigate
            if "/dashboard" not in current_url and "/app" not in current_url:
                await page.goto(f"{self.base_url}/dashboard", wait_until="networkidle")
                await page.wait_for_timeout(2000)
                current_url = page.url
            
            await self.take_screenshot(page, "dashboard_access")
            
            # Check if we can access dashboard
            if "/dashboard" in current_url or "/app" in current_url:
                # Look for user information or dashboard content
                user_info = await page.locator('[data-testid*="user"], .user-info, [class*="avatar"], [class*="profile"]').count()
                dashboard_content = await page.locator('[data-testid*="dashboard"], .dashboard, main, [role="main"]').count()
                
                if user_info > 0 or dashboard_content > 0:
                    await self.log_test("Dashboard Access", "PASS", f"Dashboard accessible with content. URL: {current_url}")
                    
                    # Test sign-out functionality if present
                    await self.test_signout_functionality(page)
                    return True
                else:
                    await self.log_test("Dashboard Access", "PARTIAL", f"Dashboard accessible but no clear user content found. URL: {current_url}")
                    return True
            else:
                await self.log_test("Dashboard Access", "FAIL", f"Could not access dashboard. Redirected to: {current_url}")
                return False
                
        except Exception as e:
            await self.log_test("Dashboard Access", "ERROR", f"Test failed with error: {str(e)}")
            return False

    async def test_signout_functionality(self, page: Page):
        """Test sign-out functionality"""
        try:
            print("\n=== TESTING SIGN-OUT FUNCTIONALITY ===")
            
            # Look for sign-out button/link
            signout_selectors = [
                'button:has-text("Sign Out")',
                'button:has-text("Logout")', 
                'a:has-text("Sign Out")',
                'a:has-text("Logout")',
                '[data-testid*="signout"]',
                '[data-testid*="logout"]',
                'button[type="button"]:has-text("Sign")',
                'a[href*="signout"]',
                'a[href*="logout"]'
            ]
            
            signout_button = None
            for selector in signout_selectors:
                element = page.locator(selector)
                if await element.count() > 0:
                    signout_button = element.first
                    break
            
            if signout_button:
                await signout_button.click()
                await page.wait_for_timeout(2000)
                
                final_url = page.url
                await self.take_screenshot(page, "after_signout")
                
                # Check if redirected to sign-in page
                if "/auth/signin" in final_url or final_url == self.base_url:
                    await self.log_test("Sign Out Functionality", "PASS", f"Sign out successful, redirected to: {final_url}")
                else:
                    await self.log_test("Sign Out Functionality", "PARTIAL", f"Sign out clicked but unclear redirect: {final_url}")
            else:
                await self.log_test("Sign Out Functionality", "SKIP", "No sign-out button found")
                
        except Exception as e:
            await self.log_test("Sign Out Functionality", "ERROR", f"Test failed with error: {str(e)}")

    async def test_password_reset_flow(self, page: Page):
        """Test 5: Password Reset Flow"""
        try:
            print("\n=== TEST 5: PASSWORD RESET FLOW ===")
            
            # Navigate to sign in page first
            await page.goto(f"{self.base_url}/auth/signin", wait_until="networkidle")
            await page.wait_for_timeout(1000)
            
            # Look for "Forgot Password" link
            forgot_password_selectors = [
                'a:has-text("Forgot")',
                'a:has-text("Reset")', 
                'button:has-text("Forgot")',
                '[data-testid*="forgot"]',
                'a[href*="forgot"]',
                'a[href*="reset"]'
            ]
            
            forgot_link = None
            for selector in forgot_password_selectors:
                element = page.locator(selector)
                if await element.count() > 0:
                    forgot_link = element.first
                    break
            
            if not forgot_link:
                await self.log_test("Password Reset Link", "FAIL", "No forgot password link found")
                return False
            
            await self.log_test("Password Reset Link", "PASS", "Forgot password link found")
            
            # Click forgot password link
            await forgot_link.click()
            await page.wait_for_timeout(2000)
            
            current_url = page.url
            await self.take_screenshot(page, "password_reset_page")
            
            # Check if we're on password reset page
            if "/forgot" in current_url or "/reset" in current_url:
                await self.log_test("Password Reset Page", "PASS", f"Successfully navigated to reset page: {current_url}")
                
                # Look for email input and submit button
                email_input = page.locator('input[type="email"], input[name*="email"], #email')
                submit_button = page.locator('button[type="submit"], button:has-text("Send"), button:has-text("Reset"), [data-testid*="reset-submit"]')
                
                if await email_input.count() > 0 and await submit_button.count() > 0:
                    # Test password reset form
                    test_email = self.test_email or "test@example.com"
                    await email_input.first.fill(test_email)
                    
                    await submit_button.first.click()
                    await page.wait_for_timeout(2000)
                    
                    # Look for success message
                    success_indicators = await page.locator('.success, [role="status"], .text-green, [data-testid*="success"]').count()
                    
                    if success_indicators > 0:
                        await self.log_test("Password Reset Submission", "PASS", "Success message displayed")
                    else:
                        await self.log_test("Password Reset Submission", "PARTIAL", "Form submitted but no clear success message")
                    
                    return True
                else:
                    await self.log_test("Password Reset Form", "FAIL", "Password reset form elements not found")
                    return False
            else:
                await self.log_test("Password Reset Page", "FAIL", f"Did not navigate to reset page. URL: {current_url}")
                return False
                
        except Exception as e:
            await self.log_test("Password Reset Flow", "ERROR", f"Test failed with error: {str(e)}")
            return False

    async def test_route_protection(self, page: Page):
        """Test 6: Route Protection (after signing out)"""
        try:
            print("\n=== TEST 6: ROUTE PROTECTION ===")
            
            # Ensure we're signed out by going to sign-in page
            await page.goto(f"{self.base_url}/auth/signin", wait_until="networkidle")
            await page.wait_for_timeout(1000)
            
            # Try to access protected routes
            protected_routes = [
                "/dashboard",
                "/app", 
                "/profile",
                "/settings",
                "/"
            ]
            
            protection_working = True
            
            for route in protected_routes:
                try:
                    await page.goto(f"{self.base_url}{route}", wait_until="networkidle")
                    await page.wait_for_timeout(1500)
                    
                    final_url = page.url
                    
                    # Check if redirected to sign-in or shows sign-in form
                    if "/auth/signin" in final_url:
                        await self.log_test(f"Route Protection ({route})", "PASS", f"Correctly redirected to sign-in: {final_url}")
                    elif final_url == f"{self.base_url}{route}":
                        # Check if sign-in form is present
                        signin_form = await page.locator('input[type="email"] + input[type="password"], form[action*="signin"]').count()
                        if signin_form > 0:
                            await self.log_test(f"Route Protection ({route})", "PASS", "Route shows sign-in form")
                        else:
                            await self.log_test(f"Route Protection ({route})", "FAIL", f"Route accessible without authentication: {final_url}")
                            protection_working = False
                    else:
                        await self.log_test(f"Route Protection ({route})", "PARTIAL", f"Unexpected redirect: {final_url}")
                        
                except Exception as e:
                    await self.log_test(f"Route Protection ({route})", "ERROR", f"Error testing route: {str(e)}")
                    protection_working = False
            
            return protection_working
            
        except Exception as e:
            await self.log_test("Route Protection", "ERROR", f"Test failed with error: {str(e)}")
            return False

    async def run_all_tests(self):
        """Run the complete test suite"""
        print("🚀 STARTING COMPREHENSIVE AUTHENTICATION TEST SUITE")
        print(f"Target Application: {self.base_url}")
        print("=" * 60)
        
        async with async_playwright() as p:
            # Launch browser
            browser = await p.chromium.launch(
                headless=True,  # Run in headless mode to avoid permissions issues
                args=['--no-sandbox', '--disable-dev-shm-usage']  # Additional stability args
            )
            
            context = await browser.new_context(
                viewport={"width": 1280, "height": 720},
                user_agent="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36"
            )
            
            page = await context.new_page()
            
            # Set up console monitoring
            console_errors = []
            page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)
            
            try:
                # Run all tests in sequence
                await self.test_landing_page_protection(page)
                await self.test_signup_flow(page)
                await self.test_signin_flow(page)
                await self.test_dashboard_access(page)
                await self.test_password_reset_flow(page)
                await self.test_route_protection(page)
                
            finally:
                await browser.close()
                
            # Report console errors
            if console_errors:
                print(f"\n⚠️  CONSOLE ERRORS DETECTED ({len(console_errors)}):")
                for error in console_errors[:10]:  # Show first 10 errors
                    print(f"  - {error}")
                    
            # Generate final report
            self.generate_report()

    def generate_report(self):
        """Generate comprehensive test report"""
        print("\n" + "=" * 60)
        print("📊 COMPREHENSIVE AUTHENTICATION TEST REPORT")
        print("=" * 60)
        
        total_tests = len(self.test_results)
        passed = len([r for r in self.test_results if r["status"] == "PASS"])
        failed = len([r for r in self.test_results if r["status"] == "FAIL"])
        errors = len([r for r in self.test_results if r["status"] == "ERROR"])
        partial = len([r for r in self.test_results if r["status"] == "PARTIAL"])
        skipped = len([r for r in self.test_results if r["status"] == "SKIP"])
        
        print(f"Total Tests: {total_tests}")
        print(f"✅ Passed: {passed}")
        print(f"❌ Failed: {failed}")
        print(f"🔶 Partial: {partial}")
        print(f"⚠️  Errors: {errors}")
        print(f"⏭️  Skipped: {skipped}")
        
        print(f"\nSuccess Rate: {(passed/total_tests)*100:.1f}%" if total_tests > 0 else "No tests completed")
        
        print("\n📋 DETAILED RESULTS:")
        print("-" * 40)
        
        for result in self.test_results:
            status_icon = {
                "PASS": "✅",
                "FAIL": "❌", 
                "ERROR": "🚨",
                "PARTIAL": "🔶",
                "SKIP": "⏭️"
            }.get(result["status"], "❓")
            
            print(f"{status_icon} {result['test']}: {result['status']}")
            if result["details"]:
                print(f"   → {result['details']}")
        
        print("\n🔍 RECOMMENDATIONS:")
        print("-" * 20)
        
        if failed > 0:
            print("❌ Critical issues found that need immediate attention:")
            failed_tests = [r for r in self.test_results if r["status"] == "FAIL"]
            for test in failed_tests:
                print(f"   • {test['test']}: {test['details']}")
                
        if errors > 0:
            print("🚨 Technical errors encountered:")
            error_tests = [r for r in self.test_results if r["status"] == "ERROR"]
            for test in error_tests:
                print(f"   • {test['test']}: {test['details']}")
                
        if partial > 0:
            print("🔶 Areas needing verification:")
            partial_tests = [r for r in self.test_results if r["status"] == "PARTIAL"]
            for test in partial_tests:
                print(f"   • {test['test']}: {test['details']}")
        
        overall_health = "PRODUCTION READY" if failed == 0 and errors == 0 else "NEEDS ATTENTION"
        print(f"\n🎯 OVERALL ASSESSMENT: {overall_health}")
        
        if overall_health == "PRODUCTION READY":
            print("✅ Authentication system appears to be functioning correctly!")
        else:
            print("⚠️ Authentication system has issues that should be resolved before production.")

# Run the test suite
async def main():
    test_suite = AuthTestSuite()
    await test_suite.run_all_tests()

if __name__ == "__main__":
    asyncio.run(main())