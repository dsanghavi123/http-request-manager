import { Component, OnInit, signal, computed } from '@angular/core';
import { StoreStateManagerSignalsService } from '../../services/store-state-manager-service/store-state-manager-signals.service';
import { StateStorageOptions } from '../../services/store-state-manager-service/models/state-storage-options.model';

interface CounterState {
  count: number;
  lastUpdated: string;
  history: number[];
}

const defaultCounterState: () => CounterState = () => ({
  count: 0,
  lastUpdated: new Date().toISOString(),
  history: []
});

@Component({
  selector: 'app-store-state-signals-demo',
  template: `
    <div class="demo-container">
      <h2>Store State Manager Signals Demo</h2>
      <p>Signal-based state management with localStorage persistence</p>

      <div class="state-display">
        <h3>Current State (Signal)</h3>
        <pre>{{ stateJson() }}</pre>
      </div>

      <div class="actions">
        <button (click)="increment()">Increment</button>
        <button (click)="decrement()">Decrement</button>
        <button (click)="reset()">Reset</button>
        <button (click)="addToHistory()">Add to History</button>
      </div>

      <div class="history">
        <h3>History: {{ historyLength() }} items</h3>
        <ul>
          @for (item of history(); track item; let i = $index) {
            <li>{{ i + 1 }}. {{ item }}</li>
          }
        </ul>
      </div>
    </div>
  `,
  styles: [`
    .demo-container {
      padding: 20px;
      max-width: 600px;
      margin: 0 auto;
    }
    .state-display {
      background: #f5f5f5;
      padding: 15px;
      border-radius: 5px;
      margin: 20px 0;
    }
    pre {
      background: #fff;
      padding: 10px;
      border: 1px solid #ddd;
      border-radius: 3px;
    }
    .actions {
      display: flex;
      gap: 10px;
      margin: 20px 0;
    }
    button {
      padding: 10px 20px;
      background: #007bff;
      color: white;
      border: none;
      border-radius: 4px;
      cursor: pointer;
    }
    button:hover {
      background: #0056b3;
    }
    .history {
      margin-top: 20px;
    }
    ul {
      max-height: 200px;
      overflow-y: auto;
    }
  `]
})
export class StoreStateSignalsDemoComponent implements OnInit {

  private stateManager!: StoreStateManagerSignalsService<CounterState>;

  // Signals from service
  stateJson = signal<string>('');
  historyLength = signal<number>(0);
  history = signal<number[]>([]);

  ngOnInit() {
    const options = StateStorageOptions.adapt({
      store: 'counter-state',
      model: defaultCounterState,
      options: {
        storage: 'global',
        encrypted: false
      }
    });

    this.stateManager = new StoreStateManagerSignalsService<CounterState>();
    this.stateManager.init(options);

    // Update signals when state changes
    this.updateSignals();
  }

  private updateSignals() {
    const state = this.stateManager.data();
    if (state) {
      this.stateJson.set(JSON.stringify(state, null, 2));
      this.historyLength.set(state.history.length);
      this.history.set([...state.history]);
    }
  }

  increment() {
    const current = this.stateManager.data();
    if (current) {
      this.stateManager.updateState({
        count: current.count + 1,
        lastUpdated: new Date().toISOString()
      });
      this.updateSignals();
    }
  }

  decrement() {
    const current = this.stateManager.data();
    if (current) {
      this.stateManager.updateState({
        count: current.count - 1,
        lastUpdated: new Date().toISOString()
      });
      this.updateSignals();
    }
  }

  reset() {
    this.stateManager.resetState();
    this.updateSignals();
  }

  addToHistory() {
    const current = this.stateManager.data();
    if (current) {
      this.stateManager.updateState({
        history: [...current.history, current.count],
        lastUpdated: new Date().toISOString()
      });
      this.updateSignals();
    }
  }
}
