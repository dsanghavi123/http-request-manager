import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { HTTPManagerService, ApiRequest } from '../../../services';
import { environment } from 'src/environments/environment';
import { BehaviorSubject, filter, take } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class JwtTokenService extends HTTPManagerService<any> {

  options = ApiRequest.adapt({
    server: environment.baseUrl,
    path: ['jwt'],
  });

  private _token = ''
  private _tokenSubject = new BehaviorSubject<string>('');
  public token$ = this._tokenSubject.asObservable();

  get token() {
    return this._tokenSubject.getValue();
  }

  constructor() {
    super();
    this.fetchToken();
  }

  isTokenExpired(): boolean {
    // Check if token is empty or expired
    // You may want to add actual JWT expiry checking here
    const currentToken = this._tokenSubject.getValue();
    return !currentToken || currentToken === '';
  }

  getToken(): Observable<string> {
    this.fetchToken();  // Trigger HTTP request
    // Returns Observable that emits when token arrives (non-empty)
    // Completes after first emission via take(1) in consumer
    return this.token$.pipe(
      filter(token => !!token),  // Wait until we have a non-empty token
      take(1)  // Only take first valid token
    );
  }

  fetchToken(): void {
    this.getRequest(this.options)
      .subscribe((response: any) => {
        if (response && response.token) {
          this._token = response.token;
          this._tokenSubject.next(response.token);
        }
      });
  }

  forceRefresh(): void {
    this.fetchToken();
  }


}
