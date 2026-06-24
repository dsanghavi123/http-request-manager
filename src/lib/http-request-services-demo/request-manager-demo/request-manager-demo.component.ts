import { Component, Input, OnInit, ViewChild, inject } from '@angular/core'

import { BehaviorSubject, EMPTY, Observable, throwError, of } from 'rxjs'
import { FormArray, FormBuilder, Validators } from '@angular/forms'
import { catchError, tap, map } from 'rxjs/operators'

import { ClientInfo } from './models/sample-client-info'
import { ClientInfoMapper } from './models/sample-mapper-client-info'
import { AIPrompt } from './models/sample-ai-prompt'
import { ApiRequest, HTTPManagerService, StreamType, BatchOptions, BatchRequestState, BatchProgress, calculateBatchProgress } from '../..'

import { ToastColors, ToastDisplay, ToastMessageService } from '@HDCA-ANALYTICS/toast-message'

@Component({
    selector: 'app-request-manager-demo',
    templateUrl: './request-manager-demo.component.html',
    styleUrls: ['./request-manager-demo.component.scss'],
    providers: [HTTPManagerService],
    standalone: false
})
export class RequestManagerDemoComponent implements OnInit {

  @Input() server = 'http://localhost:8080'
  @Input() adapter?: Function
  @Input() mapper?: Function

  displayedColumns: string[] = []

  // Dynamic columns based on data structure
  getColumnsFromData(data: any[]): string[] {
    if (!data || data.length === 0) {
      return []
    }

    const firstRecord = data[0]
    if (!firstRecord || typeof firstRecord !== 'object') {
      return []
    }

    // Extract all keys from the first record, excluding null/undefined
    return Object.keys(firstRecord).filter(key =>
      firstRecord[key] !== null && firstRecord[key] !== undefined
    )
  }

  // Update displayed columns when data changes
  updateDisplayedColumns(data: any[]): void {
    this.displayedColumns = this.getColumnsFromData(data)
    console.log('[DEMO] Updated columns:', this.displayedColumns)
  }

  // Helper to check if value is an object
  isObject(value: any): boolean {
    return value !== null && typeof value === 'object' && !Array.isArray(value)
  }

  private fb = inject(FormBuilder)
  private toastMessage = inject(ToastMessageService)

  questionControl = this.fb.control("", [Validators.required])

  httpManagerService = inject(HTTPManagerService)

  isPending$ = this.httpManagerService.isPending$
  countdown$ = this.httpManagerService.countdown$

  GET_error$ = new BehaviorSubject<string>('')
  POST_error$ = new BehaviorSubject<string>('')
  PUT_error$ = new BehaviorSubject<string>('')
  DELETE_error$ = new BehaviorSubject<string>('')

  STREAM_error$ = new BehaviorSubject<string>('')
  STREAM_AI_error$ = new BehaviorSubject<string>('')

  GET$?: Observable<any>
  POST$?: Observable<any>
  PUT$?: Observable<any>
  DELETE$?: Observable<any>

  STREAM$?: Observable<any>
  STREAM_AI$?: Observable<any>

  // Batch request properties
  parallelBatch$?: Observable<any[]>
  sequentialBatch$?: Observable<any[]>
  parallelExecutionTime?: number
  sequentialExecutionTime?: number
  parallelResults?: any[]
  sequentialResults?: any[]
  isParallelLoading = false
  isSequentialLoading = false
  parallelError?: string
  sequentialError?: string

  // Parallel batch states for individual request tracking
  parallelBatchStates: (BatchRequestState<any> | undefined)[] = []

  // Sequential batch states for individual request tracking
  sequentialBatchStates: (BatchRequestState<any> | undefined)[] = []

  // Stream batch request properties
  streamBatchStates: (BatchRequestState<any> | undefined)[] = []
  streamProgress?: BatchProgress
  streamExecutionTime?: number
  isStreamLoading = false
  streamError?: string

