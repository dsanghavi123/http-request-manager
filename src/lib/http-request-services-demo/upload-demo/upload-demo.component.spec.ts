import { ComponentFixture, TestBed } from '@angular/core/testing'
import { UploadDemoComponent } from './upload-demo.component'
import { HTTPManagerService, } from '../../'
import { ToastMessageService } from '@HDCA-ANALYTICS/toast-message'
import { FormBuilder } from '@angular/forms'
import { provideHttpClient } from '@angular/common/http'
import { provideHttpClientTesting } from '@angular/common/http/testing'

describe('UploadDemoComponent', () => {
  let component: UploadDemoComponent
  let fixture: ComponentFixture<UploadDemoComponent>
  let httpManagerService: HTTPManagerService<any>
  let toastService: ToastMessageService

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [UploadDemoComponent],
      providers: [
        HTTPManagerService,
        ToastMessageService,
        FormBuilder,
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    })
    .compileComponents()

    fixture = TestBed.createComponent(UploadDemoComponent)
    component = fixture.componentInstance
    httpManagerService = TestBed.inject(HTTPManagerService)
    toastService = TestBed.inject(ToastMessageService)
    fixture.detectChanges()
  })

  it('should create', () => {
    expect(component).toBeTruthy()
  })

  it('should initialize with empty state', () => {
    expect(component.uploadState.selectedFiles).toEqual([])
    expect(component.uploadState.isUploading).toBe(false)
    expect(component.uploadState.progress).toBe(0)
    expect(component.uploadState.errorMessage).toBeNull()
    expect(component.uploadState.successMessage).toBeNull()
  })

  it('should accept valid file types (JPG)', () => {
    const file = new File(['test'], 'test.jpg', { type: 'image/jpeg' })
    const error = component.validateFile(file)
    expect(error).toBeNull()
  })

  it('should accept valid file types (PNG)', () => {
    const file = new File(['test'], 'test.png', { type: 'image/png' })
    const error = component.validateFile(file)
    expect(error).toBeNull()
  })

  it('should reject invalid file types', () => {
    const file = new File(['test'], 'test.pdf', { type: 'application/pdf' })
    const error = component.validateFile(file)
    expect(error).toContain('not a valid type')
  })

  it('should reject files exceeding max size', () => {
    const largeFile = new File(['x'.repeat(41 * 1024 * 1024)], 'large.jpg', { type: 'image/jpeg' })
    const error = component.validateFile(largeFile)
    expect(error).toContain('exceeds maximum size')
  })

  it('should clear selection', () => {
    component.uploadState.selectedFiles = [new File(['test'], 'test.jpg', { type: 'image/jpeg' })]
    component.uploadState.errorMessage = 'Test error'
    component.uploadState.successMessage = 'Test success'
    component.uploadState.progress = 50

    component.clearSelection()

    expect(component.uploadState.selectedFiles).toEqual([])
    expect(component.uploadState.errorMessage).toBeNull()
    expect(component.uploadState.successMessage).toBeNull()
    expect(component.uploadState.progress).toBe(0)
  })

  it('should prevent upload with no files', () => {
    component.startUpload()
    expect(component.uploadState.errorMessage).toContain('Please select at least one file')
  })

  it('should format file size correctly (bytes)', () => {
    expect(component.getFileSizeString(512)).toBe('512 bytes')
  })

  it('should format file size correctly (KB)', () => {
    expect(component.getFileSizeString(2048)).toBe('2.0 KB')
  })

  it('should format file size correctly (MB)', () => {
    expect(component.getFileSizeString(2 * 1024 * 1024)).toBe('2.0 MB')
  })
})
