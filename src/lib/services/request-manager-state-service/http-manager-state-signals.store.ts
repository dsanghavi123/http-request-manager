import { DestroyRef, effect, inject, Injectable, Injector, signal } from '@angular/core';

import { OperationResultModel } from './models';
import { ApiRequest, WSOptions } from './models';
import { HTTPManagerSignalsService } from '../request-manager-services/http-manager-signals.service';
import { DatabaseManagerSignalsService } from '../database-manager-service/database-manager-signals.service';
import { LocalStorageSignalsManagerService } from '../local-storage-manager-service/local-storage-signals-manager.service';
import { SettingOptions } from '../local-storage-manager-service/models/setting-options.model';
import { TableSchemaDef } from '../database-manager-service/models/table-schema';
import { BatchOptions } from '../../models/batch-options.model';
import { UtilsService } from '../utils/utils.service';
import { LoggerService } from '../utils/logger.service';

@Injectable()
export class HTTPManagerStateSignalsService<T = any> {

  // --- Injected services ---
  private readonly httpManagerSignalsService = inject(HTTPManagerSignalsService);
  private readonly databaseManagerSignalsService = inject(DatabaseManagerSignalsService);
  private readonly localStorageSignalsManagerService = inject(LocalStorageSignalsManagerService);
  private readonly utils = inject(UtilsService);
  private readonly logger = inject(LoggerService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);

  // --- Own state signals (private writable, public readonly) ---
  private readonly dataSignal = signal<T[]>([]);
  private readonly dataObjectSignal = signal<T | null>(null);
  private readonly operationSuccessSignal = signal<OperationResultModel | null>(null);
  private readonly pageSignal = signal<number>(0);
  private readonly totalPagesSignal = signal<number>(0);
  private readonly percentageSignal = signal<number>(0);
  private readonly streamedResponseSignal = signal<any[]>([]);
  private readonly messagesSignal = signal<any[]>([]);

  // --- Public readonly state ---
  readonly data = this.dataSignal.asReadonly();
  readonly dataObject = this.dataObjectSignal.asReadonly();
  readonly operationSuccess = this.operationSuccessSignal.asReadonly();
  readonly page = this.pageSignal.asReadonly();
  readonly totalPages = this.totalPagesSignal.asReadonly();
  readonly percentage = this.percentageSignal.asReadonly();
  readonly streamedResponse = this.streamedResponseSignal.asReadonly();
  readonly messages = this.messagesSignal.asReadonly();

  // --- Delegated signals from HTTPManagerSignalsService ---
  readonly error = this.httpManagerSignalsService.error;
  readonly isPending = this.httpManagerSignalsService.isPending;
  readonly isConnecting = this.httpManagerSignalsService.isConnecting;
  readonly retryCount = this.httpManagerSignalsService.retryCount;
  readonly maxRetries = this.httpManagerSignalsService.maxRetries;
  readonly connectionError = this.httpManagerSignalsService.connectionError;

  constructor() {
    // Accumulate WS messages via effect instead of scan() operators
    effect(() => {
      const msg = this.httpManagerSignalsService.data();
      if (msg !== null && msg !== undefined) {
        this.messagesSignal.update(msgs => [...msgs, msg]);
      }
    }, { injector: this.injector });
  }

  // --- State setters ---

  setData(items: T[]): void {
    this.dataSignal.set(items);
  }

  setDataObject(item: T | null): void {
    this.dataObjectSignal.set(item);
  }

  setOperationSuccess(result: OperationResultModel | null): void {
    this.operationSuccessSignal.set(result);
  }

  setPage(n: number): void {
    this.pageSignal.set(n);
  }

  setTotalPages(n: number): void {
    this.totalPagesSignal.set(n);
  }

  setPercentage(n: number): void {
    this.percentageSignal.set(n);
  }

  appendStreamedItem(item: any): void {
    this.streamedResponseSignal.update(items => [...items, item]);
  }

  clearStreamedResponse(): void {
    this.streamedResponseSignal.set([]);
  }

  clearMessages(): void {
    this.messagesSignal.set([]);
  }

  // --- HTTP methods delegated to HTTPManagerSignalsService ---

  getRequest<U = T>(options?: ApiRequest, params?: any[]) {
    return this.httpManagerSignalsService.getRequest<U>(options, params);
  }

  postRequest<U extends { id?: number | string } = any>(data: U, options: ApiRequest, params?: any[]) {
    return this.httpManagerSignalsService.postRequest<U>(data, options, params);
  }

  putRequest<U extends { id?: number | string } = any>(data: U, options: ApiRequest, params?: any[]) {
    return this.httpManagerSignalsService.putRequest<U>(data, options, params);
  }

  deleteRequest<U = T>(options: ApiRequest, params?: any[]) {
    return this.httpManagerSignalsService.deleteRequest<U>(options, params);
  }

  downloadRequest<U = T>(options: ApiRequest, params?: any[], saveAs?: string) {
    return this.httpManagerSignalsService.downloadRequest<U>(options, params, saveAs);
  }

