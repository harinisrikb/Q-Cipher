
import numpy as np


def calculate_entropy(image):
    pixels = np.asarray(image.convert("RGB"))

    histogram = np.bincount(
        pixels.flatten(), minlength=256
    )

    probabilities = histogram / histogram.sum()
    probabilities = probabilities[probabilities > 0]

    entropy = -np.sum(
        probabilities * np.log2(probabilities)
    )

    return round(float(entropy), 4)


def pixel_histogram(image):
    pixels = np.asarray(image.convert("RGB"))

    return np.bincount(
        pixels.flatten(), minlength=256
    ).tolist()


def calculate_correlation(image):
    pixels = np.asarray(
        image.convert("L"), dtype=np.float64
    )

    def correlation(x, y):
        x = x.flatten()
        y = y.flatten()

        if len(x) < 2:
            return None

        if np.std(x) == 0 or np.std(y) == 0:
            return None

        return round(
            float(np.corrcoef(x, y)[0, 1]), 4
        )

    return {
        "horizontal": correlation(
            pixels[:, :-1], pixels[:, 1:]
        ),
        "vertical": correlation(
            pixels[:-1, :], pixels[1:, :]
        ),
        "diagonal": correlation(
            pixels[:-1, :-1], pixels[1:, 1:]
        )
    }


def verify_recovery(original, decrypted):
    a = np.asarray(
        original.convert("RGB"), dtype=np.float64
    )

    b = np.asarray(
        decrypted.convert("RGB"), dtype=np.float64
    )

    if a.shape != b.shape:
        raise ValueError("Image dimensions do not match")

    mse = float(np.mean((a - b) ** 2))

    accuracy = float(
        np.mean(np.all(a == b, axis=2)) * 100
    )

    return {
        "identical": bool(np.array_equal(a, b)),
        "mse": round(mse, 6),
        "accuracy": round(accuracy, 4)
    }


def analyze_images(original, encrypted):
    return {
        "original_entropy": calculate_entropy(original),
        "encrypted_entropy": calculate_entropy(encrypted),

        "original_histogram": pixel_histogram(original),
        "encrypted_histogram": pixel_histogram(encrypted),

        "original_correlation": calculate_correlation(original),
        "encrypted_correlation": calculate_correlation(encrypted)
    }


if __name__ == "__main__":
    from PIL import Image

    original = Image.open("original.png")
    encrypted = Image.open("encrypted.png")
    decrypted = Image.open("decrypted.png")

    results = analyze_images(original, encrypted)
    recovery = verify_recovery(original, decrypted)

    print("Q-CIPHER SECURITY ANALYSIS")
    print("-" * 40)

    print("Original entropy:", results["original_entropy"])
    print("Encrypted entropy:", results["encrypted_entropy"])

    print("Original correlation:", results["original_correlation"])
    print("Encrypted correlation:", results["encrypted_correlation"])

    print("Recovery accuracy:", recovery["accuracy"], "%")
    print("Mean Squared Error:", recovery["mse"])
    print("Exact recovery:", recovery["identical"])

    print("-" * 40)
    print("Analysis completed successfully!")
