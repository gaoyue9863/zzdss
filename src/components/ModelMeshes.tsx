import { useLayoutEffect, useMemo, useRef } from 'react'
import { Box3, Group, Vector3 } from 'three'
import type { LoadSuccess } from '../lib/types'

const DEFAULT_COLOR = '#d7dee6'

type Props = {
  model: LoadSuccess
  onBoundsReady: (size: number, center: Vector3) => void
}

export function ModelMeshes({ model, onBoundsReady }: Props) {
  const groupRef = useRef<Group>(null)

  const meshes = useMemo(() => model.meshes, [model])

  useLayoutEffect(() => {
    const group = groupRef.current
    if (!group) return

    // Reset before measuring so StrictMode double-invoke stays correct.
    group.position.set(0, 0, 0)

    const box = new Box3().setFromObject(group)
    if (box.isEmpty()) return

    const center = new Vector3()
    const size = new Vector3()
    box.getCenter(center)
    box.getSize(size)
    const maxDim = Math.max(size.x, size.y, size.z) || 1

    // Center the model at origin for stable orbit controls.
    group.position.copy(center).multiplyScalar(-1)
    onBoundsReady(maxDim, center)
  }, [meshes, onBoundsReady])

  return (
    <group ref={groupRef}>
      {meshes.map((mesh) => (
        <mesh key={mesh.id} geometry={mesh.geometry} castShadow receiveShadow>
          <meshStandardMaterial
            color={mesh.color ?? DEFAULT_COLOR}
            metalness={0.18}
            roughness={0.42}
            flatShading={false}
          />
        </mesh>
      ))}
    </group>
  )
}
