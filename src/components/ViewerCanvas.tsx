import { Canvas } from '@react-three/fiber'
import {
  ContactShadows,
  Environment,
  OrbitControls,
} from '@react-three/drei'
import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { Vector3 } from 'three'
import type { LoadSuccess } from '../lib/types'
import { ModelMeshes } from './ModelMeshes'

type Props = {
  model: LoadSuccess | null
  fitToken: number
}

function SceneContent({ model, fitToken }: Props) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null)
  const [fitSize, setFitSize] = useState(2)

  const onBoundsReady = useCallback((size: number) => {
    setFitSize(size)
    const controls = controlsRef.current
    if (!controls) return
    const distance = Math.max(size * 2.2, 1.5)
    controls.object.position.set(distance * 0.85, distance * 0.55, distance)
    controls.target.set(0, 0, 0)
    controls.update()
  }, [])

  useEffect(() => {
    if (!model || fitToken === 0) return
    const controls = controlsRef.current
    if (!controls) return
    const distance = Math.max(fitSize * 2.2, 1.5)
    controls.object.position.set(distance * 0.85, distance * 0.55, distance)
    controls.target.set(0, 0, 0)
    controls.update()
  }, [fitToken, fitSize, model])

  const gridSize = useMemo(() => Math.max(fitSize * 4, 4), [fitSize])

  return (
    <>
      <color attach="background" args={['#12161c']} />
      <hemisphereLight intensity={0.55} color="#e8eef5" groundColor="#1a1f26" />
      <directionalLight
        castShadow
        position={[6, 10, 4]}
        intensity={1.35}
        shadow-mapSize={[1024, 1024]}
      />
      <directionalLight position={[-5, 3, -4]} intensity={0.35} color="#9eb6c9" />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -fitSize * 0.51, 0]} receiveShadow>
        <circleGeometry args={[gridSize * 0.55, 64]} />
        <meshStandardMaterial color="#1a212b" roughness={0.95} metalness={0.05} />
      </mesh>

      <gridHelper
        args={[gridSize, 24, '#3a4654', '#24303c']}
        position={[0, -fitSize * 0.5, 0]}
      />

      {model ? (
        <ModelMeshes model={model} onBoundsReady={onBoundsReady} />
      ) : null}

      <ContactShadows
        position={[0, -fitSize * 0.5 + 0.01, 0]}
        opacity={0.35}
        scale={gridSize}
        blur={2.4}
        far={fitSize * 3}
      />

      <Suspense fallback={null}>
        <Environment preset="warehouse" environmentIntensity={0.35} />
      </Suspense>

      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.08}
        minDistance={0.2}
        maxDistance={fitSize * 20}
        target={new Vector3(0, 0, 0)}
      />
    </>
  )
}

export function ViewerCanvas({ model, fitToken }: Props) {
  return (
    <Canvas
      className="viewer-canvas"
      shadows
      dpr={[1, 2]}
      camera={{ position: [3.2, 2.2, 4.2], fov: 42, near: 0.01, far: 5000 }}
      gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
    >
      <SceneContent model={model} fitToken={fitToken} />
    </Canvas>
  )
}
