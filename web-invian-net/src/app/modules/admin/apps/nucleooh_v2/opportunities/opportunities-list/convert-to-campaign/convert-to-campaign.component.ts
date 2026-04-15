/* eslint-disable @typescript-eslint/no-explicit-any */
import { Clipboard } from '@angular/cdk/clipboard';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, Inject, OnInit } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { FuseAlertComponent } from '@fuse/components/alert';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { OpportunitiesDistributionService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/opportunities-distribution.service';
import { OpportunitiesFacesService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/faces/opportunities-faces.service';
import { AffectedFacesListComponent } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-list/affected-faces-list/affected-faces-list.component';
import { ConvertToCampaignFaceError } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-list/convert-to-campaign/convert-to-campaign.model';
import { FacesErrorListComponent } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-list/faces-error-list/faces-error-list.component';
import { OpportunitiesService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities.service';
import { Opportunity } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunity.model';
import { OpportunityLockedFaceType } from '@modules/admin/apps/nucleooh_v2/settings/general/opportunity-types/opportunity-types.model';
import { AvailabilityService } from '@modules/admin/cms/availability/availability.service';
import { CampaignsFacesService } from '@modules/admin/cms/campaigns/campaigns-elements/faces/campaigns-faces.service';
import { CampaignFace } from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { removeNulls } from '@shared/functions/remove-nulls';
import { SortDirection } from '@shared/models/query-params';
import { ProfileService } from '@shared/services/profile.service';
import { concat, finalize, tap } from 'rxjs';

@Component({
    selector: 'app-convert-to-campaign',
    templateUrl: './convert-to-campaign.component.html',
    imports: [
        MatButtonModule,
        MatIconModule,
        MatDialogModule,
        MatProgressSpinnerModule,
        MatTooltipModule,
        TranslateModule,
        FuseAlertComponent,
        InvianFormSelectFieldComponent,
        FacesErrorListComponent,
        AffectedFacesListComponent,
    ],
})
export class ConvertToCampaignDialogComponent implements OnInit {
    private datasource: ConvertToCampaignFaceError[] = [];

    public formGroup!: FormGroup;
    protected loading = false;
    protected affectedFaces: CampaignFace[] = [];
    protected error: HttpErrorResponse | null = null;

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
        private clipboard: Clipboard,
        private translateService: TranslateService,
        private matDialoRef: MatDialogRef<ConvertToCampaignDialogComponent>,
        @Inject(MAT_DIALOG_DATA) public data: Opportunity,
        private opportunitiesService: OpportunitiesService,
        private invianMessages: InvianMessagesService,
        private profileService: ProfileService,
        private campaignsFacesService: CampaignsFacesService,
        private opportunitiesFacesService: OpportunitiesFacesService,
        private opportunitiesDistributionService: OpportunitiesDistributionService,
        private availabilityService: AvailabilityService
    ) {}

    ngOnInit(): void {
        this.initForm(this.data);
        this.getOpportunityFaces();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private initForm(opportunity: Opportunity) {
        this.formGroup = new FormGroup({
            opportunities_id: new FormControl<number>(opportunity.id, [Validators.required]),
            responsable: new FormControl<number | null>(null),
            operation_types_id: new FormControl<number | null>(null),
        });

        if (!opportunity.operation) {
            this.formGroup.get('operation_types_id')?.setValidators([Validators.required]);
        }

        if (!opportunity.responsable) {
            this.formGroup.get('responsable')?.setValidators([Validators.required]);
        }
    }

    private getOpportunityFaces(): void {
        if (
            !this.data.type.options.faces_lock_type ||
            this.data.type.options.faces_lock_type !== OpportunityLockedFaceType.PRIORITY_DEAL ||
            (this.data.total.faces_static === 0 && this.data.total.faces_digital === 0)
        ) {
            return;
        }

        this.loading = true;

        // Obtengo las caras de la oportunidad
        const params = {
            fields: ['id', 'face.id', 'face.type_element'],
            sort: { id: SortDirection.DESC },
            paginate: false,
            opportunities: this.data.id,
        };
        this.opportunitiesFacesService.getAll(params).subscribe({
            next: (response) => {
                if (response.data.length > 0) {
                    const grouped = response.data.reduce(
                        (acc, item) => {
                            const type = item.face.type_element!;
                            const id = item.face.id;

                            if (!acc[type]) acc[type] = [];
                            acc[type].push(id);

                            return acc;
                        },
                        {} as Record<string, number[]>
                    );

                    const static_faces = grouped['static'] ?? [];
                    const digital_faces = grouped['digital'] ?? [];

                    if (digital_faces.length > 0) {
                        this.getDistributionAndAvailability(static_faces, digital_faces);
                    } else {
                        this.getAffectedFaces(static_faces);
                    }
                } else {
                    this.loading = false;
                }
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    private getDistributionAndAvailability(staticFaceIds: number[], digitalFaceIds: number[]): void {
        const observables = [];

        let distribution: Record<number, number>;
        let availavility: Record<number, number>;

        observables.push(
            this.opportunitiesDistributionService
                .getAll({
                    fields: ['id', 'duration', 'sale_value', 'face.id'],
                    sort: { id: SortDirection.DESC },
                    paginate: false,
                    opportunities: this.data.id,
                    faces: digitalFaceIds,
                })
                .pipe(
                    tap((response) => {
                        // ID de cara por segundos requeridos
                        distribution = response.data.reduce(
                            (acc, item) => {
                                const faceId = item.face.id;
                                const value = (item.duration ?? 0) * item.sale_value;
                                acc[faceId] = (acc[faceId] ?? 0) + value;
                                return acc;
                            },
                            {} as Record<number, number>
                        );
                    })
                )
        );

        observables.push(
            this.availabilityService
                .getFacesAvailability({
                    fields: ['id', 'units_faces_id', 'available_seconds'],
                    sort: { id: SortDirection.DESC },
                    paginate: false,
                    ranges: {
                        start: this.data.start_date,
                        end: this.data.finish_date,
                    },
                    faces: digitalFaceIds,
                })
                .pipe(
                    tap((response) => {
                        // ID de cara por segundos disponibles
                        availavility = response.data.reduce(
                            (acc, item) => {
                                const faceId = item.units_faces_id;
                                acc[faceId] = Math.max(acc[faceId] ?? 0, item.available_seconds);
                                return acc;
                            },
                            {} as Record<number, number>
                        );
                    })
                )
        );

        concat(...observables).subscribe({
            complete: () => {
                const incompatibleFaceIds = Object.keys(distribution)
                    .filter((id) => (distribution[Number(id)] ?? 0) > (availavility[Number(id)] ?? 0))
                    .map((id) => Number(id));

                this.getAffectedFaces([...staticFaceIds, ...incompatibleFaceIds]);
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    private getAffectedFaces(faceIds: number[]): void {
        // Obtengo las caras de las campañas afectadas
        const params = {
            fields: [],
            sort: { 'campaign.id': SortDirection.DESC },
            paginate: false,
            ranges: {
                start: this.data.start_date,
                end: this.data.finish_date,
            },
            faces: faceIds,
        };
        this.campaignsFacesService.getCampaignsUnitsFaces(params).subscribe({
            next: (response) => {
                this.affectedFaces = response.data;
                this.loading = false;
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    private get formControls(): any {
        return this.formGroup.controls;
    }

    public onSave(): void {
        this.formGroup.disable();
        this.error = null;

        const params = this.formGroup.getRawValue();

        if (this.affectedFaces.length > 0) {
            params.affected_campaigns = [];
            params.affected_campaigns_faces_ids = [];

            this.affectedFaces.forEach((item) => {
                params.affected_campaigns.push({
                    campaigns_id: item.campaign.id,
                    units_faces_id: item.face.id,
                });
                params.affected_campaigns_faces_ids.push(item.id);
            });
        }

        this.opportunitiesService.convertToCampaign(removeNulls(params)).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.formGroup.enable();
                this.matDialoRef.close(true);
            },
            error: (error: HttpErrorResponse) => {
                this.formGroup.enable();

                this.invianMessages.error(error.error?.message || error.message);

                if (error.status === 406) {
                    this.error = error;
                }
            },
        });
    }

    public onCopyErrorData(): void {
        this.translateService
            .get([
                'opportunity.label',
                'advertiser.label',
                'start_date.label',
                'end_date.label',
                'opportunity_type.label',
                'faces.without_availability.label',
            ])
            .pipe(
                finalize(() => {
                    this.invianMessages.success('copy_to_clipboard.copied');
                })
            )
            .subscribe((translations: Record<string, string>) => {
                let text = `${translations['opportunity.label']}: ${this.data.name}\n`;
                text += `${translations['advertiser.label']}: ${this.data.advertiser?.name}\n`;
                text += `${translations['start_date.label']}: ${this.data.start_date}\n`;
                text += `${translations['end_date.label']}: ${this.data.finish_date}\n`;
                text += `${translations['opportunity_type.label']}: ${this.data.type.name}\n`;

                text += `${translations['faces.without_availability.label']}: \n`;

                // TODO: CAMBIAR PROCEDENCIA DE DATOS
                this.datasource.forEach((face, index) => {
                    text += `${index + 1}. ${face.unit.name} | ${face.face.type?.name} | ${face.city.name}\n\n`;
                });

                this.clipboard.copy(text);
            });
    }
}
