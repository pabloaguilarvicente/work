import { Component, EventEmitter, Input, Output } from '@angular/core';
import { AssignedUnitTypesComponent } from '@modules/admin/apps/nucleooh_v2/settings/general/opportunity-types/details/unit-types/assigned-unit-types/assigned-unit-types.component';
import { UnassignedUnitTypesComponent } from '@modules/admin/apps/nucleooh_v2/settings/general/opportunity-types/details/unit-types/unassigned-unit-types/unassigned-unit-types.component';

@Component({
    selector: 'nucleooh-settings-unit-types',
    templateUrl: './unit-types.component.html',
    standalone: true,
    imports: [UnassignedUnitTypesComponent, AssignedUnitTypesComponent],
})
export class UnitTypesComponent {
    @Input() public id?: number;

    @Output() public resultsLength = new EventEmitter<number>();
}
