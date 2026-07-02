// Branded ID types — every domain entity has a distinct opaque ID type.
// This prevents accidental mixing of IDs across domains at compile time.

export type ProjectId        = string & { readonly _brand: 'ProjectId' }
export type ModelId          = string & { readonly _brand: 'ModelId' }
export type ElementId        = number & { readonly _brand: 'ElementId' }
export type FederatedId      = string & { readonly _brand: 'FederatedId' }
export type ClashId          = string & { readonly _brand: 'ClashId' }
export type ClashRuleId      = string & { readonly _brand: 'ClashRuleId' }
export type ClashGroupId     = string & { readonly _brand: 'ClashGroupId' }
export type ViewpointId      = string & { readonly _brand: 'ViewpointId' }
export type MarkupId         = string & { readonly _brand: 'MarkupId' }
export type SelectionSetId   = string & { readonly _brand: 'SelectionSetId' }
export type ScheduleTaskId   = string & { readonly _brand: 'ScheduleTaskId' }
export type UserId           = string & { readonly _brand: 'UserId' }
export type AuditEventId     = string & { readonly _brand: 'AuditEventId' }

function uuid(): string {
  return crypto.randomUUID()
}

export const createId = {
  project:      (): ProjectId      => uuid() as ProjectId,
  model:        (): ModelId        => uuid() as ModelId,
  clash:        (): ClashId        => uuid() as ClashId,
  clashRule:    (): ClashRuleId    => uuid() as ClashRuleId,
  clashGroup:   (): ClashGroupId   => uuid() as ClashGroupId,
  viewpoint:    (): ViewpointId    => uuid() as ViewpointId,
  markup:       (): MarkupId       => uuid() as MarkupId,
  selectionSet: (): SelectionSetId => uuid() as SelectionSetId,
  scheduleTask: (): ScheduleTaskId => uuid() as ScheduleTaskId,
  user:         (): UserId         => uuid() as UserId,
  auditEvent:   (): AuditEventId   => uuid() as AuditEventId,

  // FederatedId is deterministic — model + local element scoped together
  federated: (modelId: ModelId, elementId: ElementId): FederatedId =>
    `${modelId}::${elementId}` as FederatedId,
}

export function parseFederatedId(id: FederatedId): { modelId: ModelId; elementId: ElementId } {
  const sep = id.lastIndexOf('::')
  return {
    modelId:   id.slice(0, sep) as ModelId,
    elementId: Number(id.slice(sep + 2)) as ElementId,
  }
}
