
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator
import numpy as np


def create_quantum_circuit():
    circuit = QuantumCircuit(8, 8)

    # Apply Hadamard gates
    circuit.h(range(8))

    # Measure all qubits
    circuit.measure(range(8), range(8))

    return circuit


def generate_quantum_key(length):
    circuit = create_quantum_circuit()
    simulator = AerSimulator()

    result = simulator.run(
        circuit,
        shots=length,
        memory=True
    ).result()

    measurements = result.get_memory()

    key = np.array(
        [int(bits, 2) for bits in measurements],
        dtype=np.uint8
    )

    return key


if __name__ == "__main__":
    print("Quantum Circuit:")
    print(create_quantum_circuit().draw())

    key = generate_quantum_key(16)

    print("\nGenerated Quantum Key:")
    print(key)

    print("\nBinary Key:")
    print(" ".join(format(int(x), "08b") for x in key))