  // Computed properties for filtered states (removes undefined)
  get filteredParallelStates(): BatchRequestState<any>[] {
    return this.parallelBatchStates.filter(s => s !== undefined) as BatchRequestState<any>[]
  }

  get filteredSequentialStates(): BatchRequestState<any>[] {
    return this.sequentialBatchStates.filter(s => s !== undefined) as BatchRequestState<any>[]
  }

  get filteredStreamStates(): BatchRequestState<any>[] {
    return this.streamBatchStates.filter(s => s !== undefined) as BatchRequestState<any>[]
  }

  requestParams = {
    GET: ApiRequest.adapt(),
    POST: ApiRequest.adapt(),
    PUT: ApiRequest.adapt(),
    DELETE: ApiRequest.adapt(),
    STREAM: ApiRequest.adapt(),
  }

  streamTypes = [
    { id: 'JSON', value: 'json' },
    { id: 'NDJSON', value: 'ndjson' },
    { id: 'AI Streaming', value: 'ai_streaming' },
    { id: 'Event Stream', value: 'event_stream' },
    { id: 'Auto', value: 'auto' },
  ]

  streamType = 'Auto'

  @ViewChild("failedState", { static: true }) failedState: any
  @ViewChild("pollingState", { static: true }) pollingState: any

  downloadRequest = ApiRequest.adapt({
    server: 'assets/images',
    path: ['lego.png'],
    saveAs: 'john.jpg', // Optional
    headers: { 'Authorization': 'Bearer <YOUR_TOKEN_HERE>' } // Optional
  })

  // downloadRequest = ApiRequest.adapt({
  //   server: 'oidc/ai/file'
  // })

  sampleClientData = {
      id: 0,
      name: "Old School Dates",
      domain: "osd.com",
      service: "osd",
      spiffe: "osd.com/osd",
      secret: "<YOUR_SECRET_HERE>",
      created: 1693003138,
      modified: 1693003138,
      icon: "",
      imageFile: "",
      email: "wavecoders@gmail.com"
  }

  requestForm = this.fb.group({
    path: this.fb.control<string>("ai/"),
    headers: this.fb.array([]),
    adapter: [null],
    mapper: [null],
    retry: this.fb.group({
      times: [3],
      delay: [3],
    }),
    polling: [3],
  })

  AIType = 0

  sampleAdaptors = [
    { label: "ClientInfo Basic", value: ClientInfo.adapt },
    { label: "AI Prompt", value: AIPrompt.adapt },
  ]

  sampleMappers = [
    { label: "Mapper Basic", value: ClientInfoMapper.adapt },
    { label: "AI Prompt", value: AIPrompt.adapt },
  ]

  get retry() {
    return this.requestForm.get('retry')?.value
  }

  get headers(): FormArray {
    return this.requestForm.get('headers') as FormArray
  }

  get isValid() {
    this.requestForm.markAllAsTouched()
    return this.requestForm.valid
  }

  hasId = (arr: any[]) => {
    if (arr.length === 0) return false
    return !isNaN(arr[arr.length - 1])
  }

  props = (adapter: any) => {
    return (adapter) ? adapter() : null
  }

  // server = `http://sample-endpoint/as/authorization.oauth2`

  arrayObjectsToObjects = (arr: any[]) => {
    return Array.isArray(arr) ? arr.reduce((obj, item) => Object.assign(obj, { [item.key]: item.value }), {}) : {}
  }

  constructor() { }

  ngOnInit() {

    // const reqGet2 = ApiRequest.adapt({
    //   server,
    //   path: ['clients'],
    //   headers: { authentication: "Bearer <KEY>" },
    //   adapter: ClientInfo,
    //   dataType: DataType.OBJECT,
    //   // concurrent: false,
    //   // polling: 3, //seconds
    // })

    // const req2 = [1024,1025,1026].map(item => {
    //   return this.httpManagerService.getRequest<ClientInfo[]>(reqGet2, [item])
    //   .pipe(
    //     catchError(error => {
    //       return throwError(() => new Error(error.error.message))
    //     })
    //   )
    // })

    // forkJoin(req2)
    // .subscribe(res => console.log(res))

  }

