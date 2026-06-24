/* tslint:disable:no-unused-variable */

import { TestBed, inject } from '@angular/core/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { ObjectMergerService } from './object-merger.service';

describe('Service: ObjectMerger', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [ObjectMergerService]
    });
  });

  it('should ...', inject([ObjectMergerService], (service: ObjectMergerService) => {
    expect(service).toBeTruthy();
  }));
});
