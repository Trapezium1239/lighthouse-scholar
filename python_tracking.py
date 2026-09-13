"""
Lighthouse Intel Academy - Payment & Attendance Tracking (Python Version)

This module implements the same formulas as the Google Sheets tracking system
specified in the production architecture, but as pure Python data processing.

Formulas implemented:
- Payment Tracking: Total Fee, Balance, Payment Status
- Attendance Tracking: Total Present, Attendance Rate
"""

from datetime import date
from enum import Enum


class TrackLevel(Enum):
    BASIC = "Basic"
    MASTER = "Master"
    PROFESSIONAL = "Professional"


class PaymentStatus(Enum):
    PENDING = "Pending"
    COMPLETED = "Completed"


def calculate_total_fee(registration_fee: float, tuition_fee: float, other_fees: float) -> float:
    """
    Calculate Total Fee: =SUM(D2:F2)
    Sum of Registration Fee, Tuition Fee, and Other Fees.
    """
    return registration_fee + tuition_fee + other_fees


def calculate_balance(total_fee: float, amount_paid: float) -> float:
    """
    Calculate Balance: =G2-H2
    Total Fee minus Amount Paid.
    """
    return total_fee - amount_paid


def calculate_payment_status(amount_paid: float, total_fee: float) -> PaymentStatus:
    """
    Calculate Payment Status: =IF(H2>=G2,"Completed","Pending")
    If Amount Paid >= Total Fee, status is Completed, else Pending.
    """
    if amount_paid >= total_fee:
        return PaymentStatus.COMPLETED
    return PaymentStatus.PENDING


def calculate_attendance_rate(total_present: int, total_weeks: int = 6) -> float:
    """
    Calculate Attendance Rate: =J2/6
    Total Present divided by total number of weeks.
    Formatted as percentage in Sheets, returns float here.
    """
    if total_weeks <= 0:
        return 0.0
    return total_present / total_weeks


def calculate_total_present(attendance_flags: list[bool]) -> int:
    """
    Calculate Total Present: =COUNTIF(D2:I2, TRUE)
    Count the number of TRUE ( attended ) checkboxes in weekly columns.
    attendance_flags should be a list of booleans for each week (Week 1 to Week 6).
    """
    return sum(1 for flag in attendance_flags if flag)


def process_student_payment(student_data: dict) -> dict:
    """
    Process a student's payment data using the spreadsheet formulas.
    
    Expected student_data keys:
    - 'registration_fee': float
    - 'tuition_fee': float
    - 'other_fees': float
    - 'amount_paid': float
    
    Returns dict with calculated fields:
    - 'total_fee': float
    - 'balance': float
    - 'payment_status': PaymentStatus enum
    """
    total_fee = calculate_total_fee(
        student_data['registration_fee'],
        student_data['tuition_fee'],
        student_data['other_fees']
    )
    balance = calculate_balance(total_fee, student_data['amount_paid'])
    payment_status = calculate_payment_status(student_data['amount_paid'], total_fee)
    
    return {
        'total_fee': total_fee,
        'balance': balance,
        'payment_status': payment_status
    }


def process_student_attendance(attendance_flags: list[bool], total_weeks: int = 6) -> dict:
    """
    Process a student's attendance data using the spreadsheet formulas.
    
    Args:
        attendance_flags: list of booleans for each week (TRUE = attended, FALSE = absent)
        total_weeks: total number of weeks in the tracking period (default 6)
    
    Returns dict with calculated fields:
    - 'total_present': int
    - 'attendance_rate': float (0.0 to 1.0, format as percentage for display)
    """
    total_present = calculate_total_present(attendance_flags)
    attendance_rate = calculate_attendance_rate(total_present, total_weeks)
    
    return {
        'total_present': total_present,
        'attendance_rate': attendance_rate
    }


def format_percentage(value: float, decimals: int = 2) -> str:
    """Format a float as percentage string (e.g., 0.85 → '85.00%')"""
    return f"{value * 100:.{decimals}f}%"


# ===== Example Usage =====
if __name__ == "__main__":
    print("=" * 60)
    print("LHIGHTHOUSE INTEL ACADEMY - Tracking Formulas (Python)")
    print("=" * 60)
    
    # --- Payment Tracking Example ---
    print("\n--- Payment Tracking ---")
    student1 = {
        'registration_fee': 2500,
        'tuition_fee': 15000,
        'other_fees': 500,
        'amount_paid': 15000
    }
    
    result = process_student_payment(student1)
    print(f"Student: {student1}")
    print(f"  Registration Fee: ₦{student1['registration_fee']:,.0f}")
    print(f"  Tuition Fee: ₦{student1['tuition_fee']:,.0f}")
    print(f"  Other Fees: ₦{student1['other_fees']:,.0f}")
    print(f"  Total Fee: ₦{result['total_fee']:,.0f}  (=SUM registration+tuition+other)")
    print(f"  Amount Paid: ₦{student1['amount_paid']:,.0f}")
    print(f"  Balance: ₦{result['balance']:,.0f}  (=Total Fee - Amount Paid)")
    print(f"  Payment Status: {result['payment_status'].value}")
    
    # --- Attendance Tracking Example ---
    print("\n--- Attendance Tracking ---")
    # Week 1-6 attendance: attended, absent, attended, attended, absent, attended
    week_flags = [True, False, True, True, False, True]
    attendance_result = process_student_attendance(week_flags)
    
    print(f"Attendance flags: {week_flags}")
    print(f"  Total Present: {attendance_result['total_present']}  (=COUNTIF of TRUE)")
    print(f"  Attendance Rate: {format_percentage(attendance_result['attendance_rate'])}  (=Total Present / 6)")
    
    # --- Different Track Levels ---
    print("\n--- Track Comparison ---")
    tracks = [
        TrackLevel.BASIC,
        TrackLevel.MASTER, 
        TrackLevel.PROFESSIONAL
    ]
    
    pricing = {
        TrackLevel.BASIC: {'reg': 2500, 'tuition': 15000},
        TrackLevel.MASTER: {'reg': 2500, 'tuition': 20000},
        TrackLevel.PROFESSIONAL: {'reg': 2500, 'tuition': 30000}
    }
    
    for track in tracks:
        data = {
            'registration_fee': pricing[track]['reg'],
            'tuition_fee': pricing[track]['tuition'],
            'other_fees': 500,
            'amount_paid': pricing[track]['tuition']  # Fully paid
        }
        r = process_student_payment(data)
        print(f"{track.value:12s}: Total={r['total_fee']:,.0f}, Balance={r['balance']:,.0f}, Status={r['payment_status'].value}")
    
    print("\n" + "=" * 60)
    print("Formulas implemented matching Google Sheets specification")
    print("=" * 60)