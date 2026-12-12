
from flask import Flask, render_template, request, jsonify
from PIL import Image, ImageOps
from io import BytesIO
import numpy as np
import base64
import time
import hashlib
import os

from quantum import create_quantum_circuit
from encryption import encrypt_image, decrypt_image
from security_analysis import analyze_images, verify_recovery

app = Flask(__name__)

app.config["MAX_CONTENT_LENGTH"] = 5 * 1024 * 1024
Image.MAX_IMAGE_PIXELS = 4_000_000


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


@app.errorhandler(413)
def file_too_large(error):
    return jsonify({
        "error": "Total upload size must be below 5 MB"
    }), 413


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

        with Image.open(uploaded) as source:

            if source.width * source.height > 4_000_000:
                return jsonify({
                    "error": "Image must be below 4 megapixels"
                }), 400

            original = ImageOps.exif_transpose(
                source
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

    except Image.DecompressionBombError:
        return jsonify({
            "error": "Image dimensions are too large"
        }), 400

    except Exception:
        app.logger.exception("Encryption failed")
        return jsonify({
            "error": "Unable to process image. Try a smaller valid image."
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

        with Image.open(request.files["image"]) as source:

            if source.format != "PNG":
                return jsonify({
                    "error": "Encrypted image must be PNG"
                }), 400

            if source.width > 512 or source.height > 512:
                return jsonify({
                    "error": "Encrypted image exceeds supported dimensions"
                }), 400

            encrypted = source.convert("RGB")

        key_data = request.files["key"].read()

        if len(key_data) > 800_000:
            return jsonify({
                "error": "Quantum key file is too large"
            }), 400

        key_buffer = BytesIO(key_data)

        version = np.lib.format.read_magic(key_buffer)

        if version == (1, 0):
            shape, fortran_order, dtype = (
                np.lib.format.read_array_header_1_0(key_buffer)
            )
        elif version == (2, 0):
            shape, fortran_order, dtype = (
                np.lib.format.read_array_header_2_0(key_buffer)
            )
        else:
            return jsonify({
                "error": "Unsupported key file format"
            }), 400

        expected_shape = (
            encrypted.height,
            encrypted.width,
            3
        )

        if dtype != np.dtype("uint8") or shape != expected_shape:
            return jsonify({
                "error": "Key does not match encrypted image"
            }), 400

        key_buffer.seek(0)

        key = np.load(
            key_buffer,
            allow_pickle=False
        )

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

    except Exception:
        app.logger.exception("Decryption failed")
        return jsonify({
            "error": "Unable to decrypt. Check the image and key file."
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

    except Exception:
        app.logger.exception("Circuit generation failed")
        return jsonify({
            "error": "Unable to generate quantum circuit"
        }), 500


if __name__ == "__main__":

    port = int(os.environ.get("PORT", 5000))

    print("=" * 50)
    print("Q-CIPHER | QUANTUM IMAGE SECURITY")
    print("Quantum Engine: Qiskit Aer")
    print(f"Server: http://127.0.0.1:{port}")
    print("=" * 50)

    app.run(
        host="127.0.0.1",
        port=port,
        debug=False
    )
