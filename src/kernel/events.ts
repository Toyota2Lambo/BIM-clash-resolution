import type {
  ProjectId,
  ModelId,
  ClashId,
  ClashRuleId,
  ViewpointId,
  SelectionSetId,
  UserId,
  FederatedId,
} from './ids'
import type { ClashStatus, ClashSeverity } from './types'

// ─── Event definitions ────────────────────────────────────────────────────────
// Every cross-module side-effect is expressed as a typed AppEvent.
// Modules emit; other modules subscribe. Nothing imports directly across feature boundaries.

export type AppEvent =
  // Project
  | { type: 'project:opened';  projectId: ProjectId; name: string }
  | { type: 'project:closed' }
  | { type: 'project:saved' }

  // Models
  | { type: 'model:added';              modelId: ModelId; name: string }
  | { type: 'model:removed';            modelId: ModelId }
  | { type: 'model:visibility-changed'; modelId: ModelId; visible: boolean }
  | { type: 'model:load-started';       modelId: ModelId }
  | { type: 'model:load-completed';     modelId: ModelId; elementCount: number }
  | { type: 'model:load-failed';        modelId: ModelId; error: string }

  // Scene
  | { type: 'scene:ready' }
  | { type: 'scene:cleared' }

  // Selection
  | { type: 'selection:changed'; federatedIds: FederatedId[] }
  | { type: 'selection:cleared' }

  // Clash
  | { type: 'clash:run-started';         ruleId: ClashRuleId | null }
  | { type: 'clash:run-completed';       count: number; severity: ClashSeverity[] }
  | { type: 'clash:run-failed';          error: string }
  | { type: 'clash:status-changed';      clashId: ClashId; status: ClashStatus }
  | { type: 'clash:selected';            clashId: ClashId | null }
  | { type: 'clash:cleared' }

  // Viewpoints
  | { type: 'viewpoint:saved';           viewpointId: ViewpointId }
  | { type: 'viewpoint:activated';       viewpointId: ViewpointId }
  | { type: 'viewpoint:deleted';         viewpointId: ViewpointId }

  // Selection sets
  | { type: 'selection-set:created';     setId: SelectionSetId }
  | { type: 'selection-set:deleted';     setId: SelectionSetId }
  | { type: 'selection-set:applied';     setId: SelectionSetId }

  // Identity
  | { type: 'user:switched';             userId: UserId }

  // Audit (internal — audit module subscribes to all events)
  | { type: 'audit:flush' }

// ─── Event Bus ────────────────────────────────────────────────────────────────

type Handler<E extends AppEvent> = (event: E) => void

class EventBus {
  private handlers = new Map<string, Set<Handler<AppEvent>>>()

  on<T extends AppEvent['type']>(
    type: T,
    handler: Handler<Extract<AppEvent, { type: T }>>
  ): () => void {
    if (!this.handlers.has(type)) this.handlers.set(type, new Set())
    const set = this.handlers.get(type)!
    set.add(handler as Handler<AppEvent>)
    return () => set.delete(handler as Handler<AppEvent>)
  }

  emit<E extends AppEvent>(event: E): void {
    this.handlers.get(event.type)?.forEach((h) => h(event as AppEvent))
  }

  off(type: AppEvent['type']): void {
    this.handlers.delete(type)
  }

  clear(): void {
    this.handlers.clear()
  }
}

export const appEvents = new EventBus()
