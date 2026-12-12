from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator
import numpy as np


def create_quantum_circuit():
    circuit = QuantumCircuit(8, 8)

    circuit.h(range(8))
    circuit.measure(range(8), range(8))

    return circuit


def generate_quantum_key(length):
    circuit = create_quantum_circuit()

    simulator = AerSimulator(
        max_parallel_threads=1,
        max_parallel_experiments=1,
        max_parallel_shots=1
    )

    key = np.empty(length, dtype=np.uint8)
    batch_size = 8192

    for start in range(0, length, batch_size):

        count = min(batch_size, length - start)

        result = simulator.run(
            circuit,
            shots=count,
            memory=True
        ).result()

        measurements = result.get_memory()

        key[start:start + count] = np.array(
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