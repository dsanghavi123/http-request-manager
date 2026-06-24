import { TestBed } from '@angular/core/testing';
import { HttpHeaders } from '@angular/common/http';
import { HeadersService } from './headers.service';

describe('HeadersService', () => {
  let service: HeadersService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [HeadersService]
    });
    service = TestBed.inject(HeadersService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should generate headers correctly', () => {
    service.headers = { 'Content-Type': 'application/json' };
    const customHeaders = { 'Authorization': 'Bearer token' };
    const result = service.generateHeaders(customHeaders);
    expect(result.headers.get('Content-Type')).toBe('application/json');
    expect(result.headers.get('Authorization')).toBe('Bearer token');
  });

  it('should override default headers with custom headers', () => {
    service.headers = { 'Content-Type': 'application/json' };
    const customHeaders = { 'Content-Type': 'text/plain' };
    const result = service.generateHeaders(customHeaders);
    expect(result.headers.get('Content-Type')).toBe('text/plain');
  });

  it('should handle empty custom headers', () => {
    service.headers = { 'Content-Type': 'application/json' };
    const customHeaders = {};
    const result = service.generateHeaders(customHeaders);
    expect(result.headers.get('Content-Type')).toBe('application/json');
  });

  it('should handle empty default headers', () => {
    service.headers = {};
    const customHeaders = { 'Content-Type': 'text/plain' };
    const result = service.generateHeaders(customHeaders);
    expect(result.headers.get('Content-Type')).toBe('text/plain');
  });

  it('should merge multiple headers correctly', () => {
    service.headers = { 'Content-Type': 'application/json', 'Accept': 'application/json' };
    const customHeaders = { 'Authorization': 'Bearer token', 'Accept': 'text/plain' };
    const result = service.generateHeaders(customHeaders);
    expect(result.headers.get('Content-Type')).toBe('application/json');
    expect(result.headers.get('Authorization')).toBe('Bearer token');
    expect(result.headers.get('Accept')).toBe('text/plain');
  });

  it('should handle no headers', () => {
    service.headers = {};
    const customHeaders = {};
    const result = service.generateHeaders(customHeaders);
    expect(result.headers.keys().length).toBe(0);
  });

  it('should prioritize custom headers over default headers', () => {
    service.headers = { 'Content-Type': 'application/json', 'Authorization': 'Bearer defaultToken' };
    const customHeaders = { 'Authorization': 'Bearer customToken' };
    const result = service.generateHeaders(customHeaders);
    expect(result.headers.get('Content-Type')).toBe('application/json');
    expect(result.headers.get('Authorization')).toBe('Bearer customToken');
  });

  it('should add new custom headers to default headers', () => {
    service.headers = { 'Content-Type': 'application/json' };
    const customHeaders = { 'Authorization': 'Bearer token', 'Accept': 'application/xml' };
    const result = service.generateHeaders(customHeaders);
    expect(result.headers.get('Content-Type')).toBe('application/json');
    expect(result.headers.get('Authorization')).toBe('Bearer token');
    expect(result.headers.get('Accept')).toBe('application/xml');
  });
});
