/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, Inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { Request } from '@modules/admin/apps/nucleooh/requests/requests.model';
import { RequestsService } from '@modules/admin/apps/nucleooh/requests/requests.service';
import { TranslateModule } from '@ngx-translate/core';
import { removeNulls } from '@shared/functions/remove-nulls';
import { SortDirection } from '@shared/models/query-params';
import { ProfileService } from '@shared/services/profile.service';

@Component({
    selector: 'app-convert-dialog',
    templateUrl: 'convert-dialog.component.html',
    imports: [
        ReactiveFormsModule,
        MatButtonModule,
        TranslateModule,
        MatProgressSpinnerModule,
        MatFormFieldModule,
        MatInputModule,
        InvianFormSelectFieldComponent,
    ],
})
export class ConvertDialogComponent {
    public formGroup!: FormGroup;
    public loading = false;

    public operationSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: 'description',
        },
        serviceParams: {
            route: 'types/operations',
            params: {
                fields: ['id', 'name', 'description'],
                contains: { fields: ['name'] },
                sort: { name: SortDirection.ASC },
                paginate: false,
            },
        },
    };

    public responsableSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            avatar: 'avatar_url',
            labels: (row) => `${row.name} ${row.lastname}`,
            captions: 'email',
        },
        serviceParams: {
            route: 'persons',
            params: {
                fields: ['id', 'name', 'lastname', 'email', 'avatar_url', 'user.id'],
                contains: { fields: ['fullname', 'email'] },
                sort: { name: SortDirection.ASC },
                categories: this.profileService.profile.client?.settings.campaigns_categories_responsables_id,
            },
        },
    };

    /**
     * Constructor
     */
    constructor(
        private matDialoRef: MatDialogRef<ConvertDialogComponent>,
        @Inject(MAT_DIALOG_DATA) public data: Request,
        private requestService: RequestsService,
        private invianConfirmation: InvianConfirmationService,
        private invianMessages: InvianMessagesService,
        private profileService: ProfileService
    ) {
        this.initForm(data);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private initForm(requests: Request) {
        this.formGroup = new FormGroup({
            requests_id: new FormControl<number>(requests.id, [Validators.required]),
            responsable: new FormControl<number | null>(null, [Validators.required]),
            types_operations_id: new FormControl<number | null>(null, [Validators.required]),
            contract_code: new FormControl<string | null>(null, [Validators.nullValidator]),
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public get formControls(): any {
        return this.formGroup.controls;
    }

    public onSave() {
        this.invianConfirmation
            .ensureAction()
            .afterClosed()
            .subscribe((response) => {
                if (response === 'confirmed') {
                    this.loading = true;
                    this.formGroup.disable();
                    const formValues = this.formGroup.getRawValue();

                    this.requestService.addRequestCampaign(removeNulls(formValues)).subscribe({
                        next: (response) => {
                            this.invianMessages.success(response.message);
                            this.matDialoRef.close(true);
                        },
                        error: () => {
                            this.loading = false;
                            this.formGroup.enable();
                        },
                    });
                }
            });
    }
}
