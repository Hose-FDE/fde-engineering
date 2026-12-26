import crypto from "node:crypto";
import { z } from "zod";

const auditScalarSchema = z.union([z.string(), z.number(), z.boolean(), z.null()]);
const auditValuesSchema = z.record(z.string(), auditScalarSchema);
const untrustedAuditFieldsSchema = z.record(z.string(), z.unknown());

/** Sensitive values are dropped before an event reaches a persistence adapter. */
const SENSITIVE_FIELD_PATTERN =
  /password|passwd|secret|token|api.?key|credential|authorization|cookie|phone|mobile|id.?number|bank.?account/i;

export const auditEventTypeSchema = z.enum([
  "permission.changed",
  "api_key.issued",
  "api_key.revoked",
  "approval.decided",
  "audit.viewed",
  "audit.exported",
]);
export type AuditEventType = z.infer<typeof auditEventTypeSchema>;

const eventFields: Record<AuditEventType, readonly string[]> = {
  "permission.changed": ["roleId", "permissionId", "previousValue", "nextValue"],
  "api_key.issued": ["keyId", "scope", "expiresAt"],
  "api_key.revoked": ["keyId"],
  "approval.decided": ["approvalId", "decision", "previousStatus", "nextStatus"],
  "audit.viewed": ["queryFingerprint", "resultCount"],
  "audit.exported": ["queryFingerprint", "resultCount", "format"],
};

export const auditEventInputSchema = z
  .object({
    type: auditEventTypeSchema,
    resourceType: z.string().min(1).max(80),
    resourceId: z.string().min(1).max(200),
    result: z.enum(["success", "failed", "denied"]),
    fields: untrustedAuditFieldsSchema.optional(),
  })
  .strict();
export type AuditEventInput = z.infer<typeof auditEventInputSchema>;

/** Values sourced from the authenticated server request, never from the event payload. */
export const auditActorContextSchema = z
  .object({
    tenantId: z.string().min(1).max(200),
    actorId: z.string().min(1).max(200),
    actorName: z.string().min(1).max(200).optional(),
    requestId: z.string().min(1).max(128),
  })
  .strict();
export type AuditActorContext = z.infer<typeof auditActorContextSchema>;

export const auditEventSchema = z
  .object({
    id: z.string().uuid(),
    tenantId: z.string(),
    actorId: z.string(),
    actorName: z.string().optional(),
    requestId: z.string(),
    occurredAt: z.iso.datetime(),
    type: auditEventTypeSchema,
    resourceType: z.string(),
    resourceId: z.string(),
    result: z.enum(["success", "failed", "denied"]),
    fields: auditValuesSchema,
  })
  .strict();
export type AuditEvent = z.infer<typeof auditEventSchema>;

function sanitizeFields(type: AuditEventType, fields: Record<string, unknown> | undefined) {
  const allowed = new Set(eventFields[type]);
  const result: Record<string, z.infer<typeof auditScalarSchema>> = {};

  for (const [key, value] of Object.entries(fields ?? {})) {
    if (!allowed.has(key) || SENSITIVE_FIELD_PATTERN.test(key)) continue;
    const parsed = auditScalarSchema.safeParse(value);
    if (!parsed.success) continue;
    result[key] = parsed.data;
  }

  return result;
}

/** Build an immutable, server-stamped record with untrusted detail removed before persistence. */
export function createAuditEvent(
  context: AuditActorContext,
  rawInput: AuditEventInput,
  now?: () => Date,
): AuditEvent {
  const actor = auditActorContextSchema.parse(context);
  const input = auditEventInputSchema.parse(rawInput);

  return auditEventSchema.parse({
    id: crypto.randomUUID(),
    tenantId: actor.tenantId,
    actorId: actor.actorId,
    ...(actor.actorName ? { actorName: actor.actorName } : {}),
    requestId: actor.requestId,
    occurredAt: (now ?? (() => new Date()))().toISOString(),
    type: input.type,
    resourceType: input.resourceType,
    resourceId: input.resourceId,
    result: input.result,
    fields: sanitizeFields(input.type, input.fields),
  });
}

/** Append-only adapter shape: callers cannot update or delete existing events through this port. */
export interface AuditEventStore {
  append(event: AuditEvent): Promise<void>;
  listByTenant(tenantId: string, options?: { limit?: number }): Promise<readonly AuditEvent[]>;
}

/** Redact and validate first, then pass only the safe record to the persistence adapter. */
export async function writeAuditEvent(
  store: AuditEventStore,
  context: AuditActorContext,
  input: AuditEventInput,
  now?: () => Date,
): Promise<AuditEvent> {
  const event = createAuditEvent(context, input, now);
  await store.append(event);
  return event;
}

/** Enforce tenant scoping again at the service boundary even if a store misbehaves. */
export async function listAuditEventsForTenant(
  store: AuditEventStore,
  tenantId: string,
  options?: { limit?: number },
): Promise<AuditEvent[]> {
  const events = await store.listByTenant(tenantId, options);
  return events.filter((event) => event.tenantId === tenantId);
}
