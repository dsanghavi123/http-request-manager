import { Component, inject, OnInit } from '@angular/core';
import { RandomNumber } from '../../services/utils/encryption/random';
import { SettingsStateService } from './services/settings-state.service';

@Component({
    selector: 'app-store-state-manager-demo',
    templateUrl: './store-state-manager-demo.component.html',
    styleUrls: ['./store-state-manager-demo.component.css'],
    providers: [SettingsStateService],
    standalone: false
})
export class StoreStateManagerDemoComponent implements OnInit {

  settingsStateService = inject(SettingsStateService)
  dataState$ = this.settingsStateService.data$

  dataEnum$ = this.settingsStateService.getEnum_1()

  ngOnInit() {
  }

  onUpdateEnum_1() {
    const rnd = RandomNumber(1000, 9999)
    this.settingsStateService.updateEnum_1({enum_1: [{ users: [1,2,3, rnd], random: rnd }]})
  }

  onUpdateEnum_2() {
    const rnd = RandomNumber(1000, 9999)
    this.settingsStateService.updateEnum_2({enum_2: [{ users: [1,2,3, rnd], random: rnd }]})
  }

  onGetEnum_1() {
    this.settingsStateService.getEnum_1().subscribe(data => console.log('DUMP:', data))
  }

}
