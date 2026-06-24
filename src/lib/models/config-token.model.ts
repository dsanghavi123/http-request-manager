import { InjectionToken } from "@angular/core";
import { ConfigOptions } from "./config-options.model";

/**
 * An injection token that provides the configuration settings for the application.
 * This token can be used to inject the `ConfigSettings` instance into components or services
 * that require access to the application configuration.
 */
export const CONFIG_SETTINGS_TOKEN = new InjectionToken<ConfigOptions>('http.config');
