import { Component, Inject, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { Incidence } from '@modules/admin/dashboard/incidences/incidence.model';
import { IncidencesService } from '@modules/admin/dashboard/incidences/incidences.service';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { cloneDeep, set } from 'lodash-es';
import { concat } from 'rxjs';

@Component({
    selector: 'app-close-all-incidences-dialog',
    templateUrl: './close-all-incidences-dialog.component.html',
    imports: [
        MatButtonModule,
        MatDialogModule,
        MatProgressSpinnerModule,
        ReactiveFormsModule,
        TranslateModule,
        InvianFormSelectFieldComponent,
    ],
})
export class CloseAllIncidencesDialogComponent implements OnInit {
    public formGroup!: FormGroup;
    public loading = false;

    public configurationDiagnostic: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        serviceParams: {
            route: 'diagnostics',
            params: {
                sort: { name: SortDirection.ASC },
                paginate: false,
                fields: ['id', 'name'],
                contains: { fields: ['name'] },
            },
        },
    };

    /**
     * Constructor
     */
    constructor(
        private matDialogRef: MatDialogRef<CloseAllIncidencesDialogComponent>,
        @Inject(MAT_DIALOG_DATA) public data: Incidence[],
        private incidencesService: IncidencesService,
        private invianMessages: InvianMessagesService
    ) {}

    ngOnInit(): void {
        const typeElement = this.data && this.data.length > 0 ? this.data[0].unit.type_element : '';

        this.configurationDiagnostic = cloneDeep(
            set(this.configurationDiagnostic, 'serviceParams.params.types', ['mixed', typeElement])
        );

        this.formGroup = new FormGroup({
            diagnostics_id: new FormControl(null, [Validators.required]),
            finalize: new FormControl(true),
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public save(): void {
        if (this.formGroup.invalid || !this.formGroup.dirty || this.loading) {
            return;
        }

        if (this.data.length === 0) {
            this.matDialogRef.close(true);
            return;
        }

        this.loading = true;
        this.formGroup.disable();

        const observables = this.data.map((incidence) =>
            this.incidencesService.markAsResolved(incidence.id, this.formGroup.value)
        );

        concat(...observables).subscribe({
            complete: () => {
                this.invianMessages.success('incidences.closed');
                this.loading = false;
                this.matDialogRef.close(true);
            },
            error: () => {
                this.formGroup.enable();
                this.loading = false;
            },
        });
    }
}
