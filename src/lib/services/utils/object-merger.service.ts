import { Inject, Injectable, Optional, inject } from '@angular/core';

import { ApiRequest } from '../request-manager-state-service/models';
import { SettingOptions } from '../local-storage-manager-service';
import { UtilsService } from './utils.service';

import { CONFIG_SETTINGS_TOKEN } from '../../models/config-token.model';
import { ConfigHTTPOptions, ConfigOptions, LocalStorageOptions } from '../request-manager-services';

@Injectable({
  providedIn: 'root'
})
export class ObjectMergerService {

  utils = inject(UtilsService);

  constructor(@Inject(CONFIG_SETTINGS_TOKEN) @Optional() private configOptions?: ConfigOptions) {
      if (!this.configOptions) this.configOptions = ConfigOptions.adapt()
   }

  mergeOptions(options = ApiRequest.adapt()) {

    const configForRoot = (this.configOptions?.httpRequestOptions) ? this.configOptions.httpRequestOptions : ConfigHTTPOptions.adapt()
    const mergedOptions = ApiRequest.adapt(options)

    mergedOptions.server = (options && options.server === '') ? configForRoot?.server || '' : options.server

    mergedOptions.path = [ ...options.path || [], ...configForRoot?.path || [] ]

    mergedOptions.headers = { ...options.headers || {}, ...configForRoot?.headers || {} }

    mergedOptions.retry = (options && (options?.retry?.times !== 0 || options?.retry?.delay !== 3)) ? options.retry : configForRoot?.retry || { times: 0, delay: 3 };

    mergedOptions.polling = (options && options?.polling !== 0) ? options.polling : configForRoot?.polling || 0;

    mergedOptions.displayError = (options && options?.displayError) ? options.displayError : configForRoot?.displayError || false;

    mergedOptions.stream = (options && options?.stream) ? options.stream : configForRoot?.stream || false;

    return mergedOptions;

  }

  mergeStorageOptions(options = SettingOptions.adapt()) {

    const configForRoot = (this.configOptions?.LocalStorageOptions) ? this.configOptions.LocalStorageOptions : LocalStorageOptions.adapt()
    const configForRootOptions = configForRoot.options || LocalStorageOptions.adapt().options

    const mergedOptions = SettingOptions.adapt(options)

    // storage type
    mergedOptions.storage = (options && (typeof options.storage !== 'undefined')) ? options.storage : (configForRootOptions?.storage ?? 0)

    // expires: prefer explicit numeric expires; if not provided, compute from expiresIn string; otherwise use config default
    // if an explicit, non-zero numeric expires is provided, use it
    if (options && (typeof options.expires !== 'undefined') && options.expires !== null && Number(options.expires) > 0) {
      mergedOptions.expires = Number(options.expires);
    } else if (options && options.expiresIn) {
      // compute numeric epoch from expiresIn string using UtilsService if available
      try {
        mergedOptions.expires = this.utils ? this.utils.expires(options.expiresIn) : 0;
      } catch {
        mergedOptions.expires = 0;
      }
    } else {
      mergedOptions.expires = configForRootOptions?.expires ?? 0;
    }

    // keep expiresIn string if explicitly provided, otherwise use config default
    mergedOptions.expiresIn = (options && (typeof options.expiresIn !== 'undefined')) ? options.expiresIn : (configForRootOptions?.expiresIn || '')

    mergedOptions.encrypted = (options && (typeof options.encrypted !== 'undefined')) ? options.encrypted : (configForRootOptions?.encrypted || false)

    return mergedOptions;

  }

}
