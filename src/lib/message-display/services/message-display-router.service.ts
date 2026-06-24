import { Injectable, inject } from '@angular/core';
import { IDisplayStrategy } from '../models/display-strategy.interface';
import { DisplayRule } from '../models/display-rule.interface';
import { CommunicationMessage } from '../models/communication-message.model';
import { defaultDisplayRules } from '../rules/default-display-rules';
import { SnackbarStrategy } from '../strategies/snackbar.strategy';

@Injectable({ providedIn: 'root' })
export class MessageDisplayRouterService {

  private snackbarStrategy = inject(SnackbarStrategy);

  // All available strategies
  private strategies: IDisplayStrategy[] = [
    this.snackbarStrategy
    // DialogStrategy will be added in Phase 2
    // CarouselStrategy will be added in Phase 3
  ];

  // Rules are evaluated in order - first match wins
  private rules: DisplayRule[] = defaultDisplayRules;

  display(message: CommunicationMessage): void {
    console.log('📨 MessageDisplayRouterService: Processing message:', message);

    // Find FIRST matching rule (order matters!)
    const matchingRule = this.rules.find(rule => rule.match(message));

    // Get the rule (will be 'default' if nothing else matches)
    const rule = matchingRule || this.rules[this.rules.length - 1];

    console.log(`🎯 MessageDisplayRouterService: Matched rule '${rule.id}' (${rule.name})`);
    console.log(`   → Display type: ${rule.display.type}`);

    // Get strategy for the display type
    const strategy = this.strategies.find(s => s.name === rule.display.type);

    if (!strategy) {
      console.warn(`⚠️ MessageDisplayRouterService: No strategy found for type '${rule.display.type}', falling back to snackbar`);
      // Fallback to snackbar if strategy not found
      this.snackbarStrategy.display(message, rule.display);
      return;
    }

    // Execute display
    console.log(`🚀 MessageDisplayRouterService: Executing ${strategy.name} strategy`);
    strategy.display(message, rule.display);
  }

  registerStrategies(strategies: IDisplayStrategy[]): void {
    strategies.forEach(strategy => {
      if (!this.strategies.find(s => s.name === strategy.name)) {
        this.strategies.push(strategy);
        console.log(`✅ Registered strategy: ${strategy.name}`);
      }
    });
  }

  setRules(rules: DisplayRule[]): void {
    this.rules = rules;
    console.log(`📋 MessageDisplayRouterService: Rules updated (${rules.length} rules)`);
  }
}
