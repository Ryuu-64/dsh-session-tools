import { symbols } from '@deepseek-ai/cordis';
import { Remote, RemoteError, TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol';
import { z } from 'zod';
import { sessionIdentitySchema } from './communication-permissions.js';

const sessionId = sessionIdentitySchema;
const getSchema = z.object({ sessionId }).strict();
const messageStatusSchema = getSchema.extend({ messageId: sessionId });
const switches = z.object({ send: z.boolean(), receive: z.boolean() }).strict();
const setSchema = switches.extend({
  sessionId, expectedRevision: z.number().int().nonnegative().safe(), expectedDefaults: switches.optional(),
});
const recordSchema = z.object({ send: z.boolean(), receive: z.boolean(), revision: z.number().int().nonnegative().safe() }).strict();
const setResultSchema = z.object({ status: z.enum(['saved', 'conflict']), current: recordSchema }).strict();
const ordinal = z.number().int().nonnegative().safe();
const creationReceiptsSchema = z.object({ sessionId, targetIds: z.array(sessionId).min(1).max(8) }).strict();
const creationReceiptsResultSchema = z.object({ rows: z.array(z.object({
  sessionId, prompt: z.string().max(160), status: z.string().max(32),
  turn: ordinal.nullable(), reply: z.string().max(210), latestStatus: z.string().max(32).optional(),
}).strict()).max(8) }).strict();
const relaySourcesResultSchema = z.object({ rows: z.array(z.object({
  seq: ordinal, senderSessionId: sessionId,
}).strict()) }).strict();
const messageSourcesResultSchema = z.object({ senders: z.array(sessionId), unresolved: z.boolean() }).strict();
const schemas = { get: [getSchema, recordSchema], set: [setSchema, setResultSchema],
  messageStatus: [messageStatusSchema, z.object({ status: z.string().max(32) }).strict()],
  creationReceipts: [creationReceiptsSchema, creationReceiptsResultSchema],
  legacyRelaySources: [getSchema, relaySourcesResultSchema],
  messageSources: [getSchema, messageSourcesResultSchema] };
export const communicationRemote = {
  package: '@ryuu-64/dsh-session-tools',
  descriptors: Object.entries(schemas).map(([method, [request, result]]) => ({
    id: `@ryuu-64/dsh-session-tools:sessionCommunication.${method}`,
    service: 'sessionCommunication', namespace: 'sessionCommunication', method,
    invocation: { kind: 'direct' },
    ...(['messageStatus', 'creationReceipts', 'legacyRelaySources', 'messageSources'].includes(method) ? { cancellation: { parameter: 'signal' } } : {}),
    parameters: [{ name: 'request', wire: 'request', source: 'json', codec: {
      mode: 'strict', typeSymbol: `@ryuu-64/dsh-session-tools:sessionCommunication.${method}:request`,
      create: () => request,
    } }],
    result: {
      mode: 'strict', typeSymbol: `@ryuu-64/dsh-session-tools:sessionCommunication.${method}:result`,
      create: () => result,
    },
  })),
};
const initializers = [];
const original = value => value?.[symbols.original] ?? value;
/** A Remote UI surface only. No corresponding model tool is registered. */
export class CommunicationRemote extends TypertRemoteService {
  static inject = ['typert', 'connection'];
  constructor(ctx, { permissions, readMessageStatus, readCreationReceipts, readLegacyRelaySources, readMessageSources }) {
    super(ctx, 'sessionCommunication');
    this.permissions = permissions;
    this.readMessageStatus = readMessageStatus;
    this.readCreationReceipts = readCreationReceipts;
    this.readLegacyRelaySources = readLegacyRelaySources;
    this.readMessageSources = readMessageSources;
    for (const initialize of initializers) initialize.call(this);
    ctx.typert.register({
      package: communicationRemote.package, face: 'host', schemas: [],
      model: { services: [], events: [], objects: [] },
      invocations: communicationRemote.descriptors,
    });
  }
  authorize() {
    const invocation = this.ctx.invocation;
    const peer = invocation?.peer;
    const principal = peer?.principal;
    let admitted = principal?.kind === 'owner';
    if (peer && principal === undefined) {
      // The older gateway identifies its operator by the live Peer object.
      const operator = this.ctx.connection.operator;
      admitted = Boolean(operator && original(peer) === original(operator));
    }
    if (!admitted) {
      throw new RemoteError('gateway/bad-request', 'Only the authenticated host owner can read or change communication permissions.', {});
    }
    invocation.signal.throwIfAborted();
  }
  async get(request) {
    this.authorize();
    const parsed = getSchema.parse(request);
    return await this.permissions.get(parsed.sessionId);
  }
  async set(request) {
    this.authorize();
    const parsed = setSchema.parse(request);
    return await this.permissions.set(parsed.sessionId, { send: parsed.send, receive: parsed.receive }, parsed.expectedRevision, parsed.expectedDefaults);
  }
  async messageStatus(request) {
    this.authorize();
    return await this.readMessageStatus(messageStatusSchema.parse(request), this.ctx.invocation.signal);
  }
  async creationReceipts(request) {
    this.authorize();
    return await this.readCreationReceipts(creationReceiptsSchema.parse(request), this.ctx.invocation.signal);
  }
  async legacyRelaySources(request) {
    this.authorize();
    return await this.readLegacyRelaySources(getSchema.parse(request), this.ctx.invocation.signal);
  }
  async messageSources(request) {
    this.authorize();
    return await this.readMessageSources(getSchema.parse(request), this.ctx.invocation.signal);
  }
}
// Apply the official standard-decorator initialization contract in plain JS.
for (const method of Object.keys(schemas)) Remote(CommunicationRemote.prototype[method], {
  kind: 'method', name: method, static: false, private: false,
  addInitializer: initialize => initializers.push(initialize),
});
