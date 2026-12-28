// Lo justo de Cloudflare para revisar los tipos sin bajar su paquete. Al crear el repo se cambia por el de ellos.
declare module 'cloudflare:workers' { export class DurableObject<E = unknown> { constructor(ctx: DurableObjectState, env: E); protected ctx: DurableObjectState; protected env: E } }
interface DurableObjectState { waitUntil(p: Promise<unknown>): void }
interface DurableObjectNamespace<T> { getByName(n: string): { [K in keyof T]: T[K] extends (...a: infer A) => infer R ? (...a: A) => Promise<Awaited<R>> : T[K] } }
declare const WebSocketPair: { new (): { 0: WebSocket; 1: WebSocket & { accept(): void } } };
interface ResponseInit { webSocket?: WebSocket }