  onStreamType(type: string) {
    this.streamType = type
  }

  addHeader() {
    const header = this.fb.group({
      key: ['', Validators.required],
      value: ['']
    })
    this.headers.push(header)
  }

  removeHeader(index: number) {
    this.headers.removeAt(index)
  }

  compileRequest() {

    const requestParams = this.requestForm.value

    requestParams.headers = this.arrayObjectsToObjects(
      requestParams.headers || []
    )

    const pathReq = (requestParams.path === "") ? [] : (requestParams.path || "").split("/")

    if (!this.pollingState.checked) requestParams.polling = 0

    if (!this.failedState.checked) {
      requestParams.retry = { times: 0,delay: 0 }
    }

    const apiOptions = ApiRequest.adapt(requestParams)
    apiOptions.displayError = true
    apiOptions.path = []
    apiOptions.server = this.server
    apiOptions.adapter = this.adapter
    apiOptions.mapper = this.mapper
    return { apiOptions: apiOptions, path: pathReq }

  }

  onGetRequest() {

    if(!this.isValid) return

    const reqParams = this.compileRequest()

    this.requestParams.GET = reqParams.apiOptions

    this.GET$ = EMPTY //Cancels Previous
    this.GET_error$.next('')

    this.GET$ = this.httpManagerService.getRequest<ClientInfo[]>({...reqParams.apiOptions}, reqParams.path)
    .pipe(
      // tap((data) => console.log("API GET response", data)),
      catchError(error => {
        return throwError(() => this.errorHandling(error, 'GET'))
      })
    )

  }

  onCreateRequest() {

    if(!this.isValid) return

    const reqParams = this.compileRequest()
    this.requestParams.POST = reqParams.apiOptions

    this.POST$ = EMPTY //Cancels Previous
    this.POST_error$.next('')

    console.log("POST", this.sampleClientData)
    console.log("POST", reqParams.apiOptions)
    console.log("POST", reqParams.path)

    this.POST$ = this.httpManagerService.postRequest<ClientInfo>(this.sampleClientData, reqParams.apiOptions, reqParams.path)
    .pipe(
      // tap((data) => console.log("API POST response", data)),
      catchError(error => {
        return throwError(() => this.errorHandling(error, 'POST'))
      })
    )

  }

  onUpdateRequest() {

    if(!this.isValid) return

    const reqParams = this.compileRequest()

    if(!this.hasId(reqParams.path)) {
      console.log("Missing ID")
      return
    }

    this.sampleClientData.id = parseInt(reqParams.path[reqParams.path.length-1])
    this.requestParams.PUT = reqParams.apiOptions

    this.PUT$ = EMPTY //Cancels Previous
    this.PUT_error$.next('')

    this.PUT$ = this.httpManagerService.putRequest<any>(this.sampleClientData, reqParams.apiOptions, reqParams.path)
    .pipe(
      // tap((data) => console.log("API PUT response", data)),
      catchError(error => {
        return throwError(() => this.errorHandling(error, 'PUT'))
      })
    )

  }

  onDeleteRequest() {

    if(!this.isValid) return

    const reqParams = this.compileRequest()
    this.requestParams.DELETE = reqParams.apiOptions

    if(!this.hasId(reqParams.path)) {
      console.log("Missing ID")
      return
    }

    this.sampleClientData.id = parseInt(reqParams.path[reqParams.path.length-1])
    this.requestParams.DELETE = reqParams.apiOptions

    this.DELETE$ = EMPTY //Cancels Previous
    this.DELETE_error$.next('')

    this.DELETE$ = this.httpManagerService.deleteRequest<ClientInfo>(reqParams.apiOptions, reqParams.path)
    .pipe(
      // tap((data) => console.log("API DELETE response", data)),
      catchError(error => {
        return throwError(() => this.errorHandling(error, 'DELETE'))
      })
    )

  }

