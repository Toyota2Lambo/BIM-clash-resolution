import type {
  ModelId,
  ElementId,
  FederatedId,
  ClashId,
  ClashRuleId,
  ClashGroupId,
  ViewpointId,
  MarkupId,
  SelectionSetId,
  ScheduleTaskId,
  UserId,
} from './ids'

// ─── Primitives ──────────────────────────────────────────────────────────────

export type Vec3 = readonly [number, number, number]
export type Quaternion = readonly [number, number, number, number]

export interface BBox {
  min: Vec3
  max: Vec3
}

export interface Transform {
  position: Vec3
  rotation: Quaternion
  scale: Vec3
}

// ─── Domain enums ─────────────────────────────────────────────────────────────

export type Discipline =
  | 'architectural'
  | 'structural'
  | 'mechanical'
  | 'electrical'
  | 'plumbing'
  | 'civil'
  | 'coordination'
  | 'other'

export type SupportedFormat = 'ifc' | 'rvt' | 'dwg' | 'nwd' | 'gltf' | 'obj'

export type UserRole = 'owner' | 'coordinator' | 'reviewer' | 'viewer'

// ─── Model ────────────────────────────────────────────────────────────────────

export interface BimModel {
  id: ModelId
  name: string
  filePath: string
  format: SupportedFormat
  discipline: Discipline
  color: string
  visible: boolean
  elementCount: number
  createdAt: number
}

// ─── Element ──────────────────────────────────────────────────────────────────

export interface BimElement {
  id: ElementId
  federatedId: FederatedId
  modelId: ModelId
  globalId: string        // IFC GlobalId or equivalent
  name: string
  type: string            // IfcWall, IfcBeam, IfcDuctSegment, etc.
  discipline: Discipline
  bbox: BBox
  properties: Record<string, unknown>
}

// ─── Clash ────────────────────────────────────────────────────────────────────

export type ClashStatus   = 'new' | 'active' | 'reviewed' | 'approved' | 'resolved'
export type ClashSeverity = 'hard' | 'soft' | 'duplicate'

export interface ClashPoint {
  position: Vec3
  penetrationDepth?: number
}

export interface Clash {
  id: ClashId
  ruleId: ClashRuleId | null
  groupId: ClashGroupId | null
  elementA: FederatedId
  elementB: FederatedId
  point: ClashPoint
  severity: ClashSeverity
  status: ClashStatus
  assignedTo: UserId | null
  description: string
  createdAt: number
  updatedAt: number
}

export interface ClashRule {
  id: ClashRuleId
  name: string
  modelA: ModelId
  modelB: ModelId
  type: ClashSeverity
  tolerance: number       // metres — clearance for soft clashes
  enabled: boolean
}

export interface ClashGroup {
  id: ClashGroupId
  name: string
  clashIds: ClashId[]
}

// ─── Viewpoint ────────────────────────────────────────────────────────────────

export interface Camera {
  position: Vec3
  target: Vec3
  up: Vec3
  fov: number
}

export interface SectionPlane {
  normal: Vec3
  constant: number
}

export interface Viewpoint {
  id: ViewpointId
  name: string
  camera: Camera
  sectionPlanes: SectionPlane[]
  markupIds: MarkupId[]
  linkedClashId: ClashId | null
  thumbnail: string | null   // base64 PNG
  createdAt: number
}

// ─── Markup ───────────────────────────────────────────────────────────────────

export type MarkupShape = 'arrow' | 'circle' | 'rectangle' | 'freehand' | 'text'

export interface Markup {
  id: MarkupId
  viewpointId: ViewpointId
  shape: MarkupShape
  color: string
  data: Record<string, unknown>  // shape-specific geometry
  label: string
  createdBy: UserId
  createdAt: number
}

// ─── Selection Set ────────────────────────────────────────────────────────────

export type QueryOperator = 'eq' | 'neq' | 'contains' | 'gt' | 'lt'

export interface PropertyQuery {
  property: string
  operator: QueryOperator
  value: unknown
}

export interface SelectionSet {
  id: SelectionSetId
  name: string
  query: PropertyQuery[]
  explicitIds: FederatedId[]   // manually pinned elements
  color: string | null
  createdAt: number
}

// ─── 4D Schedule ──────────────────────────────────────────────────────────────

export type TaskStatus = 'planned' | 'in-progress' | 'complete' | 'delayed'

export interface ScheduleTask {
  id: ScheduleTaskId
  name: string
  startDate: number   // unix ms
  endDate: number
  elementIds: FederatedId[]
  status: TaskStatus
  color: string | null
}

// ─── Identity ─────────────────────────────────────────────────────────────────

export interface LocalUser {
  id: UserId
  name: string
  email: string
  role: UserRole
  avatarColor: string
  createdAt: number
}

// ─── Project ──────────────────────────────────────────────────────────────────

export interface Project {
  id: string
  name: string
  description: string
  dbPath: string      // absolute path to .cdp SQLite file
  createdAt: number
  updatedAt: number
  lastOpenedAt: number
}
