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

@Component({
    selector: 'app-mark-as-resolved-dialog',
    templateUrl: './mark-as-resolved-dialog.component.html',
    imports: [
        MatButtonModule,
        MatDialogModule,
        MatProgressSpinnerModule,
        ReactiveFormsModule,
        TranslateModule,
        InvianFormSelectFieldComponent,
    ],
})
export class MarkAsResolvedDialogComponent implements OnInit {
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
        private matDialogRef: MatDialogRef<MarkAsResolvedDialogComponent>,
        @Inject(MAT_DIALOG_DATA) public data: Incidence,
        private incidencesService: IncidencesService,
        private invianMessages: InvianMessagesService
    ) {}

    ngOnInit(): void {
        this.configurationDiagnostic = cloneDeep(
            set(this.configurationDiagnostic, 'serviceParams.params.types', ['mixed', this.data.unit.type_element])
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

        this.loading = true;
        this.formGroup.disable();

        this.incidencesService.markAsResolved(this.data.id, this.formGroup.value).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.loading = false;
                this.matDialogRef.close(response);
            },
            error: () => {
                this.formGroup.enable();
                this.loading = false;
            },
        });
    }
}
