import { Component, Input } from '@angular/core';
import { AssignedComponent } from '@modules/admin/apps/nucleooh_v2/settings/general/forms/details/inputs/assigned/assigned.component';
import { UnassignedComponent } from '@modules/admin/apps/nucleooh_v2/settings/general/forms/details/inputs/unassigned/unassigned.component';
import { Subject } from 'rxjs';

@Component({
    selector: 'nucleooh-settings-forms-inputs',
    templateUrl: './inputs.component.html',
    imports: [UnassignedComponent, AssignedComponent],
})
export class InputsComponent {
    @Input() formId!: number;

    public subjectAssigned = new Subject<void>();
    public subjectUnassigned = new Subject<void>();

    public onReload(): void {
        this.subjectAssigned.next();
        this.subjectUnassigned.next();
    }
}
