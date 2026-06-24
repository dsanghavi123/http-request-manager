import { HTTP_INTERCEPTORS } from '@angular/common/http';
import { ModuleWithProviders, NgModule } from '@angular/core';


import { WithCredentialsInterceptor, RequestHeadersInterceptor } from './interceptors';
import { TranslateModule } from '@ngx-translate/core';

import { CommonModule } from '@angular/common';

import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatMenuModule } from '@angular/material/menu';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatTableModule } from '@angular/material/table';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatCardModule } from '@angular/material/card';
import { ProxyDebuggerInterceptor } from './interceptors/proxy-debugger.interceptor';
import { MatTabsModule } from '@angular/material/tabs';

import { ConfigOptions } from './models/config-options.model';
import { CONFIG_SETTINGS_TOKEN } from './models/config-token.model';
import { HTTPManagerService } from './services/request-manager-services/http-manager.service';
import { LocalStorageManagerService } from './services/local-storage-manager-service/local-storage-manager.service';

import { FileDownloaderModule } from './http-request-services-demo/request-manager-demo/file-downloader/file-download.module';
import { ToastMessageModule, ToastMessageService } from '@HDCA-ANALYTICS/toast-message';

// Message Display System
import { MessageDisplayRouterService, SnackbarStrategy } from './message-display';

// Fix: Import components directly instead of from public-api to avoid circular dependency
import { HttpRequestServicesDemoComponent } from './http-request-services-demo/http-request-services-demo.component';
import { DatabaseDataDemoComponent } from './http-request-services-demo/database-data-demo/database-data-demo.component';
import { LocalStorageDemoComponent } from './http-request-services-demo/local-storage-demo/local-storage-demo.component';
import { RequestManagerDemoComponent } from './http-request-services-demo/request-manager-demo/request-manager-demo.component';
import { RequestManagerStateDemoComponent } from './http-request-services-demo/request-manager-state-demo/request-manager-state-demo.component';

import { LocalStorageSignalsDemoComponent } from './http-request-services-demo/local-storage-signals-demo/local-storage-signals-demo.component';
import { RequestManagerWsDemoComponent } from './http-request-services-demo/request-manager-ws-demo/request-manager-ws-demo.component';
import { RequestSignalsManagerDemoComponent } from './http-request-services-demo/request-signals-manager-demo/request-signals-manager-demo.component';
import { StoreStateManagerDemoComponent } from './http-request-services-demo/store-state-manager-demo/store-state-manager-demo.component';

import { WsDataControlComponent } from './http-request-services-demo/request-manager-ws-demo/components/ws-data-control/ws-data-control.component';
import { WsMessagingComponent } from './http-request-services-demo/request-manager-ws-demo/components/ws-messaging/ws-messaging.component';
import { WsNotificationsComponent } from './http-request-services-demo/request-manager-ws-demo/components/ws-notifications/ws-notifications.component';
import { WsAiMessagingComponent } from './http-request-services-demo/request-manager-ws-demo/components/ws-ai-messaging/ws-ai-messaging.component';
import { WsChatsComponent } from './http-request-services-demo/request-manager-ws-demo/components/ws-chats/ws-chats.component';
import { RequestManagerBasicDemoComponent } from './http-request-services-demo/request-manager-basic-demo/request-manager-basic-demo.component';
import { UploadDemoComponent } from './http-request-services-demo/upload-demo/upload-demo.component';

// import { MessengerChatModule } from 'src/app/components/messenger-chat/messenger-chat.module';
// import { StoreStateManagerModule } from "src/app/beta_components/store-state-manager/store-state-manager.module";


@NgModule({
  imports: [
    CommonModule,
    ToastMessageModule,
    FormsModule,
    ReactiveFormsModule,
    MatButtonModule,
    MatTabsModule,
    MatSelectModule,
    MatChipsModule,
    MatMenuModule,
    MatIconModule,
    MatTableModule,
    MatButtonToggleModule,
    MatAutocompleteModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
    MatSlideToggleModule,
    MatDividerModule,
    MatFormFieldModule,
    MatInputModule,
    MatToolbarModule,
    MatSlideToggleModule,
    TranslateModule.forRoot(),
    MatSidenavModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatCardModule,
    FileDownloaderModule,
    // MessengerChatModule,
    // StoreStateManagerModule
],
  declarations: [
    RequestManagerBasicDemoComponent,
    HttpRequestServicesDemoComponent,
    RequestManagerStateDemoComponent,
    RequestManagerDemoComponent,
    RequestSignalsManagerDemoComponent,
    LocalStorageDemoComponent,
    LocalStorageSignalsDemoComponent,
    RequestManagerWsDemoComponent,
    StoreStateManagerDemoComponent,
    DatabaseDataDemoComponent,
    WsDataControlComponent,
    WsMessagingComponent,
    WsNotificationsComponent,
    WsAiMessagingComponent,
    WsChatsComponent,
    UploadDemoComponent,
  ],
  exports: [
    HttpRequestServicesDemoComponent,
    UploadDemoComponent,
  ],
  providers: [
    { provide: HTTP_INTERCEPTORS, useClass: WithCredentialsInterceptor, multi: true },
    { provide: HTTP_INTERCEPTORS, useClass: RequestHeadersInterceptor, multi: true },
    { provide: HTTP_INTERCEPTORS, useClass: ProxyDebuggerInterceptor, multi: true },
    { provide: CONFIG_SETTINGS_TOKEN, useValue: ConfigOptions.adapt() },
    HTTPManagerService, LocalStorageManagerService,
    ToastMessageService,
    MessageDisplayRouterService,
    SnackbarStrategy
  ],
})
export class HttpRequestManagerModule {

  static forRoot(config: ConfigOptions = ConfigOptions.adapt()): ModuleWithProviders<HttpRequestManagerModule> {
    return {
      ngModule: HttpRequestManagerModule,
      providers: [
        { provide: CONFIG_SETTINGS_TOKEN, useValue: ConfigOptions.adapt(config) },
        HTTPManagerService, LocalStorageManagerService //all services that need access to config
      ],
    };
    }

}