  uploadRequest<U = T>(files: File | File[], options: ApiRequest, params?: any[]) {
    return this.httpManagerSignalsService.uploadRequest<U>(files, options, params);
  }

  getBatchRequests<U = T>(requests: ApiRequest[], options?: BatchOptions) {
    return this.httpManagerSignalsService.getBatchRequests<U>(requests, options);
  }

  getSequentialRequest<U = T>(requests: ApiRequest[], options?: BatchOptions) {
    return this.httpManagerSignalsService.getSequentialRequest<U>(requests, options);
  }

  getParallelRequest<U = T>(requests: ApiRequest[], options?: BatchOptions) {
    return this.httpManagerSignalsService.getParallelRequest<U>(requests, options);
  }

  // --- WS control methods delegated to HTTPManagerSignalsService ---

  connect(options: WSOptions, jwtToken: string): void {
    this.httpManagerSignalsService.connect(options, jwtToken);
  }

  disconnect(): void {
    this.httpManagerSignalsService.disconnect();
  }

  subscribeToChannel(channel: string, userData?: any): void {
    this.httpManagerSignalsService.subscribeToChannel(channel, userData);
  }

  subscribeToChannels(channels: string[], userData?: any): void {
    this.httpManagerSignalsService.subscribeToChannels(channels, userData);
  }

  unsubscribeFromChannel(channel: string): void {
    this.httpManagerSignalsService.unsubscribeFromChannel(channel);
  }

  getSubscribedChannels(): Set<string> {
    return this.httpManagerSignalsService.getSubscribedChannels();
  }

  sendBroadcast(content: any): void {
    this.httpManagerSignalsService.sendBroadcast(content);
  }

  sendMessageInChannel(channel: string, content: any): void {
    this.httpManagerSignalsService.sendMessageInChannel(channel, content);
  }

  sendChannelMessage(channel: string, content: any): void {
    this.httpManagerSignalsService.sendChannelMessage(channel, content);
  }

  sendChannelMessageToChannels(channels: string[], content: any): void {
    this.httpManagerSignalsService.sendChannelMessageToChannels(channels, content);
  }

  sendMessageToUser(user: string, content: any): void {
    this.httpManagerSignalsService.sendMessageToUser(user, content);
  }

  getAllChannels(): void {
    this.httpManagerSignalsService.getAllChannels();
  }

  createChannel(channel: string): void {
    this.httpManagerSignalsService.createChannel(channel);
  }

  deleteChannel(channel: string): void {
    this.httpManagerSignalsService.deleteChannel(channel);
  }

  getUsersInChannel(channel: string): void {
    this.httpManagerSignalsService.getUsersInChannel(channel);
  }

  createNotificationChannel(channel: string): void {
    this.httpManagerSignalsService.createNotificationChannel(channel);
  }

  getNotificationChannels(): void {
    this.httpManagerSignalsService.getNotificationChannels();
  }

  getTodaysNotificationChannels(): void {
    this.httpManagerSignalsService.getTodaysNotificationChannels();
  }

  subscribeToNotificationChannel(channel: string, options?: any, user?: any): void {
    this.httpManagerSignalsService.subscribeToNotificationChannel(channel, options, user);
  }

  unsubscribeFromNotificationChannel(channel: string): void {
    this.httpManagerSignalsService.unsubscribeFromNotificationChannel(channel);
  }

  sendNotification(channel: string, content: any): void {
    this.httpManagerSignalsService.sendNotification(channel, content);
  }

  // --- DB methods delegated to DatabaseManagerSignalsService ---

  getDatabaseTables() {
    return this.databaseManagerSignalsService.getDatabaseTables();
  }

  databaseExists() {
    return this.databaseManagerSignalsService.databaseExists();
  }

  hasDatabaseTable(table: string) {
    return this.databaseManagerSignalsService.hasDatabaseTable(table);
  }

  getDatabaseTable(table: string) {
    return this.databaseManagerSignalsService.getDatabaseTable(table);
  }

  getDatabaseTableSchema(table: string) {
    return this.databaseManagerSignalsService.getDatabaseTableSchema(table);
  }

  createDatabaseTable(tableDef: TableSchemaDef) {
    return this.databaseManagerSignalsService.createDatabaseTable(tableDef);
  }

  updateDatabaseTableSchema(tableDef: TableSchemaDef) {
    return this.databaseManagerSignalsService.updateDatabaseTableSchema(tableDef);
  }

  // --- localStorage methods delegated to LocalStorageSignalsManagerService ---

  createStore(store: { id?: string; name: string; data: any; options: SettingOptions }) {
    this.localStorageSignalsManagerService.createStore(store);
  }

  setStore(store: { id: string; name: string; data: any; options: SettingOptions }) {
    this.localStorageSignalsManagerService.setStore(store);
  }

  updateStore(store: { name: string; data: any }) {
    this.localStorageSignalsManagerService.updateStore(store);
  }

  deleteStore(store: { name: string }) {
    this.localStorageSignalsManagerService.deleteStore(store);
  }

  getStore(storeName: string) {
    return this.localStorageSignalsManagerService.store(storeName);
  }

}