  onStreamPostRequest() {

    if (!this.isValid) return

    const reqParams = this.compileRequest()

    let payload = {}
    let apiPath: string[] = reqParams.path
    let apiOptions = reqParams.apiOptions
    let responseMapper: (items: any) => any = (items) => items.response

    if (this.AIType === 0) {

      // API request
      payload = { prompt: this.questionControl.value }

    } else {

      // Local Ollama request
      apiOptions.server = "api"
      apiPath = ["generate"]
      apiOptions.stream = true
      apiOptions.streamType = this.streamType as StreamType
      payload = {
        model: "phi3:latest",
        prompt: this.questionControl.value,
        stream: true,
      }

      responseMapper = (items) => items.map((word: any) => word.response).flat().join('')

    }

    this.requestParams.STREAM = apiOptions
    this.STREAM_AI$ = EMPTY
    this.STREAM_AI_error$.next('')

    this.STREAM_AI$ = this.httpManagerService.postRequest<any>(payload, apiOptions, apiPath).pipe(
      map(responseMapper),
      tap(() => this.questionControl.reset()),
      catchError(error => throwError(() => this.errorHandling(error, 'STREAM')))
    )

  }


  onStreamRequest() {

    if(!this.isValid) return

    const reqParams = this.compileRequest()

    reqParams.apiOptions.stream = true
    reqParams.apiOptions.streamType = StreamType.NDJSON

    this.requestParams.GET = reqParams.apiOptions
    this.STREAM$ = this.httpManagerService.getRequest<ClientInfo[]>(reqParams.apiOptions, reqParams.path)
        .pipe(
      tap((data) => {
        console.log("API STREAM response", data)
        if (data && data.length > 0) {
          this.updateDisplayedColumns(data)
        }
      }),
      catchError(error => {
        return throwError(() => this.errorHandling(error, 'STREAM'))
      })
    )

  }

  onDownloadCompleted() {

    const message = "Download Completed"

    const display = ToastDisplay.adapt({
      message,
      action: 'Ok',
      color: ToastColors.SUCCESS,
      icon: 'sentiment_satisfied_alt',
    })

    this.toastMessage.toastMessage(display)
  }

  onDownloadFailed(err: string) {

    const message = "Download Failed"

    const display = ToastDisplay.adapt({
      message,
      action: 'Ok',
      color: ToastColors.ERROR,
      icon: 'warning',
    })

    this.toastMessage.toastMessage(display)
  }

  errorHandling(err: any, type: string) {
    if(type === 'GET') this.GET_error$.next(err.message)
    if(type === 'POST') this.POST_error$.next(err.message)
    if(type === 'PUT') this.PUT_error$.next(err.message)
    if(type === 'DELETE') this.DELETE_error$.next(err.message)
    if(type === 'STREAM') this.STREAM_error$.next(err.message)
  }

