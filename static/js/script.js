
"use strict";

/* Q-CIPHER | APPLICATION CONTROLLER */

const $ = (id) => document.getElementById(id);

let selectedImage = null;
let experiment = null;
let independentResult = null;
let previewURL = null;

const pageNames = {
    overview: "Overview",
    encryption: "Encryption",
    decryption: "Decryption",
    analysis: "Security Analysis",
    circuit: "Quantum Circuit",
    performance: "Performance",
    reports: "Reports"
};


/* NAVIGATION */

function navigate(page) {
    if (!pageNames[page]) return;

    document.querySelectorAll(".page").forEach(section => {
        section.classList.toggle("active", section.id === page);
    });

    document.querySelectorAll(".nav-item").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.page === page
        );
    });

    $("current-page").textContent = pageNames[page];

    window.scrollTo(0, 0);

    if (page === "analysis" && experiment) {
        renderCharts();
    }

    if (page === "circuit") {
        loadCircuit();
    }
}

document.querySelectorAll("[data-page]").forEach(button => {
    button.addEventListener("click", () => {
        navigate(button.dataset.page);
    });
});

document.querySelectorAll("[data-go]").forEach(button => {
    button.addEventListener("click", () => {
        navigate(button.dataset.go);
    });
});


/* API COMMUNICATION */

async function apiRequest(url, options = {}) {
    const response = await fetch(url, options);

    let data;

    try {
        data = await response.json();
    } catch {
        throw new Error(
            "Server returned an invalid response."
        );
    }

    if (!response.ok || data.error) {
        throw new Error(
            data.error || "Request failed."
        );
    }

    return data;
}


/* SYSTEM STATUS */

async function checkStatus() {
    const dot = document.querySelector(".status-dot");

    try {
        const data = await apiRequest("/api/status");

        $("engine-status").textContent =
            data.status === "online"
                ? "System Online"
                : "System Unavailable";

        dot.classList.toggle(
            "online", data.status === "online"
        );

        dot.classList.toggle(
            "offline", data.status !== "online"
        );

    } catch {
        $("engine-status").textContent = "System Offline";
        dot.classList.remove("online");
        dot.classList.add("offline");
    }
}

checkStatus();
setInterval(checkStatus, 30000);


/* GENERAL HELPERS */

function setText(id, value) {
    $(id).textContent = value;
}

function showMessage(id, message, type = "") {
    const element = $(id);

    element.textContent = message;
    element.className = "message " + type;
}

function showImage(id, placeholder, data) {
    const image = $(id);

    image.src = "data:image/png;base64," + data;
    image.hidden = false;

    $(placeholder).hidden = true;
}

function clearImage(id, placeholder) {
    $(id).hidden = true;
    $(id).removeAttribute("src");
    $(placeholder).hidden = false;
}

function formatNumber(value) {
    return Number(value).toLocaleString("en-US");
}

function formatCorrelation(value) {
    return value === null
        ? "Undefined"
        : Number(value).toFixed(4);
}

function downloadBase64(data, filename, mime) {
    const decoded = atob(data);

    const bytes = Uint8Array.from(
        decoded,
        character => character.charCodeAt(0)
    );

    downloadBlob(
        new Blob([bytes], { type: mime }),
        filename
    );
}

function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = filename;

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
}


/* IMAGE UPLOAD */

const imageInput = $("image-input");
const dropZone = $("drop-zone");

$("browse-btn").addEventListener("click", () => {
    imageInput.click();
});

imageInput.addEventListener("change", () => {
    if (imageInput.files.length) {
        selectImage(imageInput.files[0]);
    }
});

["dragenter", "dragover"].forEach(eventName => {
    dropZone.addEventListener(eventName, event => {
        event.preventDefault();
        dropZone.classList.add("dragover");
    });
});

["dragleave", "drop"].forEach(eventName => {
    dropZone.addEventListener(eventName, event => {
        event.preventDefault();
        dropZone.classList.remove("dragover");
    });
});

dropZone.addEventListener("drop", event => {
    const files = event.dataTransfer.files;

    if (files.length && !$("encrypt-btn").disabled) {
        selectImage(files[0]);
    }
});

