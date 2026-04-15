/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, Inject, OnInit } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { Face, IFace } from '@modules/admin/settings/inventory/faces/face.model';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ProfileService } from '@shared/services/profile.service';
import { Dictionary } from 'lodash';
import { cloneDeep, groupBy, set } from 'lodash-es';

export interface NucAssignDistributionTypeData {
    faces: IFace[] | Face[];
}

export interface NucAssignDistributionCloseValue {
    distributionTypeId: number;
    faceIds: number[];
    clientId: number;
}

@Component({
    selector: 'nuc-assign-distribution-type',
    templateUrl: './assign-distribution-type.component.html',
    imports: [
        MatButtonModule,
        MatIconModule,
        MatProgressSpinnerModule,
        TranslateModule,
        InvianFormSelectFieldComponent,
    ],
})
export class AssignDistributionTypeComponent implements OnInit {
    private facesGroupedByClient: Dictionary<IFace[] | Face[]> = {};

    public formGroup = new FormGroup<any>({});
    public loading = false;
    public distributionTypesSelector: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: (row) => {
                if (row.impact_availability) {
                    return this.translateService.instant('impact_availability.label');
                }
                return '';
            },
        },
        serviceParams: {
            route: 'nucleooh/v2/advertiser/distribution_types',
            params: {
                fields: ['id', 'name', 'impact_availability'],
            },
        },
    };
    public distributionsPerClient: any[] = [];

    /**
     * Constructor
     */
    constructor(
        @Inject(MAT_DIALOG_DATA) public data: NucAssignDistributionTypeData,
        private matDialogRef: MatDialogRef<AssignDistributionTypeComponent>,
        private translateService: TranslateService,
        private profileService: ProfileService
    ) {}

    ngOnInit(): void {
        this.facesGroupedByClient = groupBy(this.data.faces, 'client.id') as Dictionary<IFace[] | Face[]>;

        Object.keys(this.facesGroupedByClient).forEach((clientId) => {
            const blueprint = cloneDeep(this.distributionTypesSelector);
            set(blueprint, 'serviceParams.params.clients', clientId);
            set(blueprint, 'serviceParams.params.fields', ['id', 'name', 'impact_availability']);
            this.distributionsPerClient.push({
                selector: blueprint,
                clientId: clientId,
                mediaOwner: this.facesGroupedByClient[clientId][0].client?.name,
            });

            //TODO: Get the distribution type default for the client.

            const defaultOpportunityId = this.profileService.profile.clients?.find(
                (client) => client.id === Number(clientId)
            )?.options.default_distribution_type_id;

            this.formGroup.addControl(clientId, new FormControl(defaultOpportunityId, Validators.required));

            if (defaultOpportunityId) {
                this.formGroup.controls[clientId].markAsDirty();
            }
        });
    }

    public close() {
        this.matDialogRef.close();
    }

    public submit() {
        if (!this.formGroup.invalid) {
            const record: NucAssignDistributionCloseValue[] = [];
            Object.keys(this.formGroup.controls).forEach((clientId) => {
                const distributionTypeId = this.formGroup.controls[clientId].value;
                const faces = this.facesGroupedByClient[clientId] as IFace[] | Face[];
                const faceIds = faces.map((face) => face.id);
                record.push({
                    distributionTypeId,
                    faceIds,
                    clientId: Number(clientId),
                });
            });

            this.matDialogRef.close(record);
        }
    }
}
