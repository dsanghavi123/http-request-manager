/**
 * Enum representing valid streaming format types
 * 
 * This enum defines all supported streaming formats for HTTP requests.
 * Each enum value corresponds to a specific data format and parsing strategy.
 */
export enum StreamType {
  JSON = 'json',
  NDJSON = 'ndjson', 
  AI_STREAMING = 'ai_streaming',
  EVENT_STREAM = 'event_stream',
  AUTO = 'auto'
}
