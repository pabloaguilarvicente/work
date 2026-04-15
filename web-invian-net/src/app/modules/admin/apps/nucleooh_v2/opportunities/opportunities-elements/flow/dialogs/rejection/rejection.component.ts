/* eslint-disable @typescript-eslint/no-explicit-any */
import { LowerCasePipe } from '@angular/common';
import { Component, Inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';

@Component({
    selector: 'app-rejection',
    templateUrl: './rejection.component.html',
    imports: [
        LowerCasePipe,
        MatButtonModule,
        MatIconModule,
        MatDialogModule,
        ReactiveFormsModule,
        TranslateModule,
        InvianFormSelectFieldComponent,
    ],
})
export class OpportunityFlowRejectionComponent {
    public formGroup!: FormGroup;

    public closureReasonSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: 'description',
        },
        serviceParams: {
            route: 'nucleooh/v2/closure_categories',
            params: {
                sort: { name: SortDirection.ASC },
                fields: ['id', 'name', 'description'],
                contains: { fields: ['name'] },
            },
        },
    };

    /**
     * Constructor
     */
    constructor(
        private matDialoRef: MatDialogRef<OpportunityFlowRejectionComponent>,
        @Inject(MAT_DIALOG_DATA) public data: any,
        private translateService: TranslateService
    ) {
        this.initForm();
    }

    private initForm(): void {
        this.formGroup = new FormGroup({
            closure_categories_id: new FormControl<number | null>(null, [Validators.required]),
            observation: new FormControl<string>(this.getObservation(), [Validators.required]),
        });
    }

    public submit(): void {
        this.matDialoRef.close(this.formGroup.value);
    }

    public getObservation(): string {
        return this.translateService.instant('flows.rejected', {
            value: this.data.flow.flow.name,
        });
    }
}
