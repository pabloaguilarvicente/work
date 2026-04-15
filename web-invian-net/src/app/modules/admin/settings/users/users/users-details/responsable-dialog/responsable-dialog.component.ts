import { LowerCasePipe, NgStyle, NgTemplateOutlet } from '@angular/common';
import { Component, Inject, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { FuseAlertComponent } from '@fuse/components/alert';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianProgressDateComponent } from '@invian/components/progress-date/progress-date.component';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { DateFormat } from '@invian/pipes/dates/dates.models';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { CampaignsService } from '@modules/admin/cms/campaigns/campaigns.service';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { PersonService } from '@shared/services/person.service';
import { ProfileService } from '@shared/services/profile.service';
import { cloneDeep, set } from 'lodash-es';
import { catchError, concatMap, from, of, retry } from 'rxjs';

interface DialogData {
    personId: number;
    campaigns: Campaign[];
}

@Component({
    selector: 'app-responsable-dialog',
    templateUrl: './responsable-dialog.component.html',
    imports: [
        RouterLink,
        NgStyle,
        LowerCasePipe,
        NgTemplateOutlet,
        TranslateModule,
        ReactiveFormsModule,
        MatButtonModule,
        MatProgressSpinnerModule,
        MatFormFieldModule,
        MatInputModule,
        MatTabsModule,
        MatSelectModule,
        MatIconModule,
        MatDialogModule,
        MatTooltipModule,
        InvianCallbackPipe,
        FuseAlertComponent,
        InvianProgressDateComponent,
        InvianFormSelectFieldComponent,
    ],
})
export class ResponsableDialogComponent implements OnInit {
    public responsableSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            avatar: 'avatar_url',
            labels: (row) => `${row.name} ${row.lastname}`,
            settings: {
                dataSourceSearchFields: ['name', 'lastname'],
            },
        },
    };

    public formGroup: FormGroup = new FormGroup({});
    public modifiedCampaignsStatus: Map<number, boolean> = new Map<number, boolean>();
    public loading = false;

    /**
     * Constructor
     */
    constructor(
        @Inject(MAT_DIALOG_DATA) public data: DialogData,
        private matDialogRef: MatDialogRef<ResponsableDialogComponent>,
        private campaignService: CampaignsService,
        private profileService: ProfileService,
        private personService: PersonService
    ) {}

    ngOnInit(): void {
        this.data.campaigns.forEach((campaign) => {
            this.formGroup.addControl(campaign.id.toString(), new FormControl(null, [Validators.required]));
        });

        this.getSalesExecutives();
    }

    private getSalesExecutives(): void {
        this.personService
            .getPersons({
                sort: { name: SortDirection.ASC },
                fields: ['id', 'name', 'lastname', 'avatar_url'],
                contains: { fields: ['fullname'] },
                categories: this.profileService.profile.client?.settings.campaigns_categories_responsables_id,
            })
            .subscribe((response) => {
                this.responsableSelectorConfig = cloneDeep(
                    set(
                        this.responsableSelectorConfig,
                        'dataSource',
                        response.data.filter((person) => {
                            return person.id !== this.data.personId;
                        })
                    )
                );
            });
    }

    public getStatus(startDate: string, finishDate: string): string {
        const currentDate = new Date();
        const start = new Date(startDate + DateFormat.START_HOUR);
        const finish = new Date(finishDate + DateFormat.END_HOUR);

        if (currentDate > finish) {
            return 'finalized';
        }

        if (currentDate > start && currentDate < finish) {
            return 'published';
        }

        return 'pending';
    }

    public onContinue(): void {
        this.matDialogRef.close(false);
    }

    public onReplace(): void {
        this.loading = true;

        const campaignsIds = Object.keys(this.formGroup.value).map((key) => parseInt(key));

        const observables = campaignsIds.map((campaignId) => {
            return this.campaignService
                .updateCampaign(campaignId, {
                    responsable: this.formGroup.value[campaignId],
                })
                .pipe(
                    retry(1),
                    catchError(() => {
                        return of({
                            error: true,
                            data: campaignId,
                            message: '',
                            code: 0,
                        } as ResponseI);
                    })
                );
        });

        from(observables)
            .pipe(
                concatMap((observable) => {
                    return observable;
                })
            )
            .subscribe({
                next: (response) => {
                    if (response.error) {
                        this.modifiedCampaignsStatus.set(response.data, false);
                        return;
                    }
                    this.modifiedCampaignsStatus.set(response.data.id, true);

                    if (this.modifiedCampaignsStatus.size === campaignsIds.length) {
                        this.loading = false;
                        this.matDialogRef.close(true);
                    }
                },
            });
    }

    public onCancel(): void {
        this.matDialogRef.close();
    }
}