function selectImage(file) {
    if ($("encrypt-btn").disabled) return;

    const allowedTypes = [
        "image/png",
        "image/jpeg"
    ];

    if (!allowedTypes.includes(file.type)) {
        showMessage(
            "encryption-status",
            "Please select a PNG or JPEG image.",
            "error"
        );
        return;
    }

    if (file.size > 19 * 1024 * 1024) {
        showMessage(
            "encryption-status",
            "Please select an image smaller than 19 MB.",
            "error"
        );
        return;
    }

    selectedImage = file;

    resetExperiment();

    setText(
        "selected-file",
        file.name + " | " +
        (file.size / 1024).toFixed(1) + " KB"
    );

    if (previewURL) {
        URL.revokeObjectURL(previewURL);
    }

    previewURL = URL.createObjectURL(file);

    $("original-preview").src = previewURL;
    $("original-preview").hidden = false;
    $("original-placeholder").hidden = true;

    showMessage(
        "encryption-status",
        "Image selected. Ready for encryption."
    );
}


/* RESET EXPERIMENT */

function resetExperiment() {
    experiment = null;

    clearImage(
        "encrypted-preview",
        "encrypted-placeholder"
    );

    clearImage(
        "decrypted-preview",
        "decrypted-placeholder"
    );

    [
        "download-encrypted",
        "download-decrypted",
        "download-key",
        "download-report"
    ].forEach(id => {
        $(id).disabled = true;
    });

    [
        "overview-accuracy",
        "original-entropy",
        "encrypted-entropy",
        "mse-value",
        "analysis-accuracy",
        "encryption-time",
        "decryption-time",
        "processing-size",
        "performance-key",
        "original-hash",
        "decrypted-hash",
        "key-length"
    ].forEach(id => setText(id, "--"));

    setText("key-preview", "No key generated");
    setText("verification-status", "Pending");

    setText(
        "recent-operation",
        "No completed encryption operation."
    );

    setText(
        "report-content",
        "Complete an encryption operation to generate a report."
    );

    $("correlation-table").innerHTML = `
        <tr><td>Horizontal</td><td>--</td><td>--</td></tr>
        <tr><td>Vertical</td><td>--</td><td>--</td></tr>
        <tr><td>Diagonal</td><td>--</td><td>--</td></tr>
    `;

    ["original-histogram", "encrypted-histogram"]
        .forEach(id => {
            const canvas = $(id);
            canvas.getContext("2d").clearRect(
                0, 0, canvas.width, canvas.height
            );
        });
}


/* IMAGE ENCRYPTION */

$("encrypt-btn").addEventListener("click", async () => {
    if (!selectedImage) {
        showMessage(
            "encryption-status",
            "Please upload an image first.",
            "error"
        );
        return;
    }

    const button = $("encrypt-btn");

    resetExperiment();

    button.disabled = true;
    $("browse-btn").disabled = true;
    $("image-input").disabled = true;
    $("resolution").disabled = true;

    button.textContent = "Processing...";

    showMessage(
        "encryption-status",
        "Generating quantum key, encrypting image " +
        "and verifying recovery. Please wait...",
        "loading"
    );

    try {
        const form = new FormData();

        form.append("image", selectedImage);
        form.append("resolution", $("resolution").value);

        experiment = await apiRequest("/api/encrypt", {
            method: "POST",
            body: form
        });

        updateExperiment(experiment);

        showMessage(
            "encryption-status",
            experiment.recovery.identical
                ? "Encryption completed. Exact image recovery verified."
                : "Encryption completed, but recovery verification failed.",
            experiment.recovery.identical
                ? "success"
                : "error"
        );

    } catch (error) {
        showMessage(
            "encryption-status",
            error.message,
            "error"
        );

    } finally {
        button.disabled = false;
        $("browse-btn").disabled = false;
        $("image-input").disabled = false;
        $("resolution").disabled = false;

        button.textContent = "Encrypt & Verify";
    }
});


/* UPDATE DASHBOARD */

