import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { UtilsService } from './utils.service';
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';

describe('UtilsService', () => {
  let service: UtilsService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
    imports: [],
    providers: [UtilsService, provideHttpClient(withInterceptorsFromDi()), provideHttpClientTesting()]
});
    service = TestBed.inject(UtilsService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('Type Checks and JSON Conversions', () => {
    it('should check string and object types', () => {
      expect(service.isString('test')).toBeTrue();
      expect(service.isString(123)).toBeFalse();
      expect(service.isObject({})).toBeTrue();
      expect(service.isObject('test')).toBeFalse();
    });

    it('should convert between JSON and string', () => {
      const obj = { key: 'value' };
      const jsonString = '{"key":"value"}';
      expect(service.JSONToString(obj)).toBe(JSON.stringify(obj));
      expect(service.JSONToString('test')).toBe('test');
      expect(service.stringToJSON(jsonString)).toEqual(JSON.parse(jsonString));
      expect(service.stringToJSON('test')).toBe('test');
    });

    it('should check if a string is valid JSON', () => {
      expect(service.isJSON('{"key":"value"}')).toBeTrue();
      expect(service.isJSON('not json')).toBeFalse();
    });
  });

  describe('Object Access and Comparison', () => {
    it('should return property value and compare objects', () => {
      const obj = { key: 'value' };
      expect(service.getValueByProp(obj, 'key')).toBe('value');
      expect(service.getValueByProp(undefined, 'key')).toBeFalse();

      const obj1 = { key: 'value', nested: { a: 1 } };
      const obj2 = { key: 'value', nested: { a: 1 } };
      const obj3 = { key: 'value', nested: { a: 2 } };
      expect(service.objectsEqual(obj1, obj2)).toBeTrue();
      expect(service.objectsEqual(obj1, obj3)).toBeFalse();
    });
  });

  describe('HTTP and Getter', () => {
    it('should obtain JSON from file', () => {
      const dummyData = { key: 'value' };
      service.getJSON('test.json').subscribe(data => {
        expect(data).toEqual(dummyData);
      });
      const req = httpMock.expectOne('assets/data/test.json');
      expect(req.request.method).toBe('GET');
      req.flush(dummyData);
    });

    it('should return current time from today getter', () => {
      const nowInSec = new Date().getMilliseconds() / 1000;
      expect(service.today).toBeCloseTo(nowInSec, 0);
    });
  });

  describe('Conversion Methods', () => {
    it('should convert base32 to hex (simple case)', () => {
      // For "A", expecting "0".
      expect(service.base32ToHex('A')).toBe('0');
    });

    it('should convert binary to hex with 32-character padding', () => {
      /* For the binary representation of "Hello":
         H -> 01001000
         e -> 01100101
         l -> 01101100
         l -> 01101100
         o -> 01101111
         -> Hex: "48656c6c6f"
         Padded (22 zeros in front): "00000000000000000000000048656c6c6f"
      */
      const binary = '0100100001100101011011000110110001101111';
      const expected = '000000000000000000000048656c6c6f';
      expect(service.binaryToHex(binary)).toBe(expected);
    });
  });

  describe('Expiry Calculations', () => {
    // Helper to test expiry() returns a value close to now + (multiplier)
    function expectExpiryClose(input: string, multiplier: number) {
      const now = Math.floor(new Date().getTime() / 1000);
      const expiry = service.expires(input);
      expect(expiry).toBeGreaterThanOrEqual(now + multiplier - 1);
      expect(expiry).toBeLessThanOrEqual(now + multiplier + 1);
    }

    function endOfDay(n: number) {
      const d = new Date(); d.setDate(d.getDate() + n); d.setHours(0, 0, 0, 0);
      return Math.floor(d.getTime() / 1000);
    }

    function endOfWeek(n: number) {
      const d = new Date();
      const daysUntilSunday = (7 - d.getDay()) % 7;
      d.setDate(d.getDate() + daysUntilSunday + 1 + (n - 1) * 7);
      d.setHours(0, 0, 0, 0);
      return Math.floor(d.getTime() / 1000);
    }

    function endOfMonth(n: number) {
      const d = new Date(); d.setMonth(d.getMonth() + n, 1); d.setHours(0, 0, 0, 0);
      return Math.floor(d.getTime() / 1000);
    }

    function endOfYear(n: number) {
      const d = new Date(); d.setFullYear(d.getFullYear() + n, 0, 1); d.setHours(0, 0, 0, 0);
      return Math.floor(d.getTime() / 1000);
    }

    it('should calculate rolling expiry for sub-day time units', () => {
      expectExpiryClose("1hr", 3600);
      expectExpiryClose("1mn", 60);
      expectExpiryClose("1s", 1);
    });

    it('should calculate calendar expiry for day units', () => {
      expect(service.expires('1d')).toBe(endOfDay(1));
      expect(service.expires('2d')).toBe(endOfDay(2));
    });

    it('should calculate calendar expiry for week units', () => {
      expect(service.expires('1w')).toBe(endOfWeek(1));
      expect(service.expires('2w')).toBe(endOfWeek(2));
    });

    it('should calculate calendar expiry for 1w when today is Sunday (expires tonight)', () => {
      jasmine.clock().install();
      const sunday = new Date('2026-05-17T10:00:00');
      jasmine.clock().mockDate(sunday);
      const expected = endOfWeek(1);
      const result = service.expires('1w');
      jasmine.clock().uninstall();
      expect(result).toBe(expected);
    });

    it('should calculate calendar expiry for month units', () => {
      expect(service.expires('1m')).toBe(endOfMonth(1));
      expect(service.expires('2m')).toBe(endOfMonth(2));
    });

    it('should calculate calendar expiry for 1m in December (rolls to Jan 1 next year)', () => {
      jasmine.clock().install();
      jasmine.clock().mockDate(new Date('2026-12-15T12:00:00'));
      const expected = endOfMonth(1);
      const result = service.expires('1m');
      jasmine.clock().uninstall();
      expect(result).toBe(expected);
    });

    it('should calculate calendar expiry for year units', () => {
      expect(service.expires('1y')).toBe(endOfYear(1));
      expect(service.expires('2y')).toBe(endOfYear(2));
    });

    it('should return undefined for missing expiry string', () => {
      expect(service.expires()).toBeUndefined();
    });

    it('should indicate if expired', () => {
      const now = Math.floor(new Date().getTime() / 1000);
      expect(service.hasExpired(now - 10)).toBeTrue();
      expect(service.hasExpired(now + 10)).toBeFalse();
      expect(service.hasExpired(0)).toBeFalse();
    });

    it('should check setting for expiry', () => {
      const settingWithExpiry = { expires: 1234567890 };
      const settingWithoutExpiry = { key: 'value' };
      expect(service.hasExpiry(settingWithExpiry)).toBeTrue();
      expect(service.hasExpiry(settingWithoutExpiry)).toBeFalse();
    });

    it('should return a formatted string for future expiry dates', () => {
      const now = Math.floor(new Date().getTime() / 1000);
      const future = now + 10000;
      const result = service.expiresIn(future);
      expect(typeof result).toBe('string');
      expect(result).toBeDefined();
      expect(result!.length).toBeGreaterThan(0);
      // Expect one of the time unit labels in the formatted result.
      expect(result).toMatch(/(y|m|w|d|h|min|s)/);
    });

    it('should return "Expired" for past or current expiry dates', () => {
      const now = Math.floor(new Date().getTime() / 1000);
      expect(service.expiresIn(now - 1)).toBe("Expired");
      expect(service.expiresIn(now)).toBe("Expired");
    });
  });

  describe('String Conversion', () => {
    it('should convert string to lowercase with underscores', () => {
      const input = 'Hello, World!';
      // Expected conversion: remove punctuation, convert to lowercase, replace spaces with underscores.
      expect(service.lc(input)).toBe('hello_world');
    });
  });
});
