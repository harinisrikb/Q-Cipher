\# Q-Cipher



\### Quantum-Assisted Image Encryption and Decryption with Statistical Security Analysis

## Live Demo

[Launch Q-Cipher](https://q-cipher.onrender.com)

The application is hosted on Render.
The initial loading may take a minute due to free-tier hosting.

For educational demonstration only.
Do not upload confidential or sensitive images.



Q-Cipher is a web-based academic project that demonstrates image encryption and decryption using simulated quantum key generation and classical XOR operations. The application integrates quantum computing concepts with image processing and statistical security analysis through an interactive web dashboard.



\## Features



\- Image upload and resolution selection

\- Quantum-assisted key generation using eight qubits

\- XOR-based image encryption and decryption

\- Original, encrypted and decrypted image comparison

\- Quantum circuit visualization

\- Entropy analysis

\- Pixel intensity histogram analysis

\- Adjacent pixel correlation analysis

\- Image recovery accuracy and mean squared error

\- SHA-256 image integrity comparison



\## Technologies Used



\- Python

\- Qiskit

\- Qiskit Aer

\- NumPy

\- Pillow

\- Flask

\- HTML5

\- CSS3

\- JavaScript



\## System Workflow



Image Upload → RGB Preprocessing → Simulated Quantum Key Generation → XOR Encryption → Decryption → Image Recovery → Statistical Analysis



\## Installation and Execution



1\. Open a terminal inside the project directory.



2\. Create a virtual environment:



```bash

python -m venv .venv

```



3\. Activate the virtual environment on Windows:



```bash

.venv\\Scripts\\activate

```



4\. Install the required dependencies:



```bash

python -m pip install -r requirements.txt

```



5\. Start the Flask application:



```bash

python server.py

```



6\. Open the following address in a web browser:



http://127.0.0.1:5000



\## Experimental Results



| Metric | Observed Result |

|---|---:|

| Original Image Entropy | 7.6838 |

| Encrypted Image Entropy | 7.9941 |

| Image Recovery Accuracy | 100% |

| Mean Squared Error | 0 |



These results were obtained from a sample image experiment. Entropy values may vary depending on the input image.



\## Limitations



The project uses simulated quantum measurements through Qiskit Aer rather than physical quantum hardware. It is an educational prototype and is not intended for production-grade cryptographic security. Exact recovery refers to the processed RGB image.



\## Future Scope



\- Integration with physical quantum hardware

\- Exploration of quantum key distribution

\- Improved key management

\- Extended cryptographic security evaluation



\## Academic Details



\*\*Student:\*\* Harini Sri K B



\*\*Roll Number:\*\* 20262MCE0007



\*\*Programme:\*\* M.Tech – Computer Science and Engineering



\*\*Subject:\*\* Quantum Computing (CSE4506)



\*\*Guide:\*\* Nand Nandan



\*\*University:\*\* Presidency University, Bengaluru



\## Disclaimer



This project was developed for academic and educational purposes.

