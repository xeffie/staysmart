# =========================
# 01 · Feature definitions
# =========================

NUMERICAL_FEATURES = [
    "lead_time",
    "stays_in_weekend_nights",
    "stays_in_week_nights",
    "adults",
    "children",
    "babies",
    "is_repeated_guest",
    "previous_cancellations",
    "previous_bookings_not_canceled"
]

CATEGORICAL_FEATURES = [
    "hotel",
    "arrival_date_month",
    "meal",
    "market_segment",
    "distribution_channel",
    "reserved_room_type",
    "customer_type"
]

REQUIRED_FEATURES = NUMERICAL_FEATURES + CATEGORICAL_FEATURES

GUEST_FIELDS = ["adults", "children", "babies"]


# =========================
# 02 · Allowed values
# =========================

VALID_HOTELS = ["City Hotel", "Resort Hotel"]

VALID_MONTHS = [
    "January", "February", "March", "April",
    "May", "June", "July", "August",
    "September", "October", "November", "December"
]


# =========================
# 03 · Booking validation
# =========================

def validate_booking(booking: dict) -> dict:
    errors = {}

    if not isinstance(booking, dict):
        return {"body": "Must be a JSON object"}

    # Required fields
    for feature in REQUIRED_FEATURES:
        if feature not in booking:
            errors[feature] = "Required field"

    # Numerical features
    for feature in NUMERICAL_FEATURES:
        if feature not in booking:
            continue

        value = booking[feature]

        if type(value) is not int:
            errors[feature] = "Must be an integer"
        elif value < 0:
            errors[feature] = "Must be greater than or equal to 0"

    # Categorical features
    for feature in CATEGORICAL_FEATURES:
        if feature not in booking:
            continue

        value = booking[feature]

        if not isinstance(value, str) or not value.strip():
            errors[feature] = "Must be a non-empty string"

    # Returning guest
    if "is_repeated_guest" not in errors:
        if booking["is_repeated_guest"] not in [0, 1]:
            errors["is_repeated_guest"] = "Must be 0 or 1"

    # Hotel type
    if "hotel" not in errors:
        if booking["hotel"] not in VALID_HOTELS:
            errors["hotel"] = "Invalid hotel type"

    # Arrival month
    if "arrival_date_month" not in errors:
        if booking["arrival_date_month"] not in VALID_MONTHS:
            errors["arrival_date_month"] = "Invalid arrival month"

    # Minimum number of guests
    if all(field not in errors for field in GUEST_FIELDS):
        total_guests = sum(booking[field] for field in GUEST_FIELDS)

        if total_guests == 0:
            errors["guests"] = "Booking must contain at least one guest"

    return errors