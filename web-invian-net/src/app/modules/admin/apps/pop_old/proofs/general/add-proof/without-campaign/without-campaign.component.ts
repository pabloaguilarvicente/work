import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Router } from '@angular/router';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { typeImage, typeVideo } from '@invian/components/media-files/media-files.models';
import { InvianUploadComponent } from '@invian/components/upload/upload.component';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { PopLicence } from '@modules/admin/apps/pop/settings/licences/licences.model';
import { ProofGeneralService } from '@modules/admin/apps/pop_old/proofs/general/proof-general.service';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';

@Component({
    selector: 'pop-v1-general-without-campaign',
    templateUrl: './without-campaign.component.html',
    imports: [
        MatButtonModule,
        MatProgressSpinnerModule,
        ReactiveFormsModule,
        MatDialogModule,
        TranslateModule,
        InvianFormSelectFieldComponent,
        InvianUploadComponent,
    ],
})
export class WithoutCampaignComponent {
    public instructionsSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: 'description',
        },
        serviceParams: {
            route: 'instructions',
            params: {
                fields: ['id', 'name', 'description'],
                contains: { fields: ['name'] },
                sort: { name: SortDirection.ASC },
                paginate: false,
            },
        },
    };

    public allowedTypes: string[] = [...typeImage, ...typeVideo];

    public licencesSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'unit.name',
            captions: 'unit.face.type.name',
        },
        serviceParams: {
            route: 'pop/licences',
            params: {
                fields: ['id', 'unit'],
                contains: { fields: ['unit.name', 'unit.face.type.name'] },
                sort: { name: SortDirection.ASC },
            },
        },
    };

    private selectedLicence: PopLicence | null = null;
    public formGroup: FormGroup;

    public file: File | null = null;

    public onFileChange(files: File[]): void {
        this.file = files[0];
    }

    constructor(
        private router: Router,
        private proofGeneralService: ProofGeneralService,
        private invianMessages: InvianMessagesService
    ) {
        this.formGroup = new FormGroup({
            instructions_id: new FormControl('', [Validators.required]),
            licences_id: new FormControl('', [Validators.required]),
        });
    }

    public onLicenceChange(licence: PopLicence | null): void {
        this.selectedLicence = licence;
    }

    public onCancel(): void {
        this.router.navigate(['apps/pop_v1/proofs/general']);
    }

    public onSave(): void {
        if (!this.file || !this.selectedLicence) return;
        const formData = new FormData();
        formData.append('file', this.file as Blob);
        formData.append('instructions_id', this.formGroup.get('instructions_id')?.value);
        formData.append('units_faces_id', this.selectedLicence.unit.face.id + '');
        formData.append('units_id', this.selectedLicence?.unit.id + '');
        formData.append('licences_id', this.formGroup.get('licences_id')?.value);
        formData.append('captured_at', Dates.format(new Date(), DateFormat.DATETIME_01));

        this.formGroup.disable();

        this.proofGeneralService.uploadPopProof(formData).subscribe((response) => {
            this.formGroup.enable();
            this.router.navigate(['apps/pop_v1/proofs/general']);
            this.invianMessages.success(response.message);
        });
    }
}
