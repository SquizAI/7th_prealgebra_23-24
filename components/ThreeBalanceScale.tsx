import React, { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Box, Cylinder, Text, OrbitControls, ContactShadows, Float } from '@react-three/drei';
import * as THREE from 'three';
import { InequalityState } from '../types';

// Augment JSX namespace removed to fix conflict with React.JSX.IntrinsicElements

interface BalanceProps {
  state: InequalityState;
  primaryColor: string;
}

// Represents the variable 'x' (e.g., a crate)
const VariableBox: React.FC<{ position: [number, number, number], label: string, color: string }> = ({ position, label, color }) => (
  <Float speed={2} rotationIntensity={0.2} floatIntensity={0.1}>
    <group position={position}>
        <Box args={[1.2, 1.2, 1.2]}>
            <meshStandardMaterial color={color} metalness={0.1} roughness={0.8} />
        </Box>
        {/* Crate border details */}
        <Box args={[1.25, 1.25, 1.25]} position={[0,0,0]}>
             <meshStandardMaterial wireframe color="white" opacity={0.3} transparent />
        </Box>
        <Text position={[0, 0, 0.61]} fontSize={0.6} color="white" fontWeight="bold">
            {label}
        </Text>
    </group>
  </Float>
);

// Represents a constant number (e.g., a weight)
const ConstantWeight: React.FC<{ position: [number, number, number], value: number, color: string }> = ({ position, value, color }) => {
  const height = Math.min(2, Math.max(0.5, Math.abs(value) * 0.1));
  const radius = 0.8;
  
  return (
    <group position={[position[0], position[1] + height/2, position[2]]}>
        <Cylinder args={[radius, radius, height, 32]}>
            <meshStandardMaterial color={value >= 0 ? "#94a3b8" : "#ef4444"} metalness={0.6} roughness={0.2} />
        </Cylinder>
        <Text position={[0, 0, radius + 0.05]} fontSize={0.5} color="white" fontWeight="bold" outlineWidth={0.05} outlineColor="black">
            {value}
        </Text>
    </group>
  );
};

const ScaleModel: React.FC<{ state: InequalityState; tilt: number; color: string }> = ({ state, tilt, color }) => {
  const beamRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (beamRef.current) {
      beamRef.current.rotation.z = THREE.MathUtils.lerp(beamRef.current.rotation.z, tilt, delta * 3);
    }
  });

  const colorHex = color === 'indigo' ? '#4f46e5' : color === 'orange' ? '#f97316' : color === 'emerald' ? '#10b981' : '#3b82f6';
  
  const isNegativeVar = state.a < 0;
  const variableColor = isNegativeVar ? '#dc2626' : colorHex; 

  const variableCount = Math.abs(state.a);
  const showIndividualVariables = variableCount <= 4;

  const lhsItems = useMemo(() => {
    const items = [];
    if (showIndividualVariables) {
        for (let i = 0; i < variableCount; i++) {
            const xOffset = (i % 2) * 1.4 - 0.7;
            const zOffset = Math.floor(i / 2) * 1.4 - 0.5;
            items.push(
                <VariableBox 
                    key={`var-${i}`} 
                    position={[xOffset, 0.8, zOffset]} 
                    label={isNegativeVar ? `-${state.variable}` : state.variable} 
                    color={variableColor} 
                />
            );
        }
    } else {
        items.push(
            <VariableBox 
                key="var-group" 
                position={[0, 1, 0]} 
                label={`${state.a}${state.variable}`} 
                color={variableColor} 
            />
        );
    }

    if (state.b !== 0) {
        items.push(
            <ConstantWeight 
                key="const-b" 
                position={[1.5, 0, 1]} 
                value={state.b} 
                color="#cbd5e1" 
            />
        );
    }
    return items;
  }, [state.a, state.b, state.variable, variableCount, showIndividualVariables, variableColor, isNegativeVar]);

  return (
    <group>
        {/* Base */}
        <Cylinder args={[0.5, 2, 3, 8]} position={[0, -1.5, 0]}>
            <meshStandardMaterial color="#1e293b" />
        </Cylinder>

        {/* Pivoting Beam */}
        <group ref={beamRef}>
            <Box args={[12, 0.4, 0.8]} position={[0, 0, 0]}>
                <meshStandardMaterial color="#475569" />
            </Box>

            <group position={[-5, 0, 0]}>
                <Cylinder args={[0.05, 0.05, 3]} position={[0, -1.5, 0]}>
                     <meshStandardMaterial color="#94a3b8" />
                </Cylinder>
                <Cylinder args={[3.5, 3.5, 0.2, 32]} position={[0, -3, 0]}>
                    <meshStandardMaterial color="#334155" transparent opacity={0.8} />
                </Cylinder>
                <group position={[0, -2.9, 0]}>
                    {lhsItems}
                </group>
            </group>

            <group position={[5, 0, 0]}>
                 <Cylinder args={[0.05, 0.05, 3]} position={[0, -1.5, 0]}>
                     <meshStandardMaterial color="#94a3b8" />
                </Cylinder>
                 <Cylinder args={[3.5, 3.5, 0.2, 32]} position={[0, -3, 0]}>
                    <meshStandardMaterial color="#334155" transparent opacity={0.8} />
                 </Cylinder>
                 <group position={[0, -2.9, 0]}>
                     <ConstantWeight position={[0, 0, 0]} value={state.c} color="#cbd5e1" />
                 </group>
            </group>
        </group>
    </group>
  );
};

export const ThreeBalanceScale: React.FC<BalanceProps> = ({ state, primaryColor }) => {
  let tilt = 0;
  if (state.operator === '<') tilt = -0.2;
  if (state.operator === '>') tilt = 0.2;
  if (state.operator === '<=') tilt = -0.1;
  if (state.operator === '>=') tilt = 0.1;

  return (
    <div className="w-full h-full absolute inset-0">
      <Canvas shadows camera={{ position: [0, 2, 16], fov: 35 }}>
        <ambientLight intensity={0.7} />
        <spotLight position={[10, 10, 10]} angle={0.15} penumbra={1} intensity={1} castShadow />
        <pointLight position={[-10, -10, -10]} intensity={0.5} />

        <ScaleModel state={state} tilt={tilt} color={primaryColor} />
        
        <ContactShadows position={[0, -4.5, 0]} opacity={0.4} scale={20} blur={2} far={4.5} />
        <OrbitControls 
            enableZoom={false} 
            maxPolarAngle={Math.PI / 2} 
            minPolarAngle={Math.PI / 3} 
        />
      </Canvas>
    </div>
  );
};