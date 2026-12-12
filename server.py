
from flask import Flask, render_template, request, jsonify
from PIL import Image, ImageOps
from io import BytesIO
import numpy as np
import base64
import time
import hashlib

from quantum import create_quantum_circuit
from encryption import encrypt_image, decrypt_image
from security_analysis import analyze_images, verify_recovery

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 20 * 1024 * 1024


def encode_image(image):
    buffer = BytesIO()
    image.save(buffer, format="PNG")
    return base64.b64encode(
        buffer.getvalue()
    ).decode("utf-8")


def encode_key(key):
    buffer = BytesIO()
    np.save(buffer, key, allow_pickle=False)
    return base64.b64encode(
        buffer.getvalue()
    ).decode("utf-8")


def image_hash(image):
    return hashlib.sha256(
        image.tobytes()
    ).hexdigest()


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/api/status")
def status():
    return jsonify({
        "status": "online",
        "application": "Q-Cipher",
        "engine": "Qiskit Aer",
        "qubits": 8,
        "algorithm": "XOR",
        "mode": "Quantum Simulation"
    })


@app.route("/api/encrypt", methods=["POST"])
def encrypt():

    try:
        if "image" not in request.files:
            return jsonify({
                "error": "Please upload an image"
            }), 400

        uploaded = request.files["image"]

        resolution = int(
            request.form.get("resolution", 256)
        )

        if resolution not in [64, 128, 256, 512]:
            return jsonify({
                "error": "Invalid processing resolution"
            }), 400

        original = ImageOps.exif_transpose(
            Image.open(uploaded)
        ).convert("RGB")

        original_size = original.size

        original.thumbnail(
            (resolution, resolution)
        )

        start = time.perf_counter()

        encrypted, key = encrypt_image(original)

        encryption_time = time.perf_counter() - start

        start = time.perf_counter()

        decrypted = decrypt_image(encrypted, key)

        decryption_time = time.perf_counter() - start

        analysis = analyze_images(original, encrypted)

        recovery = verify_recovery(original, decrypted)

        return jsonify({
            "success": True,

            "original": encode_image(original),
            "encrypted": encode_image(encrypted),
            "decrypted": encode_image(decrypted),

            "key": encode_key(key),

            "width": original.width,
            "height": original.height,

            "original_width": original_size[0],
            "original_height": original_size[1],

            "key_bits": int(key.size * 8),

            "encryption_time": round(encryption_time, 4),
            "decryption_time": round(decryption_time, 6),

            "analysis": analysis,
            "recovery": recovery,

            "original_hash": image_hash(original),
            "decrypted_hash": image_hash(decrypted),

            "key_preview": [
                format(int(value), "08b")
                for value in key.flatten()[:16]
            ]
        })

    except Exception as error:
        return jsonify({
            "error": str(error)
        }), 400


@app.route("/api/decrypt", methods=["POST"])
def decrypt():

    try:
        if "image" not in request.files:
            return jsonify({
                "error": "Upload an encrypted PNG image"
            }), 400

        if "key" not in request.files:
            return jsonify({
                "error": "Upload the quantum key file"
            }), 400

        encrypted = Image.open(
            request.files["image"]
        )

        if encrypted.format != "PNG":
            return jsonify({
                "error": "Encrypted image must be PNG"
            }), 400

        encrypted = encrypted.convert("RGB")

        key = np.load(
            BytesIO(request.files["key"].read()),
            allow_pickle=False
        )

        if key.dtype != np.uint8:
            return jsonify({
                "error": "Invalid quantum key format"
            }), 400

        start = time.perf_counter()

        decrypted = decrypt_image(encrypted, key)

        elapsed = time.perf_counter() - start

        return jsonify({
            "success": True,
            "decrypted": encode_image(decrypted),
            "decryption_time": round(elapsed, 6),
            "width": decrypted.width,
            "height": decrypted.height,
            "decrypted_hash": image_hash(decrypted)
        })

    except Exception as error:
        return jsonify({
            "error": str(error)
        }), 400


@app.route("/api/circuit")
def circuit():

    try:
        qc = create_quantum_circuit()

        return jsonify({
            "qubits": qc.num_qubits,
            "classical_bits": qc.num_clbits,
            "operations": dict(qc.count_ops()),
            "depth": qc.depth(),
            "diagram": str(qc.draw(output="text"))
        })

    except Exception as error:
        return jsonify({
            "error": str(error)
        }), 500


if __name__ == "__main__":

    print("=" * 50)
    print("Q-CIPHER | QUANTUM IMAGE SECURITY")
    print("Quantum Engine: Qiskit Aer")
    print("Server: http://127.0.0.1:5000")
    print("=" * 50)

    app.run(
        host="127.0.0.1",
        port=5000,
        debug=False
    )
