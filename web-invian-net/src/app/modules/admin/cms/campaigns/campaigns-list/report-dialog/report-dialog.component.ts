import { Component, Inject } from '@angular/core';
import { FormControl, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { TranslateModule } from '@ngx-translate/core';
import { BasicSelector } from '@shared/models/simple.model';

@Component({
    selector: 'app-report-dialog',
    templateUrl: './report-dialog.component.html',
    standalone: true,
    imports: [MatButtonModule, MatDialogModule, TranslateModule, InvianFormSelectFieldComponent],
})
export class ReportDialogComponent {
    public typeFormControl = new FormControl<string | null>('campaigns_arts_faces', Validators.required);

    public typeSelectorConfig: SelectorConfig<BasicSelector<string>> = {
        fieldConfig: {
            value: 'value',
            labels: 'label',
        },
        dataSource: [
            {
                value: 'campaigns',
                label: 'basic_information.label',
            },
            {
                value: 'campaigns_arts',
                label: 'basic_information.and_arts',
            },
            {
                value: 'campaigns_faces',
                label: 'basic_information.and_faces',
            },
            {
                value: 'campaigns_arts_faces',
                label: 'basic_information.and_distribution',
            },
        ],
    };

    /**
     * Constructor
     */
    constructor(
        @Inject(MAT_DIALOG_DATA) public data: Campaign | undefined,
        private matDialogRef: MatDialogRef<ReportDialogComponent>
    ) {}

    public cancel(): void {
        this.matDialogRef.close();
    }

    public submit(): void {
        this.matDialogRef.close(this.typeFormControl.value);
    }
}
