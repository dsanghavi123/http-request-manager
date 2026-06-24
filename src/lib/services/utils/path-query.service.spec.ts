import { TestBed } from '@angular/core/testing';
import { PathQueryService } from './path-query.service';

describe('PathQueryService', () => {
  let service: PathQueryService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [PathQueryService]
    });
    service = TestBed.inject(PathQueryService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should build API path with only server', () => {
    const result = service.buildAPIPath('http://example.com');
    expect(result).toBe('http://example.com');
  });

  it('should build API path with server and path params', () => {
    const result = service.buildAPIPath('http://example.com', ['path', 'to', 'resource']);
    expect(result).toBe('http://example.com/path/to/resource');
  });

  it('should build API path with server, path params, and query params', () => {
    const result = service.buildAPIPath('http://example.com', ['path', 'to', 'resource', { query: 'value' }]);
    expect(result).toBe('http://example.com/path/to/resource?query=value');
  });

  it('should build API path with server and query params', () => {
    const result = service.buildAPIPath('http://example.com', [{ query: 'value' }]);
    expect(result).toBe('http://example.com?query=value');
  });

  it('should handle empty query params', () => {
    const result = service.buildAPIPath('http://example.com', ['path', 'to', 'resource', {}]);
    expect(result).toBe('http://example.com/path/to/resource');
  });

  it('should remove empty query params', () => {
    const result = service.buildAPIPath('http://example.com', ['path', 'to', 'resource', { query: '' }]);
    expect(result).toBe('http://example.com/path/to/resource');
  });

  it('should clean URL path', () => {
    const result = service.buildAPIPath('http://example.com', ['path', '', 'to', 'resource']);
    expect(result).toBe('http://example.com/path/to/resource');
  });

  it('should handle null query params', () => {
    const result = service.buildAPIPath('http://example.com', ['path', 'to', 'resource', null]);
    expect(result).toBe('http://example.com/path/to/resource');
  });

  it('should handle undefined query params', () => {
    const result = service.buildAPIPath('http://example.com', ['path', 'to', 'resource', undefined]);
    expect(result).toBe('http://example.com/path/to/resource');
  });

  it('should build API path with server as string array and path params', () => {
    const result = service.buildAPIPath(['http://example.com', 'api', 'v1'], ['path', 'to', 'resource']);
    expect(result).toBe('http://example.com/api/v1/path/to/resource');
  });

  it('should build API path with server as string array, path params, and query params', () => {
    const result = service.buildAPIPath(['http://example.com', 'api', 'v1'], ['path', 'to', 'resource', { query: 'value' }]);
    expect(result).toBe('http://example.com/api/v1/path/to/resource?query=value');
  });

  it('should build API path with server as string array and query params', () => {
    const result = service.buildAPIPath(['http://example.com', 'api', 'v1'], [{ query: 'value' }]);
    expect(result).toBe('http://example.com/api/v1?query=value');
  });

  it('should handle empty query params with server as string array', () => {
    const result = service.buildAPIPath(['http://example.com', 'api', 'v1'], ['path', 'to', 'resource', {}]);
    expect(result).toBe('http://example.com/api/v1/path/to/resource');
  });

  it('should remove empty query params with server as string array', () => {
    const result = service.buildAPIPath(['http://example.com', 'api', 'v1'], ['path', 'to', 'resource', { query: '' }]);
    expect(result).toBe('http://example.com/api/v1/path/to/resource');
  });

  it('should clean URL path with server as string array', () => {
    const result = service.buildAPIPath(['http://example.com', 'api', 'v1'], ['path', '', 'to', 'resource']);
    expect(result).toBe('http://example.com/api/v1/path/to/resource');
  });

  it('should handle null query params with server as string array', () => {
    const result = service.buildAPIPath(['http://example.com', 'api', 'v1'], ['path', 'to', 'resource', null]);
    expect(result).toBe('http://example.com/api/v1/path/to/resource');
  });

  it('should handle undefined query params with server as string array', () => {
    const result = service.buildAPIPath(['http://example.com', 'api', 'v1'], ['path', 'to', 'resource', undefined]);
    expect(result).toBe('http://example.com/api/v1/path/to/resource');
  });

  it('should handle multiple query params with server as string array', () => {
    const result = service.buildAPIPath(['http://example.com', 'api', 'v1'], ['path', 'to', 'resource', { query1: 'value1', query2: 'value2' }]);
    expect(result).toBe('http://example.com/api/v1/path/to/resource?query1=value1&query2=value2');
  });

  it('should handle array query params with server as string array', () => {
    const result = service.buildAPIPath(['http://example.com', 'api', 'v1'], ['path', 'to', 'resource', { query: ['value1', 'value2'] }]);
    expect(result).toBe('http://example.com/api/v1/path/to/resource?query=value1%2Cvalue2');
  });

  it('should handle mixed path and query params with server as string array', () => {
    const result = service.buildAPIPath(['http://example.com', 'api', 'v1'], ['path', { query: 'value' }, 'to', 'resource']);
    expect(result).toBe('http://example.com/api/v1/path/to/resource?query=value');
  });
});
