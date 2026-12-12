/* =========================
   01 · Configuration and state
========================= */

const token = sessionStorage.getItem("access_token");

const numericalFeatures = [
    "lead_time",
    "stays_in_week_nights",
    "stays_in_weekend_nights",
    "adults",
    "children",
    "babies",
    "previous_cancellations",
    "previous_bookings_not_canceled",
    "is_repeated_guest"
];

const bookingFeatures = [
    "hotel",
    "lead_time",
    "arrival_date_month",
    "stays_in_weekend_nights",
    "stays_in_week_nights",
    "adults",
    "children",
    "babies",
    "meal",
    "market_segment",
    "distribution_channel",
    "is_repeated_guest",
    "previous_cancellations",
    "previous_bookings_not_canceled",
    "reserved_room_type",
    "customer_type"
];

const categoryLabels = {
    meal: {
        BB: "Bed & Breakfast",
        FB: "Full Board",
        HB: "Half Board",
        SC: "Self Catering"
    },
    distribution_channel: {
        "TA/TO": "Travel Agency / Tour Operator",
        GDS: "Global Distribution System"
    },
    market_segment: {
        "Online TA": "Online Travel Agency",
        "Offline TA/TO": "Offline Travel Agency / Tour Operator"
    }
};

const defaultCategories = {
    hotel: "City Hotel",
    arrival_date_month: "July",
    meal: "BB",
    market_segment: "Online TA",
    distribution_channel: "TA/TO",
    reserved_room_type: "A",
    customer_type: "Transient"
};

const months = [
    "January", "February", "March", "April",
    "May", "June", "July", "August",
    "September", "October", "November", "December"
];

const segments = [
    { name: "Standard Guests", value: 31.49 },
    { name: "Returning Guests", value: 14.74 },
    { name: "Early Planners", value: 51.36 },
    { name: "Family Guests", value: 35.35 }
];

const modelComparison = [
    { name: "Logistic Regression", value: 66.67 },
    { name: "Decision Tree", value: 74.25 },
    { name: "Random Forest", value: 76.75 }
];

const predictionForm = document.getElementById("prediction-form");
const predictionError = document.getElementById("prediction-error");
const batchFile = document.getElementById("batch-file");
const batchError = document.getElementById("batch-error");
const analyzeBatchButton = document.getElementById("analyze-batch");

let batchBookings = [];
let fileSelection = 0;

/* =========================
   02 · Authentication and navigation
========================= */

function logout() {
    sessionStorage.removeItem("access_token");
    window.location.replace("/login");
}

const viewNames = {
    overview: "Overview",
    risk: "Risk assessment",
    batch: "Batch analysis",
    insights: "Model insights"
};

function showView(viewId) {
    if (!Object.hasOwn(viewNames, viewId)) return;
    document.querySelectorAll(".dashboard-view").forEach(view => {
        view.classList.remove("active");
    });

    document.querySelectorAll(".sidebar-nav .nav-item").forEach(item => {
        item.classList.toggle(
            "active",
            item.dataset.view === viewId
        );
    });

    document.getElementById(viewId).classList.add("active");

    document.getElementById("breadcrumb").textContent =
        `Workspace / ${viewNames[viewId]}`;
}

/* =========================
   03 · Shared helpers
========================= */

function formatPercent(value) {
    return `${(value * 100).toFixed(2)}%`;
}

function normalizeBooking(values) {
    const booking = {};

    bookingFeatures.forEach(feature => {
        const value = String(values[feature] ?? "").trim();
        booking[feature] = numericalFeatures.includes(feature) && value !== ""
            ? Number(value)
            : value;
    });

    return booking;
}

function formatValidationDetails(details) {
    return Object.entries(details)
        .map(([field, message]) => `${field}: ${message}`)
        .join(", ");
}

async function requestPrediction(endpoint, payload) {
    const response = await fetch(endpoint, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(payload)
    });

    if (response.status === 401 || response.status === 422) {
        logout();
        return null;
    }

    const data = await response.json();

    if (!response.ok) {
        let details;

        if (Array.isArray(data.details)) {
            details = data.details.map(error =>
                `Booking ${error.booking_index + 1}: ${formatValidationDetails(error.details)}`
            ).join(" | ");
        } else if (data.details) {
            details = formatValidationDetails(data.details);
        }

        throw new Error(details || data.error || "Prediction failed");
    }

    return data;
}

function renderBarChart(elementId, items, highlight = null) {
    const chart = document.getElementById(elementId);

    chart.innerHTML = items.map(({ name, value }) => `
        <div class="segment-row">
            <div class="segment-label">
                <span>${name}</span>
                <strong>${value.toFixed(2)}%</strong>
            </div>
            <div class="segment-track">
                <div class="segment-bar" style="width: ${value}%; background: ${
                    name === highlight ? "var(--forest)" : "var(--sage)"
                };" ></div>
            </div>
        </div>
    `).join("");
}

