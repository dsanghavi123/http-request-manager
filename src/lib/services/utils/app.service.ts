import { APP_ID, Inject, Injectable } from '@angular/core';

// Must provide a value for APP_ID in AppModule->Providers
// providers: [
//   {
//     provide: APP_ID,
//     useValue: "056991ac-3537-43ab-b5b9-83edf6554eff",
//   },

@Injectable({
  providedIn: 'root'
})
export class AppService {

  appID: string

  constructor(@Inject(APP_ID) private id: string) {
    this.appID = this.id
  }

}