function updateExperiment(data) {
    showImage(
        "original-preview",
        "original-placeholder",
        data.original
    );

    showImage(
        "encrypted-preview",
        "encrypted-placeholder",
        data.encrypted
    );

    showImage(
        "decrypted-preview",
        "decrypted-placeholder",
        data.decrypted
    );

    if (previewURL) {
        URL.revokeObjectURL(previewURL);
        previewURL = null;
    }

    const analysis = data.analysis;
    const recovery = data.recovery;

    setText(
        "overview-accuracy",
        recovery.accuracy + "%"
    );

    setText(
        "key-length",
        formatNumber(data.key_bits) + " bits"
    );

    setText(
        "key-preview",
        data.key_preview.join(" ")
    );

    setText(
        "original-entropy",
        analysis.original_entropy.toFixed(4)
    );

    setText(
        "encrypted-entropy",
        analysis.encrypted_entropy.toFixed(4)
    );

    setText("mse-value", recovery.mse);

    setText(
        "analysis-accuracy",
        recovery.accuracy + "%"
    );

    setText(
        "encryption-time",
        data.encryption_time.toFixed(4) + " s"
    );

    setText(
        "decryption-time",
        data.decryption_time.toFixed(6) + " s"
    );

    setText(
        "processing-size",
        data.width + " × " + data.height
    );

    setText(
        "performance-key",
        formatNumber(data.key_bits / 8) + " B"
    );

    setText("original-hash", data.original_hash);
    setText("decrypted-hash", data.decrypted_hash);

    setText(
        "verification-status",
        recovery.identical &&
        data.original_hash === data.decrypted_hash
            ? "Verified — Exact Recovery"
            : "Verification Failed"
    );

    setText(
        "recent-operation",
        selectedImage.name +
        " | " + data.width + " × " + data.height +
        " | Recovery: " + recovery.accuracy + "%" +
        " | Encryption: " + data.encryption_time + " s"
    );

    updateCorrelationTable(analysis);
    renderCharts();
    generateReport(data);

    [
        "download-encrypted",
        "download-decrypted",
        "download-key",
        "download-report"
    ].forEach(id => {
        $(id).disabled = false;
    });
}


/* CORRELATION TABLE */

function updateCorrelationTable(analysis) {
    const table = $("correlation-table");

    table.replaceChildren();

    ["horizontal", "vertical", "diagonal"]
        .forEach(direction => {

            const row = document.createElement("tr");

            const values = [
                direction.charAt(0).toUpperCase() +
                    direction.slice(1),

                formatCorrelation(
                    analysis.original_correlation[direction]
                ),

                formatCorrelation(
                    analysis.encrypted_correlation[direction]
                )
            ];

            values.forEach(value => {
                const cell = document.createElement("td");
                cell.textContent = value;
                row.appendChild(cell);
            });

            table.appendChild(row);
        });
}


/* HISTOGRAM CHARTS */

function drawHistogram(id, values, color) {
    const canvas = $(id);
    const ctx = canvas.getContext("2d");

    const width = canvas.width;
    const height = canvas.height;

    const left = 62;
    const right = 18;
    const top = 22;
    const bottom = 48;

    const chartWidth = width - left - right;
    const chartHeight = height - top - bottom;

    const maximum = Math.max(...values, 1);

    ctx.clearRect(0, 0, width, height);

    ctx.fillStyle = "#0a1421";
    ctx.fillRect(0, 0, width, height);

    ctx.font = "11px Segoe UI";
    ctx.textBaseline = "middle";

    for (let i = 0; i <= 4; i++) {
        const y = top + chartHeight * i / 4;

        ctx.strokeStyle = "#263448";
        ctx.beginPath();
        ctx.moveTo(left, y);
        ctx.lineTo(width - right, y);
        ctx.stroke();

        ctx.fillStyle = "#8b9bb0";
        ctx.textAlign = "right";

        ctx.fillText(
            Math.round(maximum * (1 - i / 4)),
            left - 8,
            y
        );
    }

    const barWidth = chartWidth / values.length;

    ctx.fillStyle = color;

    values.forEach((value, index) => {
        const barHeight =
            value / maximum * chartHeight;

        ctx.fillRect(
            left + index * barWidth,
            top + chartHeight - barHeight,
            Math.max(barWidth - 0.3, 1),
            barHeight
        );
    });

    ctx.fillStyle = "#8b9bb0";
    ctx.textAlign = "center";

    [0, 64, 128, 192, 255].forEach(value => {
        ctx.fillText(
            value,
            left + value / 255 * chartWidth,
            height - 30
        );
    });

    ctx.fillText(
        "Pixel channel intensity",
        left + chartWidth / 2,
        height - 10
    );

    canvas.onmousemove = event => {
        const rect = canvas.getBoundingClientRect();

        const x = (event.clientX - rect.left) *
            width / rect.width;

        const index = Math.floor(
            (x - left) / barWidth
        );

        canvas.title =
            index >= 0 && index < values.length
                ? "Intensity: " + index +
                  " | Frequency: " + values[index]
                : "";
    };
}

