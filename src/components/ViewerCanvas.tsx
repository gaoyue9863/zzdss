import { Canvas, useThree } from '@react-three/fiber'
import { ContactShadows, OrbitControls } from '@react-three/drei'
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { PCFShadowMap, Vector3 } from 'three'
import type { LoadSuccess } from '../lib/types'
import { ModelMeshes } from './ModelMeshes'

type Props = {
  model: LoadSuccess | null
  fitToken: number
}

function fitDistance(size: number) {
  return Math.max(size * 2.2, 1.5)
}

function CameraRig({ fitSize }: { fitSize: number }) {
  const camera = useThree((s) => s.camera)

  useEffect(() => {
    const distance = fitDistance(fitSize)
    // Real CAD STEP parts are often thousands of mm; keep them inside the frustum.
    camera.near = Math.max(distance / 1000, 0.01)
    camera.far = Math.max(distance * 100, fitSize * 200, 10_000)
    camera.updateProjectionMatrix()
  }, [camera, fitSize])

  return null
}

function SceneContent({ model, fitToken }: Props) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null)
  const [fitSize, setFitSize] = useState(2)

  const applyCamera = useCallback((size: number) => {
    const controls = controlsRef.current
    if (!controls) return
    const distance = fitDistance(size)
    controls.object.near = Math.max(distance / 1000, 0.01)
    controls.object.far = Math.max(distance * 100, size * 200, 10_000)
    controls.object.updateProjectionMatrix()
    controls.object.position.set(distance * 0.85, distance * 0.55, distance)
    controls.target.set(0, 0, 0)
    controls.minDistance = Math.max(size * 0.05, 0.01)
    controls.maxDistance = Math.max(size * 50, distance * 10)
    controls.update()
  }, [])

  const onBoundsReady = useCallback(
    (size: number) => {
      setFitSize(size)
      applyCamera(size)
    },
    [applyCamera],
  )

  useEffect(() => {
    if (!model || fitToken === 0) return
    applyCamera(fitSize)
  }, [fitToken, fitSize, model, applyCamera])

  const gridSize = useMemo(() => Math.max(fitSize * 4, 4), [fitSize])
  const lightScale = Math.max(fitSize, 1)

  return (
    <>
      <color attach="background" args={['#12161c']} />
      <CameraRig fitSize={fitSize} />
      {/* Local lights only — avoid CDN HDR Environment presets that crash offline. */}
      <ambientLight intensity={0.35} color="#dce6f0" />
      <hemisphereLight intensity={0.7} color="#e8eef5" groundColor="#1a1f26" />
      <directionalLight
        castShadow
        position={[lightScale * 2, lightScale * 3.2, lightScale * 1.4]}
        intensity={1.45}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-far={lightScale * 20}
        shadow-camera-left={-lightScale * 4}
        shadow-camera-right={lightScale * 4}
        shadow-camera-top={lightScale * 4}
        shadow-camera-bottom={-lightScale * 4}
      />
      <directionalLight
        position={[-lightScale * 1.6, lightScale, -lightScale * 1.2]}
        intensity={0.45}
        color="#9eb6c9"
      />
      <directionalLight
        position={[0, lightScale * 0.4, lightScale * 2.2]}
        intensity={0.25}
        color="#fff2df"
      />

      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -fitSize * 0.51, 0]}
        receiveShadow
      >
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
        opacity={0.28}
        scale={gridSize}
        blur={2.2}
        far={fitSize * 3}
      />

      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.08}
        minDistance={Math.max(fitSize * 0.05, 0.01)}
        maxDistance={Math.max(fitSize * 50, 20)}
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
      camera={{ position: [3.2, 2.2, 4.2], fov: 42, near: 0.01, far: 100_000 }}
      gl={{
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      }}
      onCreated={({ gl }) => {
        // three r17x removed PCFSoftShadowMap; force the supported type.
        gl.shadowMap.type = PCFShadowMap
      }}
    >
      <SceneContent model={model} fitToken={fitToken} />
    </Canvas>
  )
}
