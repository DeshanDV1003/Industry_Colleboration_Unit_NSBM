/** The structured logger the infrastructure writes to (Fastify's pino logger at runtime). */
export interface Logger {
  info(obj: object | string, msg?: string): void
  warn(obj: object | string, msg?: string): void
  error(obj: object | string, msg?: string): void
}

export const consoleLogger: Logger = {
  info: (obj, msg) => console.log(msg ?? obj, msg ? obj : ''),
  warn: (obj, msg) => console.warn(msg ?? obj, msg ? obj : ''),
  error: (obj, msg) => console.error(msg ?? obj, msg ? obj : ''),
}