function renderCharts() {
    if (!experiment) return;

    drawHistogram(
        "original-histogram",
        experiment.analysis.original_histogram,
        "#60a5fa"
    );

    drawHistogram(
        "encrypted-histogram",
        experiment.analysis.encrypted_histogram,
        "#a78bfa"
    );
}


/* INDEPENDENT DECRYPTION */

["decrypt-image", "decrypt-key"].forEach(id => {
    $(id).addEventListener("change", () => {
        independentResult = null;

        clearImage(
            "independent-preview",
            "independent-placeholder"
        );

        $("download-independent").disabled = true;

        showMessage("decryption-status", "");
    });
});

$("decrypt-btn").addEventListener("click", async () => {
    const image = $("decrypt-image").files[0];
    const key = $("decrypt-key").files[0];

    if (!image || !key) {
        showMessage(
            "decryption-status",
            "Upload both the encrypted PNG and its quantum key.",
            "error"
        );
        return;
    }

    const button = $("decrypt-btn");

    button.disabled = true;
    $("decrypt-image").disabled = true;
    $("decrypt-key").disabled = true;

    button.textContent = "Decrypting...";

    independentResult = null;
    $("download-independent").disabled = true;

    clearImage(
        "independent-preview",
        "independent-placeholder"
    );

    showMessage(
        "decryption-status",
        "Recovering image using the supplied key...",
        "loading"
    );

    try {
        const form = new FormData();

        form.append("image", image);
        form.append("key", key);

        independentResult = await apiRequest(
            "/api/decrypt",
            {
                method: "POST",
                body: form
            }
        );

        showImage(
            "independent-preview",
            "independent-placeholder",
            independentResult.decrypted
        );

        $("download-independent").disabled = false;

        showMessage(
            "decryption-status",
            "Decryption completed in " +
            independentResult.decryption_time +
            " seconds. Key correctness has not been independently verified.",
            "success"
        );

    } catch (error) {
        showMessage(
            "decryption-status",
            error.message,
            "error"
        );

    } finally {
        button.disabled = false;
        $("decrypt-image").disabled = false;
        $("decrypt-key").disabled = false;

        button.textContent = "Decrypt Image";
    }
});


/* QUANTUM CIRCUIT */

async function loadCircuit() {
    try {
        const data = await apiRequest("/api/circuit");

        setText("circuit-qubits", data.qubits);
        setText("circuit-h", data.operations.h);
        setText(
            "circuit-measure",
            data.operations.measure
        );

        setText("circuit-depth", data.depth);
        setText("circuit-diagram", data.diagram);

        drawCircuit(data.qubits);

    } catch (error) {
        setText(
            "circuit-diagram",
            "Unable to load circuit: " + error.message
        );
    }
}

function drawCircuit(qubits) {
    const container = $("circuit-visual");

    let svg = `
        <svg viewBox="0 0 760 ${qubits * 55 + 75}"
             xmlns="http://www.w3.org/2000/svg">

            <g font-family="Segoe UI" font-size="13"
               fill="#8b9bb0">

                <text x="65" y="24">Initialization</text>
                <text x="245" y="24">Hadamard</text>
                <text x="435" y="24">Measurement</text>
                <text x="630" y="24">Output</text>

            </g>
    `;

    for (let i = 0; i < qubits; i++) {
        const y = 65 + i * 55;

        svg += `
            <text x="15" y="${y + 5}"
                  fill="#a9bdd7"
                  font-family="Consolas"
                  font-size="14">q${i}</text>

            <text x="65" y="${y + 5}"
                  fill="#dce8f7"
                  font-size="15">|0⟩</text>

            <line x1="100" y1="${y}"
                  x2="690" y2="${y}"
                  stroke="#536c8c"
                  stroke-width="1.5"/>

            <rect x="245" y="${y - 19}"
                  width="48" height="38"
                  rx="5"
                  fill="#1b3557"
                  stroke="#4678b7"/>

            <text x="269" y="${y + 5}"
                  fill="#a6ceff"
                  font-size="17"
                  text-anchor="middle">H</text>

            <rect x="440" y="${y - 19}"
                  width="48" height="38"
                  rx="5"
                  fill="#23334a"
                  stroke="#506580"/>

            <path d="M450 ${y + 8}
                     Q464 ${y - 17} 478 ${y + 8}"
                  fill="none"
                  stroke="#cbd5e1"
                  stroke-width="1.5"/>

            <line x1="464" y1="${y + 5}"
                  x2="474" y2="${y - 10}"
                  stroke="#cbd5e1"
                  stroke-width="1.5"/>

            <rect x="640" y="${y - 15}"
                  width="55" height="30"
                  rx="4"
                  fill="#102b25"
                  stroke="#205746"/>

            <text x="667" y="${y + 5}"
                  fill="#6ee7b7"
                  font-size="12"
                  text-anchor="middle">c${i}</text>
        `;
    }

    svg += `
        <text x="380" y="${qubits * 55 + 48}"
              fill="#8b9bb0"
              font-size="12"
              text-anchor="middle">
            Each circuit execution produces one 8-bit key byte
        </text>
        </svg>
    `;

    container.innerHTML = svg;
}


