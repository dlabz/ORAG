// @ts-check

import { OntologicalGraph } from '../ontology/graph.js';
import { RELATIONS } from '../ontology/schema.js';

/**
 * @fileoverview MLTMDllD Domain Ontology definition.
 * Encapsulates wave mechanics, distributed DSP, spatial sound modeling, and hardware nodes.
 * @module domain/mltmOntology
 */

/**
 * Creates or augments an OntologicalGraph with the formal MLTMDllD domain ontology.
 *
 * @param {OntologicalGraph} [existingGraph]
 * @returns {OntologicalGraph}
 */
export function createMltmDomainOntology(existingGraph) {
  const graph = existingGraph || new OntologicalGraph('MLTMDllD_Core_Ontology');

  // ==========================================
  // 1. UNITS & PHYSICAL QUANTITIES
  // ==========================================
  graph.addNode({
    id: 'unit:Hz',
    type: 'unit',
    label: 'Hertz',
    description: 'Unit of oscillatory frequency (cycles per second).',
    domain: 'Physics',
  });

  graph.addNode({
    id: 'unit:Radians',
    type: 'unit',
    label: 'Radians',
    description: 'Angular measurement of wave phase cycle.',
    domain: 'Physics',
  });

  graph.addNode({
    id: 'unit:Milliseconds',
    type: 'unit',
    label: 'Milliseconds',
    description: 'Time interval measurement for acoustic delay and phase lag.',
    domain: 'Physics',
  });

  graph.addNode({
    id: 'unit:NormalizedRatio',
    type: 'unit',
    label: 'Normalized Ratio',
    description: 'Dimensionless coefficient bounded typically between 0.0 and 1.0 or -1.0 and 1.0.',
    domain: 'Mathematics',
  });

  // ==========================================
  // 2. FUNDAMENTAL PHYSICS & GOVERNING AXIOMS
  // ==========================================
  graph.addNode({
    id: 'class:PhysicalPrinciple',
    type: 'class',
    label: 'Physical Principle',
    description: 'Governing law or theoretical formulation in wave propagation.',
    domain: 'Physics',
  });

  graph.addNode({
    id: 'principle:AcousticWaveEquation',
    type: 'class',
    label: 'Acoustic Wave Equation',
    description: 'Second-order partial differential equation describing mechanical wave propagation in an elastic medium: ∇²p - (1/c²)∂²p/∂t² = 0.',
    domain: 'WaveMechanics',
    axioms: [
      {
        id: 'axiom:wave_speed',
        statement: 'Wave speed c depends on adiabatic bulk modulus and medium density: c = √(K/ρ).',
        formula: 'c = sqrt(K / rho)',
      },
    ],
  });
  graph.addEdge({
    source: 'principle:AcousticWaveEquation',
    target: 'class:PhysicalPrinciple',
    relation: RELATIONS.IS_A,
  });

  // Axioms for MLTMDllD
  graph.addNode({
    id: 'axiom:StrictlyPositiveFrequency',
    type: 'axiom',
    label: 'Strictly Positive Frequency Constraint',
    description: 'Frequency parameters in real physical wave packets must be strictly non-zero and positive (f > 0).',
    domain: 'WaveMechanics',
    axioms: [
      {
        id: 'axiom:f_pos',
        statement: 'f > 0 Hz',
        formalRule: 'passiveSignal.frequency > 0 && activeSignal.frequency > 0',
      },
    ],
  });

  graph.addNode({
    id: 'axiom:PhaseCoherenceThreshold',
    type: 'axiom',
    label: 'Phase Coherence Condition',
    description: 'Two wave signals maintain coherence when the frequency ratio min(f1, f2) / max(f1, f2) exceeds 0.95.',
    domain: 'WaveMechanics',
    axioms: [
      {
        id: 'axiom:coherence_ratio',
        statement: 'isCoherent := (min(f1, f2) / max(f1, f2)) > 0.95',
        formula: 'freqRatio > 0.95',
      },
    ],
  });

  graph.addNode({
    id: 'axiom:BoundedCrossCorrelation',
    type: 'axiom',
    label: 'Bounded Cross-Correlation Metric',
    description: 'The normalized correlation coefficient between passive and active wave packets is strictly constrained to [-1.0, 1.0].',
    domain: 'WaveMechanics',
    axioms: [
      {
        id: 'axiom:coeff_bound',
        statement: '-1.0 <= correlationCoefficient <= 1.0',
      },
    ],
  });

  // ==========================================
  // 3. WAVE MECHANICS & SIGNAL ENTITIES
  // ==========================================
  graph.addNode({
    id: 'class:WaveEntity',
    type: 'class',
    label: 'Wave Entity',
    description: 'Abstract base class for all signal and wave energy structures.',
    domain: 'WaveMechanics',
  });

  graph.addNode({
    id: 'concept:WavePacket',
    type: 'class',
    label: 'Wave Packet',
    description: 'Discrete localized wave packet carrying frequency, amplitude, and phase attributes.',
    domain: 'WaveMechanics',
  });
  graph.addEdge({
    source: 'concept:WavePacket',
    target: 'class:WaveEntity',
    relation: RELATIONS.IS_A,
  });
  graph.addEdge({
    source: 'concept:WavePacket',
    target: 'principle:AcousticWaveEquation',
    relation: RELATIONS.GOVERNED_BY,
  });

  // Properties of WavePacket
  graph.addNode({
    id: 'prop:Frequency',
    type: 'property',
    label: 'Wave Frequency',
    description: 'Temporal oscillation frequency in Hertz.',
    domain: 'WaveMechanics',
  });
  graph.addEdge({
    source: 'prop:Frequency',
    target: 'concept:WavePacket',
    relation: RELATIONS.PART_OF,
  });
  graph.addEdge({
    source: 'prop:Frequency',
    target: 'unit:Hz',
    relation: RELATIONS.MEASURED_IN,
  });
  graph.addEdge({
    source: 'prop:Frequency',
    target: 'axiom:StrictlyPositiveFrequency',
    relation: RELATIONS.CONSTRAINS,
  });

  graph.addNode({
    id: 'prop:Amplitude',
    type: 'property',
    label: 'Wave Amplitude',
    description: 'Peak magnitude or pressure displacement of the wave.',
    domain: 'WaveMechanics',
  });
  graph.addEdge({
    source: 'prop:Amplitude',
    target: 'concept:WavePacket',
    relation: RELATIONS.PART_OF,
  });

  graph.addNode({
    id: 'prop:Phase',
    type: 'property',
    label: 'Wave Phase',
    description: 'Initial angular phase angle in radians.',
    domain: 'WaveMechanics',
  });
  graph.addEdge({
    source: 'prop:Phase',
    target: 'concept:WavePacket',
    relation: RELATIONS.PART_OF,
  });
  graph.addEdge({
    source: 'prop:Phase',
    target: 'unit:Radians',
    relation: RELATIONS.MEASURED_IN,
  });

  // Passive vs Active Wave Subclasses
  graph.addNode({
    id: 'concept:PassiveWave',
    type: 'class',
    label: 'Passive Wave Signal',
    description: 'Background or passively observed wave packet entering an acoustic or sensor boundary.',
    domain: 'WaveMechanics',
  });
  graph.addEdge({
    source: 'concept:PassiveWave',
    target: 'concept:WavePacket',
    relation: RELATIONS.IS_A,
  });

  graph.addNode({
    id: 'concept:ActiveWave',
    type: 'class',
    label: 'Active Wave Signal',
    description: 'Actively transmitted wave signal generated by local acoustic transducers.',
    domain: 'WaveMechanics',
  });
  graph.addEdge({
    source: 'concept:ActiveWave',
    target: 'concept:WavePacket',
    relation: RELATIONS.IS_A,
  });

  // Insulation & Boundary
  graph.addNode({
    id: 'concept:InsulationBarrier',
    type: 'class',
    label: 'Insulation Barrier',
    description: 'Physical material boundary imposing transmission loss and phase alteration on wave propagation.',
    domain: 'Acoustics',
  });

  graph.addNode({
    id: 'prop:InsulationFactor',
    type: 'property',
    label: 'Insulation Attenuation Factor',
    description: 'Multiplicative transmission coefficient scaling wave energy through an insulation barrier.',
    domain: 'Acoustics',
  });
  graph.addEdge({
    source: 'prop:InsulationFactor',
    target: 'concept:InsulationBarrier',
    relation: RELATIONS.PART_OF,
  });
  graph.addEdge({
    source: 'prop:InsulationFactor',
    target: 'unit:NormalizedRatio',
    relation: RELATIONS.MEASURED_IN,
  });

  // Correlation & Interaction
  graph.addNode({
    id: 'concept:CorrelationResult',
    type: 'class',
    label: 'Wave Correlation Result',
    description: 'Analytical metrics derived from cross-correlating passive and active wave packets.',
    domain: 'WaveMechanics',
  });
  graph.addEdge({
    source: 'concept:CorrelationResult',
    target: 'axiom:BoundedCrossCorrelation',
    relation: RELATIONS.CONSTRAINS,
  });
  graph.addEdge({
    source: 'concept:CorrelationResult',
    target: 'axiom:PhaseCoherenceThreshold',
    relation: RELATIONS.CONSTRAINS,
  });

  // ==========================================
  // 4. DISTRIBUTED DSP & SPATIAL ENGINE
  // ==========================================
  graph.addNode({
    id: 'class:DSPModule',
    type: 'class',
    label: 'Digital Signal Processing Module',
    description: 'Real-time numerical audio and acoustic computation unit.',
    domain: 'DSP',
  });

  graph.addNode({
    id: 'concept:GNARoomCorrection',
    type: 'class',
    label: 'GNA Distributed Room Correction',
    description: '12-in / 12-out distributed DSP architecture computing inverted room impulse responses (RIR).',
    domain: 'DSP',
  });
  graph.addEdge({
    source: 'concept:GNARoomCorrection',
    target: 'class:DSPModule',
    relation: RELATIONS.IS_A,
  });

  graph.addNode({
    id: 'concept:MIMODelaySmear',
    type: 'class',
    label: 'MIMO Frequency-Dependent Delay Smear',
    description: 'Multi-channel delay network dispersing acoustic reflections across frequency bins.',
    domain: 'DSP',
  });
  graph.addEdge({
    source: 'concept:MIMODelaySmear',
    target: 'class:DSPModule',
    relation: RELATIONS.IS_A,
  });

  graph.addNode({
    id: 'concept:FoleySpatialDesigner',
    type: 'class',
    label: 'Foley Spatial Designer',
    description: '3D acoustic positional engine computing binaural, ambisonic, and multi-speaker spatial panning.',
    domain: 'SpatialAudio',
  });
  graph.addEdge({
    source: 'concept:FoleySpatialDesigner',
    target: 'class:DSPModule',
    relation: RELATIONS.IS_A,
  });

  // ==========================================
  // 5. HARDWARE & MULTICAST SUB-LAN
  // ==========================================
  graph.addNode({
    id: 'class:HardwareNode',
    type: 'class',
    label: 'Hardware Execution Node',
    description: 'Physical micro-controller, single-board computer, or audio interface in the DllD ecosystem.',
    domain: 'Hardware',
  });

  graph.addNode({
    id: 'hw:ESP32C6',
    type: 'entity',
    label: 'ESP32-C6 Microcontroller',
    description: 'RISC-V 32-bit SoC with 2.4 GHz Wi-Fi 6, Bluetooth 5 (LE), and 802.15.4 for edge sensor/transducer telemetry.',
    domain: 'Hardware',
  });
  graph.addEdge({
    source: 'hw:ESP32C6',
    target: 'class:HardwareNode',
    relation: RELATIONS.IS_A,
  });

  graph.addNode({
    id: 'hw:OrangePi',
    type: 'entity',
    label: 'Orange Pi Host Node',
    description: 'ARM64 embedded Linux host running real-time audio stream routing, ALSA low-latency pipes, and UDP multicast.',
    domain: 'Hardware',
  });
  graph.addEdge({
    source: 'hw:OrangePi',
    target: 'class:HardwareNode',
    relation: RELATIONS.IS_A,
  });

  graph.addNode({
    id: 'hw:XONE96',
    type: 'entity',
    label: 'Allen & Heath XONE:96',
    description: 'Professional 6+2 channel analogue DJ/production mixer with dual 32-bit 96kHz USB audio cards.',
    domain: 'Hardware',
  });
  graph.addEdge({
    source: 'hw:XONE96',
    target: 'class:HardwareNode',
    relation: RELATIONS.IS_A,
  });

  graph.addNode({
    id: 'concept:MulticastBus',
    type: 'class',
    label: 'Multicast Sub-LAN Audio Bus',
    description: 'Low-latency UDP multicast stream distributing uncompressed PCM audio frames across local network nodes.',
    domain: 'Networking',
  });
  graph.addEdge({
    source: 'hw:OrangePi',
    target: 'concept:MulticastBus',
    relation: RELATIONS.DEPENDS_ON,
  });
  graph.addEdge({
    source: 'hw:ESP32C6',
    target: 'concept:MulticastBus',
    relation: RELATIONS.DEPENDS_ON,
  });

  return graph;
}
