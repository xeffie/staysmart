from pathlib import Path

import joblib
import pandas as pd


# =========================
# 01 · Model loading
# =========================

MODEL_PATH = Path(__file__).parent / "cancellation_model.joblib"
MODEL_VERSION = "1.0.0"

saved_data = joblib.load(MODEL_PATH)

model = saved_data["model"]
threshold = saved_data["threshold"]


# =========================
# 02 · Prediction helper
# =========================

def format_prediction(probability: float) -> dict:
    probability = float(probability)
    prediction = int(probability >= threshold)

    return {
        "cancellation_probability": round(probability, 4),
        "decision_threshold": threshold,
        "prediction": prediction,
        "cancellation_risk_detected": bool(prediction)
    }


# =========================
# 03 · Single prediction
# =========================

def predict_cancellation(booking: dict) -> dict:
    booking_df = pd.DataFrame([booking])

    probability = model.predict_proba(booking_df)[0, 1]

    return format_prediction(probability)


# =========================
# 04 · Batch prediction
# =========================

def predict_batch(bookings: list) -> list:
    bookings_df = pd.DataFrame(bookings)

    probabilities = model.predict_proba(bookings_df)[:, 1]

    results = []

    for index, probability in enumerate(probabilities):
        results.append({
            "booking_index": index,
            **format_prediction(probability)
        })

    return results


# =========================
# 05 · Categorical options
# =========================

def get_categorical_options() -> dict:
    preprocessor = model.named_steps["columntransformer"]

    categorical_columns = next(
        columns
        for name, transformer, columns in preprocessor.transformers_
        if name == "categorical"
    )

    categorical_pipeline = preprocessor.named_transformers_["categorical"]
    encoder = categorical_pipeline.named_steps["encoder"]

    return {
        feature: categories.tolist()
        for feature, categories in zip(
            categorical_columns,
            encoder.categories_
        )
    }


# =========================
# 06 · Model information
# =========================

def get_model_info() -> dict:
    classifier = model.named_steps["randomforestclassifier"]

    return {
        "model_name": "Random Forest Classifier",
        "model_version": MODEL_VERSION,
        "target": "is_canceled",
        "problem_type": "Binary classification",
        "decision_threshold": threshold,
        "number_of_features": int(model.n_features_in_),
        "features": model.feature_names_in_.tolist(),
        "categorical_options": get_categorical_options(),
        "hyperparameters": {
            "n_estimators": classifier.n_estimators,
            "min_samples_leaf": classifier.min_samples_leaf,
            "random_state": classifier.random_state
        },
        "test_metrics": {
            "accuracy": 0.7821,
            "precision": 0.6757,
            "recall": 0.7928,
            "f1_score": 0.7296
        }
    }