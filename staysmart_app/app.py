import os
from datetime import timedelta

from flask import Flask, request, jsonify, render_template
from flask_jwt_extended import JWTManager, create_access_token, jwt_required

from predict import predict_cancellation, get_model_info, predict_batch
from validation import validate_booking


# =========================
# 01 · Application configuration
# =========================

app = Flask(__name__)

app.config["JWT_SECRET_KEY"] = os.environ["JWT_SECRET_KEY"]
app.config["JWT_ACCESS_TOKEN_EXPIRES"] = timedelta(hours=1)

jwt = JWTManager(app)

MAX_BATCH_SIZE = 1000


# =========================
# 02 · Frontend routes
# =========================

@app.get("/")
def home_page():
    return render_template("index.html")


@app.get("/login")
def login_page():
    return render_template("login.html")


@app.get("/dashboard")
def dashboard_page():
    return render_template("dashboard.html")


# =========================
# 03 · Authentication
# =========================

@app.post("/login")
def login():
    credentials = request.get_json(silent=True)

    if not isinstance(credentials, dict):
        return jsonify({
            "error": "Invalid request body"
        }), 400

    username = credentials.get("username")
    password = credentials.get("password")

    if (
        username != os.environ["API_USERNAME"]
        or password != os.environ["API_PASSWORD"]
    ):
        return jsonify({
            "error": "Invalid username or password"
        }), 401

    access_token = create_access_token(identity=username)

    return jsonify({
        "access_token": access_token
    }), 200


# =========================
# 04 · Service and model information
# =========================

@app.get("/health")
def health():
    return jsonify({
        "status": "ok",
        "service": "StaySmart"
    }), 200


@app.get("/model/info")
def model_info():
    return jsonify(get_model_info()), 200


# =========================
# 05 · Single prediction
# =========================

@app.post("/predict")
@jwt_required()
def predict():
    booking = request.get_json(silent=True)
    errors = validate_booking(booking)

    if errors:
        return jsonify({
            "error": "Validation failed",
            "details": errors
        }), 400

    result = predict_cancellation(booking)

    return jsonify(result), 200


# =========================
# 06 · Batch prediction
# =========================

@app.post("/predict/batch")
@jwt_required()
def batch_predict():
    bookings = request.get_json(silent=True)

    if not isinstance(bookings, list) or not bookings:
        return jsonify({
            "error": "Request must contain a non-empty list of bookings"
        }), 400

    if len(bookings) > MAX_BATCH_SIZE:
        return jsonify({
            "error": f"Maximum {MAX_BATCH_SIZE} bookings per request"
        }), 400

    validation_errors = []

    for index, booking in enumerate(bookings):
        errors = validate_booking(booking)

        if errors:
            validation_errors.append({
                "booking_index": index,
                "details": errors
            })

    if validation_errors:
        return jsonify({
            "error": "Validation failed",
            "details": validation_errors
        }), 400

    results = predict_batch(bookings)

    return jsonify({
        "total_bookings": len(results),
        "flagged_bookings": sum(
            result["prediction"] for result in results
        ),
        "predictions": results
    }), 200


# =========================
# 07 · Error handling
# =========================

@app.errorhandler(500)
def internal_server_error(error):
    return jsonify({
        "error": "Internal server error",
        "message": "An unexpected error occurred"
    }), 500


# =========================
# 08 · Application entry point
# =========================

if __name__ == "__main__":
    app.run(debug=False)