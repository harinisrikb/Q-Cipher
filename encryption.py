
import numpy as np
from PIL import Image
from quantum import generate_quantum_key


def encrypt_image(image):
    image = image.convert("RGB")
    pixels = np.array(image, dtype=np.uint8)

    # Generate a key for every color-channel value
    key = generate_quantum_key(pixels.size)
    key = key.reshape(pixels.shape)

    # Encrypt using XOR
    encrypted_pixels = np.bitwise_xor(pixels, key)

    encrypted_image = Image.fromarray(encrypted_pixels)

    return encrypted_image, key


def decrypt_image(encrypted_image, key):
    encrypted_pixels = np.array(
        encrypted_image.convert("RGB"),
        dtype=np.uint8
    )

    if encrypted_pixels.shape != key.shape:
        raise ValueError("Image and key dimensions do not match")

    # Decrypt using the same key
    decrypted_pixels = np.bitwise_xor(
        encrypted_pixels, key
    )

    return Image.fromarray(decrypted_pixels)


if __name__ == "__main__":
    # Create a small sample image for testing
    original = Image.new("RGB", (100, 100), "red")

    encrypted, key = encrypt_image(original)
    decrypted = decrypt_image(encrypted, key)

    original.save("original.png")
    encrypted.save("encrypted.png")
    decrypted.save("decrypted.png")

    print("Encryption successful!")
    print("Decryption successful!")

    identical = np.array_equal(
        np.array(original),
        np.array(decrypted)
    )

    print("Original and decrypted images match:", identical)