/* =========================
   04 · Model information and API status
========================= */

async function loadModelInfo() {
    try {
        const response = await fetch("/model/info");

        if (!response.ok) {
            throw new Error("Unable to load model information");
        }

        const data = await response.json();

        populateDropdowns(data.categorical_options);
        renderModelInsights(data);

        document.getElementById("metric-accuracy").textContent =
            formatPercent(data.test_metrics.accuracy);

        document.getElementById("metric-recall").textContent =
            formatPercent(data.test_metrics.recall);

        document.getElementById("metric-threshold").textContent =
            `${data.decision_threshold * 100}%`;
    } catch (error) {
        console.error(error);
    }
}

async function checkApiStatus() {
    const status = document.getElementById("api-status");

    try {
        const response = await fetch("/health");

        if (!response.ok) {
            throw new Error("API unavailable");
        }

        status.textContent = "● API online";
    } catch (error) {
        status.textContent = "● API offline";
        status.style.color = "#B34F4F";
    }
}

/* =========================
   05 · Risk assessment
========================= */

function populateDropdowns(categoricalOptions) {

    Object.entries(categoricalOptions).forEach(([feature, categories]) => {

        const select = document.getElementById(feature);

        if (!select) {
            return;
        }

        select.innerHTML = "";

        if (feature === "arrival_date_month") {
            categories = months.filter(month =>
                categories.includes(month)
            );
        }

        categories.forEach(category => {

            const option = document.createElement("option");

            option.value = category;

            option.textContent =
                categoryLabels[feature]?.[category] || category;

            if (feature === "reserved_room_type") {
                option.textContent = `Room type ${category}`;
            }

            option.selected =
                category === defaultCategories[feature];

            select.appendChild(option);
        });
    });
}

async function handlePrediction(event) {
    event.preventDefault();

    predictionError.textContent = "";

    const button = predictionForm.querySelector("button");

    button.disabled = true;
    button.textContent = "Analyzing booking...";

    resetPrediction();

    try {
        const booking = normalizeBooking(
            Object.fromEntries(new FormData(predictionForm).entries())
        );
        const data = await requestPrediction("/predict", booking);
        if (!data) return;

        renderPrediction(data);
    } catch (error) {
        predictionError.textContent = error.message;
    } finally {
        button.disabled = false;
        button.textContent = "Analyze booking →";
    }
}

function renderPrediction(data) {
    const probability = data.cancellation_probability * 100;
    const flagged = data.cancellation_risk_detected;

    const ring = document.getElementById("prediction-ring");
    const status = document.getElementById("prediction-status");

    ring.style.setProperty("--risk", `${probability}%`);

    ring.style.setProperty(
        "--risk-color",
        flagged ? "#D6B17B" : "#7B9B83"
    );

    document.getElementById("prediction-probability").textContent =
        formatPercent(data.cancellation_probability);

    status.textContent = flagged
        ? "Cancellation risk detected"
        : "Low cancellation risk";

    status.style.color = flagged
        ? "#9B713A"
        : "#50745F";

    document.getElementById("prediction-threshold").textContent =
        `Decision threshold: ${data.decision_threshold * 100}%`;

    document.getElementById("prediction-recommendation").textContent =
        flagged
            ? "This reservation may benefit from proactive follow-up."
            : "No elevated cancellation risk detected at the current threshold.";
}


function resetPrediction() {
    document.getElementById("prediction-ring")
        .style.setProperty("--risk", "0%");

    document.getElementById("prediction-probability").textContent = "—";

    const status = document.getElementById("prediction-status");

    status.textContent = "Awaiting assessment";
    status.style.color = "";

    document.getElementById("prediction-threshold").textContent =
        "Submit a booking to get started.";

    document.getElementById("prediction-recommendation").textContent =
        "Awaiting a successful prediction.";
}

/* =========================
   06 · Batch analysis
========================= */

function handleBatchFile() {
    const file = batchFile.files[0];
    const fileName = document.getElementById("batch-file-name");
    const currentSelection = ++fileSelection;

    batchError.textContent = "";
    batchBookings = [];
    analyzeBatchButton.disabled = true;
    document.getElementById("batch-results").hidden = true;
    fileName.textContent = file ? file.name : "No file selected";

    if (!file) return;

    if (typeof Papa === "undefined") {
        batchError.textContent = "CSV reader unavailable. Please reload the page.";
        return;
    }

    Papa.parse(file, {
        header: true,
        skipEmptyLines: "greedy",
        transformHeader: header => header.trim(),
        complete: results => {
            // Ignore results from an earlier file selection.
            if (currentSelection !== fileSelection) return;

            if (results.errors.length > 0) {
                batchError.textContent = "Unable to read CSV file.";
                return;
            }

            const missingFeatures = bookingFeatures.filter(
                feature => !(results.meta.fields ?? []).includes(feature)
            );

            if (missingFeatures.length > 0) {
                batchError.textContent = `Missing columns: ${missingFeatures.join(", ")}`;
                return;
            }

            if (results.data.length === 0) {
                batchError.textContent = "The CSV file is empty.";
                return;
            }

            if (results.data.length > 1000) {
                batchError.textContent = "Maximum 1,000 bookings per file.";
                return;
            }

            batchBookings = results.data.map(normalizeBooking);
            fileName.textContent = `${file.name} · ${batchBookings.length} bookings`;
            analyzeBatchButton.disabled = false;
        },
        error: () => {
            if (currentSelection === fileSelection) {
                batchError.textContent = "Unable to read the selected file.";
            }
        }
    });
}

