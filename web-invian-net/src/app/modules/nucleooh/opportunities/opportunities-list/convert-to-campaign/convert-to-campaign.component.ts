/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, Inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { OpportunitiesService } from '@modules/nucleooh/opportunities/opportunities.service';
import { Opportunity } from '@modules/nucleooh/opportunities/opportunity.model';
import { TranslateModule } from '@ngx-translate/core';
import { removeNulls } from '@shared/functions/remove-nulls';
import { SortDirection } from '@shared/models/query-params';
import { ProfileService } from '@shared/services/profile.service';

@Component({
    selector: 'nucleooh-convert-to-campaign',
    templateUrl: './convert-to-campaign.component.html',
    standalone: true,
    imports: [
        ReactiveFormsModule,
        MatFormFieldModule,
        MatButtonModule,
        MatProgressSpinnerModule,
        TranslateModule,
        InvianFormSelectFieldComponent,
    ],
})
export class NucleoohConvertToCampaignComponent {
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
        private matDialoRef: MatDialogRef<NucleoohConvertToCampaignComponent>,
        @Inject(MAT_DIALOG_DATA) public data: Opportunity,
        private opportunityService: OpportunitiesService,
        private invianConfirmation: InvianConfirmationService,
        private invianMessages: InvianMessagesService,
        private profileService: ProfileService
    ) {
        this.initForm(data);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private initForm(opportunity: Opportunity) {
        this.formGroup = new FormGroup({
            opportunities_id: new FormControl<number>(opportunity.id, [Validators.required]),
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

                    this.opportunityService.convertToCampaign(removeNulls(formValues)).subscribe({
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