  onSelectAIType(type: number) {
    this.AIType = type
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // BATCH REQUEST DEMO METHODS
  // ═══════════════════════════════════════════════════════════════════════════

  /**
   * Execute parallel batch request - fetch 5 users from JSONPlaceholder with individual states
   */
  onExecuteParallelBatch() {
    this.isParallelLoading = true
    this.parallelError = undefined
    this.parallelExecutionTime = undefined
    this.parallelResults = undefined

    const requests = this.createBatchRequests(
      'https://jsonplaceholder.typicode.com',
      ['users'],
      [1, 2, 3, 4, 5]
    )

    const startTime = performance.now()

    this.httpManagerService.getParallelRequest(requests, BatchOptions.adapt({
      concurrency: 3,
      ignoreErrors: true,
      logErrors: true
    })).pipe(
      tap(results => {
        this.parallelResults = results
        this.parallelExecutionTime = performance.now() - startTime
        this.isParallelLoading = false
      }),
      catchError(error => {
        this.parallelError = error.message || 'Parallel batch failed'
        this.isParallelLoading = false
        return throwError(() => error)
      })
    ).subscribe()
  }

  /**
   * Execute sequential batch request - fetch 5 todos from JSONPlaceholder with individual states
   */
  onExecuteSequentialBatch() {
    this.isSequentialLoading = true
    this.sequentialError = undefined
    this.sequentialExecutionTime = undefined
    this.sequentialResults = undefined

    const requests = this.createBatchRequests(
      'https://jsonplaceholder.typicode.com',
      ['todos'],
      [1, 2, 3, 4, 5]
    )

    const startTime = performance.now()

    this.httpManagerService.getSequentialRequest(requests, BatchOptions.adapt({
      stopOnError: false,
      ignoreErrors: true,
      logErrors: true
    })).pipe(
      tap(results => {
        this.sequentialResults = results
        this.sequentialExecutionTime = performance.now() - startTime
        this.isSequentialLoading = false
      }),
      catchError(error => {
        this.sequentialError = error.message || 'Sequential batch failed'
        this.isSequentialLoading = false
        return throwError(() => error)
      })
    ).subscribe()
  }

  /**
   * Execute stream batch request - fetch 5 posts with real-time state updates
   */
  onExecuteStreamBatch() {
    this.isStreamLoading = true
    this.streamError = undefined
    this.streamExecutionTime = undefined
    this.streamBatchStates = []
    this.streamProgress = undefined

    const requests = this.createBatchRequests(
      'https://jsonplaceholder.typicode.com',
      ['posts'],
      [1, 2, 3, 4, 5]
    )

    const startTime = performance.now()

    this.httpManagerService.getBatchRequestsStream(requests, {
      mode: 'parallel',
      concurrency: 3,
      stopOnError: false,
      ignoreErrors: true,
      logErrors: true
    }).pipe(
      tap(state => {
        this.streamBatchStates[state.index] = state
        this.streamProgress = calculateBatchProgress(this.streamBatchStates.filter(s => s !== undefined) as BatchRequestState<any>[]);

        if (!state.isPending) {
          this.streamExecutionTime = performance.now() - startTime
        }

        this.isStreamLoading = this.streamBatchStates.some(s => s && s.isPending)
      }),
      catchError(error => {
        this.streamError = error.message || 'Stream batch failed'
        this.isStreamLoading = false
        return throwError(() => error)
      })
    ).subscribe()
  }

  /**
   * Type guard for pending state
   */
  isPendingState(state: BatchRequestState<any>): boolean {
    return state.isPending === true
  }

  /**
   * Type guard for success state
   */
  isSuccessState(state: BatchRequestState<any>): boolean {
    return state.isPending === false && state.data !== undefined
  }

  /**
   * Type guard for error state
   */
  isErrorState(state: BatchRequestState<any>): boolean {
    return state.isPending === false && state.error !== undefined
  }

  /**
   * Helper to create batch requests from IDs
   */
  private createBatchRequests(
    baseUrl: string,
    basePath: string[],
    ids: number[]
  ): ApiRequest[] {
    return ids.map(id =>
      ApiRequest.adapt({
        server: baseUrl,
        path: [...basePath, id]
      })
    )
  }

  /**
   * Check if result is successful (not undefined)
   */
  isSuccess(result: any): boolean {
    return result !== undefined && result !== null
  }

  /**
   * Format execution time for display
   */
  formatTime(ms: number): string {
    if (ms < 1000) {
      return `${Math.round(ms)}ms`
    }
    return `${(ms / 1000).toFixed(2)}s`
  }

  /**
   * Get success count from results array
   */
  getSuccessCount(results?: any[]): number {
    if (!results) return 0
    return results.filter(r => r !== undefined).length
  }

  /**
   * Get failure count from results array
   */
  getFailureCount(results?: any[]): number {
    if (!results) return 0
    return results.filter(r => r === undefined).length
  }

}