async function analyzeBatch() {
    if (!batchBookings.length) return;

    batchError.textContent = "";

    document.getElementById("batch-results").hidden = true;

    analyzeBatchButton.disabled = true;
    batchFile.disabled = true;

    analyzeBatchButton.textContent = "Analyzing bookings...";

    try {
        const data = await requestPrediction("/predict/batch", batchBookings);
        if (!data) return;

        renderBatchResults(data);
    } catch (error) {
        batchError.textContent = error.message;
    } finally {
        analyzeBatchButton.disabled = false;
        batchFile.disabled = false;

        analyzeBatchButton.textContent = "Analyze bookings →";
    }
}

function renderBatchResults(data) {

    const batchResults = data.predictions.map(prediction => ({
        ...batchBookings[prediction.booking_index],
        ...prediction
    }));

    batchResults.sort((a, b) =>
        b.cancellation_probability -
        a.cancellation_probability
    );

    const averageRisk = batchResults.reduce(
        (sum, booking) =>
            sum + booking.cancellation_probability,
        0
    ) / batchResults.length;

    document.getElementById("batch-total").textContent =
        data.total_bookings;

    document.getElementById("batch-flagged").textContent =
        data.flagged_bookings;

    document.getElementById("batch-average").textContent =
        formatPercent(averageRisk);

    renderBatchTable(batchResults);

    document.getElementById("batch-results").hidden = false;
}

function renderBatchTable(batchResults) {

    const tableBody = document.getElementById("batch-table-body");

    tableBody.replaceChildren();

    batchResults.forEach(booking => {

        const row = tableBody.insertRow();

        const values = [
            `#${String(booking.booking_index + 1).padStart(3, "0")}`,
            booking.hotel,
            `${booking.lead_time} days`,
            booking.arrival_date_month,
            formatPercent(booking.cancellation_probability)
        ];

        values.forEach(value => {
            const cell = row.insertCell();
            cell.textContent = value;
        });

        const statusCell = row.insertCell();
        const badge = document.createElement("span");

        badge.className = booking.cancellation_risk_detected
            ? "risk-badge flagged"
            : "risk-badge not-flagged";

        badge.textContent = booking.cancellation_risk_detected
            ? "Flagged"
            : "Not flagged";

        statusCell.appendChild(badge);
    });
}

/* =========================
   07 · Model insights
========================= */

function renderModelInsights(data) {

    document.getElementById("model-name").textContent =
        data.model_name;

    document.getElementById("model-version").textContent =
        `Version ${data.model_version}`;

    document.getElementById("model-features").textContent =
        data.number_of_features;

    document.getElementById("model-estimators").textContent =
        data.hyperparameters.n_estimators;

    document.getElementById("model-threshold").textContent =
        `${data.decision_threshold * 100}%`;

    document.getElementById("insight-accuracy").textContent =
        formatPercent(data.test_metrics.accuracy);

    document.getElementById("insight-precision").textContent =
        formatPercent(data.test_metrics.precision);

    document.getElementById("insight-recall").textContent =
        formatPercent(data.test_metrics.recall);

    document.getElementById("insight-f1").textContent =
        formatPercent(data.test_metrics.f1_score);

    document.getElementById("config-estimators").textContent =
        data.hyperparameters.n_estimators;

    document.getElementById("config-min-leaf").textContent =
        data.hyperparameters.min_samples_leaf;

    document.getElementById("config-random-state").textContent =
        data.hyperparameters.random_state;
}

/* =========================
   08 · Initialization
========================= */

function initializeDashboard() {
    if (!token) {
        window.location.replace("/login");
        return;
    }

    document.getElementById("logout-button").addEventListener("click", logout);
    document.querySelectorAll("[data-view]").forEach(button => {
        button.addEventListener("click", () => showView(button.dataset.view));
    });

    predictionForm.addEventListener("submit", handlePrediction);
    batchFile.addEventListener("change", handleBatchFile);
    analyzeBatchButton.addEventListener("click", analyzeBatch);

    loadModelInfo();
    checkApiStatus();
    renderBarChart("segment-chart", segments);
    renderBarChart("model-comparison-chart", modelComparison, "Random Forest");
}

initializeDashboard();