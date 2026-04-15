import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';

@Component({
    selector: 'app-observe-dialog',
    templateUrl: 'observe-dialog.component.html',
    imports: [
        ReactiveFormsModule,
        MatFormFieldModule,
        MatButtonModule,
        MatIconModule,
        TranslateModule,
        InvianFormSelectFieldComponent,
    ],
})
export class ObserveDialogComponent {
    public formGroup!: FormGroup;

    public closureReasonSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: 'description',
        },
        serviceParams: {
            route: 'nucleooh/categories',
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
    constructor(private matDialoRef: MatDialogRef<ObserveDialogComponent>) {
        this.initForm();
    }

    private initForm(): void {
        this.formGroup = new FormGroup({
            categories_id: new FormControl<number | null>(null, [Validators.required]),
            observation: new FormControl<string>('', [Validators.required]),
        });
    }

    public submit(): void {
        this.matDialoRef.close({
            categories_id: this.formGroup.get('categories_id')?.value,
            observation: this.formGroup.get('observation')?.value,
        });
    }
}
