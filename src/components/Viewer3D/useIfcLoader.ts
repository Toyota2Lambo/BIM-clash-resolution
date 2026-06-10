import { useCallback } from 'react'
import * as THREE from 'three'
import * as WebIFC from 'web-ifc'
import { useModelStore } from '@/store/modelStore'
import type { ElementEntry } from '@/store/modelStore'

const ifcApi = new WebIFC.IfcAPI()
let ifcApiReady = false

async function ensureIfcApi() {
  if (ifcApiReady) return
  ifcApi.SetWasmPath('/wasm/')
  await ifcApi.Init()
  ifcApiReady = true
}

function mat4FromFlat(t: number[]): THREE.Matrix4 {
  return new THREE.Matrix4().set(
    t[0], t[4], t[8],  t[12],
    t[1], t[5], t[9],  t[13],
    t[2], t[6], t[10], t[14],
    t[3], t[7], t[11], t[15],
  )
}

export function useIfcLoader(scene: THREE.Scene | null) {
  const { addModel, updateModelObject, setModelElements } = useModelStore()

  const loadIfc = useCallback(
    async (filePath: string, arrayBuffer: ArrayBuffer) => {
      if (!scene) return

      await ensureIfcApi()

      const data = new Uint8Array(arrayBuffer)
      const modelID = ifcApi.OpenModel(data)

      const id = `model-${Date.now()}`
      const name = filePath.split(/[\\/]/).pop() ?? filePath

      addModel({
        id,
        name,
        filePath,
        color: '#4fc3f7',
        visible: true,
        object3D: null,
        elements: [],
      })

      const group = new THREE.Group()
      group.name = id

      const flatMeshes = ifcApi.LoadAllGeometry(modelID)
      const elements: ElementEntry[] = []

      for (let i = 0; i < flatMeshes.size(); i++) {
        const flatMesh = flatMeshes.get(i)
        const meshGroup = new THREE.Group()
        meshGroup.userData.expressID = flatMesh.expressID
        meshGroup.userData.modelId = id

        for (let j = 0; j < flatMesh.geometries.size(); j++) {
          const placed = flatMesh.geometries.get(j)
          const ifcGeom = ifcApi.GetGeometry(modelID, placed.geometryExpressID)

          const vertexData = ifcApi.GetVertexArray(
            ifcGeom.GetVertexData(),
            ifcGeom.GetVertexDataSize(),
          )
          const indexData = ifcApi.GetIndexArray(
            ifcGeom.GetIndexData(),
            ifcGeom.GetIndexDataSize(),
          )

          const posCount = (vertexData.length / 6) * 3
          const positions = new Float32Array(posCount)
          const normals = new Float32Array(posCount)

          for (let k = 0; k < vertexData.length; k += 6) {
            const base = (k / 6) * 3
            positions[base]     = vertexData[k]
            positions[base + 1] = vertexData[k + 1]
            positions[base + 2] = vertexData[k + 2]
            normals[base]       = vertexData[k + 3]
            normals[base + 1]   = vertexData[k + 4]
            normals[base + 2]   = vertexData[k + 5]
          }

          const geom = new THREE.BufferGeometry()
          geom.setAttribute('position', new THREE.BufferAttribute(positions, 3))
          geom.setAttribute('normal', new THREE.BufferAttribute(normals, 3))
          geom.setIndex(new THREE.BufferAttribute(indexData, 1))

          const { color } = placed
          const mat = new THREE.MeshLambertMaterial({
            color: new THREE.Color(color.x, color.y, color.z),
            opacity: color.w,
            transparent: color.w < 1,
            side: THREE.DoubleSide,
          })

          const mesh = new THREE.Mesh(geom, mat)
          mesh.matrix = mat4FromFlat(placed.flatTransformation)
          mesh.matrixAutoUpdate = false

          meshGroup.add(mesh)
          ifcGeom.delete()
        }

        group.add(meshGroup)

        // Compute bounding box for clash detection
        const bb = new THREE.Box3().setFromObject(meshGroup)
        elements.push({
          id: flatMesh.expressID,
          name: `Element ${flatMesh.expressID}`,
          type: 'IfcElement',
          modelId: id,
          boundingBox: bb,
          visible: true,
        })

        flatMesh.delete()
      }

      ifcApi.CloseModel(modelID)
      scene.add(group)
      updateModelObject(id, group)
      setModelElements(id, elements)

      return id
    },
    [scene, addModel, updateModelObject, setModelElements],
  )

  return { loadIfc }
}