/* EXPERIMENT REPORT */

function generateReport(data) {
    const a = data.analysis;
    const r = data.recovery;

    const report = `
Q-CIPHER | EXPERIMENTAL ANALYSIS REPORT
========================================

Generated: ${new Date().toLocaleString()}

PROJECT
Quantum-Assisted Image Encryption and Decryption

CONFIGURATION
Quantum Engine: Qiskit Aer
Qubits: 8
Hadamard Gates: 8
Measurements: 8
Encryption Algorithm: Bitwise XOR

IMAGE INFORMATION
Original Dimensions: ${data.original_width} x ${data.original_height}
Processing Dimensions: ${data.width} x ${data.height}
Key Length: ${formatNumber(data.key_bits)} bits

ENTROPY ANALYSIS
Original Entropy: ${a.original_entropy}
Encrypted Entropy: ${a.encrypted_entropy}
Theoretical Maximum: 8 bits per channel value

PIXEL CORRELATION
Horizontal Original: ${formatCorrelation(a.original_correlation.horizontal)}
Horizontal Encrypted: ${formatCorrelation(a.encrypted_correlation.horizontal)}

Vertical Original: ${formatCorrelation(a.original_correlation.vertical)}
Vertical Encrypted: ${formatCorrelation(a.encrypted_correlation.vertical)}

Diagonal Original: ${formatCorrelation(a.original_correlation.diagonal)}
Diagonal Encrypted: ${formatCorrelation(a.encrypted_correlation.diagonal)}

PERFORMANCE
Encryption Time: ${data.encryption_time} seconds
Decryption Time: ${data.decryption_time} seconds

RECOVERY VERIFICATION
Recovery Accuracy: ${r.accuracy}%
Mean Squared Error: ${r.mse}
Exact Recovery: ${r.identical ? "Yes" : "No"}

INTEGRITY VERIFICATION
Original RGB Pixel SHA-256:
${data.original_hash}

Recovered RGB Pixel SHA-256:
${data.decrypted_hash}

LIMITATIONS
This system uses simulated quantum measurements.
Exact recovery applies to the processed RGB image.
Statistical results do not prove cryptographic security.
This is an educational research prototype.

========================================
Q-Cipher | Presidency University
`.trim();

    setText("report-content", report);
}


/* DOWNLOAD ACTIONS */

$("download-encrypted").addEventListener("click", () => {
    if (experiment) {
        downloadBase64(
            experiment.encrypted,
            "encrypted.png",
            "image/png"
        );
    }
});

$("download-decrypted").addEventListener("click", () => {
    if (experiment) {
        downloadBase64(
            experiment.decrypted,
            "decrypted.png",
            "image/png"
        );
    }
});

$("download-key").addEventListener("click", () => {
    if (experiment) {
        downloadBase64(
            experiment.key,
            "quantum_key.npy",
            "application/octet-stream"
        );
    }
});

$("download-independent").addEventListener("click", () => {
    if (independentResult) {
        downloadBase64(
            independentResult.decrypted,
            "recovered.png",
            "image/png"
        );
    }
});

$("download-report").addEventListener("click", () => {
    if (!experiment) return;

    const report = $("report-content").textContent;

    downloadBlob(
        new Blob([report], {
            type: "text/plain;charset=utf-8"
        }),
        "Q-Cipher_Analysis_Report.txt"
    );
});


/* INITIALIZATION */

navigate("overview");
