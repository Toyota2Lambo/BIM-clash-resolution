import type { IpcMain } from 'electron'

export interface ClashElement {
  modelId: string
  elementId: number
  name: string
  boundingBox: { min: [number, number, number]; max: [number, number, number] }
  geometry?: Float32Array
}

export interface ClashResult {
  id: string
  elementA: ClashElement
  elementB: ClashElement
  point: [number, number, number]
  severity: 'hard' | 'soft'
  status: 'new' | 'active' | 'reviewed' | 'approved'
}

function aabbOverlap(
  minA: [number, number, number], maxA: [number, number, number],
  minB: [number, number, number], maxB: [number, number, number],
): boolean {
  return (
    minA[0] <= maxB[0] && maxA[0] >= minB[0] &&
    minA[1] <= maxB[1] && maxA[1] >= minB[1] &&
    minA[2] <= maxB[2] && maxA[2] >= minB[2]
  )
}

function clashMidpoint(
  minA: [number, number, number], maxA: [number, number, number],
  minB: [number, number, number], maxB: [number, number, number],
): [number, number, number] {
  const overlapMin: [number, number, number] = [
    Math.max(minA[0], minB[0]),
    Math.max(minA[1], minB[1]),
    Math.max(minA[2], minB[2]),
  ]
  const overlapMax: [number, number, number] = [
    Math.min(maxA[0], maxB[0]),
    Math.min(maxA[1], maxB[1]),
    Math.min(maxA[2], maxB[2]),
  ]
  return [
    (overlapMin[0] + overlapMax[0]) / 2,
    (overlapMin[1] + overlapMax[1]) / 2,
    (overlapMin[2] + overlapMax[2]) / 2,
  ]
}

export function registerClashEngine(ipcMain: IpcMain) {
  ipcMain.handle('clash:run', async (_event, payload: { modelA: ClashElement[]; modelB: ClashElement[] }) => {
    const { modelA, modelB } = payload
    const clashes: ClashResult[] = []
    let id = 0

    for (const elemA of modelA) {
      for (const elemB of modelB) {
        const { min: minA, max: maxA } = elemA.boundingBox
        const { min: minB, max: maxB } = elemB.boundingBox

        if (aabbOverlap(minA, maxA, minB, maxB)) {
          clashes.push({
            id: `clash-${++id}`,
            elementA: elemA,
            elementB: elemB,
            point: clashMidpoint(minA, maxA, minB, maxB),
            severity: 'hard',
            status: 'new',
          })
        }
      }
    }

    return clashes
  })
}
