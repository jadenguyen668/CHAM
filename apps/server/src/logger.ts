export type LogLevel = "info" | "warn" | "error";
export type LogFields = Record<string, boolean | number | string>;

export interface Logger {
  log(level: LogLevel, event: string, fields?: LogFields): void;
}

export class JsonLogger implements Logger {
  log(level: LogLevel, event: string, fields: LogFields = {}): void {
    console.log(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        level,
        event,
        ...fields,
      }),
    );
  }
}

export const logger = new JsonLogger();
