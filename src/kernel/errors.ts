// All domain errors carry a machine-readable `code` so callers can branch
// on error type without string matching.

export class DomainError extends Error {
  readonly code: string

  constructor(message: string, code: string) {
    super(message)
    this.name = 'DomainError'
    this.code = code
  }
}

// ─── Project ──────────────────────────────────────────────────────────────────

export class ProjectNotOpenError extends DomainError {
  constructor() {
    super('No project is currently open', 'PROJECT_NOT_OPEN')
  }
}

export class ProjectNotFoundError extends DomainError {
  constructor(id: string) {
    super(`Project not found: ${id}`, 'PROJECT_NOT_FOUND')
  }
}

export class ProjectSaveError extends DomainError {
  constructor(reason: string) {
    super(`Failed to save project: ${reason}`, 'PROJECT_SAVE_ERROR')
  }
}

// ─── Model ────────────────────────────────────────────────────────────────────

export class ModelNotFoundError extends DomainError {
  constructor(id: string) {
    super(`Model not found: ${id}`, 'MODEL_NOT_FOUND')
  }
}

export class ModelLoadError extends DomainError {
  constructor(name: string, reason: string) {
    super(`Failed to load model "${name}": ${reason}`, 'MODEL_LOAD_ERROR')
  }
}

export class UnsupportedFormatError extends DomainError {
  constructor(ext: string) {
    super(`Unsupported file format: .${ext}`, 'UNSUPPORTED_FORMAT')
  }
}

export class ConversionError extends DomainError {
  constructor(name: string, reason: string) {
    super(`Conversion failed for "${name}": ${reason}`, 'CONVERSION_ERROR')
  }
}

// ─── Clash ────────────────────────────────────────────────────────────────────

export class ClashNotFoundError extends DomainError {
  constructor(id: string) {
    super(`Clash not found: ${id}`, 'CLASH_NOT_FOUND')
  }
}

export class ClashEngineError extends DomainError {
  constructor(reason: string) {
    super(`Clash engine error: ${reason}`, 'CLASH_ENGINE_ERROR')
  }
}

export class InsufficientModelsError extends DomainError {
  constructor() {
    super('At least two models are required to run clash detection', 'INSUFFICIENT_MODELS')
  }
}

// ─── Viewpoint ────────────────────────────────────────────────────────────────

export class ViewpointNotFoundError extends DomainError {
  constructor(id: string) {
    super(`Viewpoint not found: ${id}`, 'VIEWPOINT_NOT_FOUND')
  }
}

// ─── Identity ─────────────────────────────────────────────────────────────────

export class UserNotFoundError extends DomainError {
  constructor(id: string) {
    super(`User not found: ${id}`, 'USER_NOT_FOUND')
  }
}

export class PermissionDeniedError extends DomainError {
  constructor(action: string) {
    super(`Permission denied: ${action}`, 'PERMISSION_DENIED')
  }
}

// ─── Storage ──────────────────────────────────────────────────────────────────

export class FileNotFoundError extends DomainError {
  constructor(path: string) {
    super(`File not found: ${path}`, 'FILE_NOT_FOUND')
  }
}

export class StorageError extends DomainError {
  constructor(reason: string) {
    super(`Storage error: ${reason}`, 'STORAGE_ERROR')
  }
}

// ─── Guard ────────────────────────────────────────────────────────────────────

export function isDomainError(err: unknown): err is DomainError {
  return err instanceof DomainError
}
