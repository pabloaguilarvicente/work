/* eslint-disable @typescript-eslint/no-explicit-any */
import { NgClass, NgTemplateOutlet } from '@angular/common';
import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { fuseAnimations } from '@fuse/animations';
import { InvianFilterOptionMenusComponent } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.component';
import { FilterColumns } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.model';
import { InvianFilterSimpleMenusComponent } from '@invian/components/filter-menu/filter-simple-menus/filter-simple-menus.component';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { Currencies } from '@invian/pipes/currencies/currencies.models';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { RequestSettings } from '@modules/admin/apps/nucleooh/requests/requests.model';
import {
    CampaignFaceSettings,
    FaceGroupingType,
    GroupedFaces,
} from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import { UnitFacesService } from '@modules/admin/settings/inventory/faces/unit-faces.service';
import { GROUPING_TYPES } from '@modules/nucleooh/campaigns/campaigns.models';
import { NucleoohRequestsService } from '@modules/nucleooh/requests/nucleooh-requests.service';
import { AssignedComponent } from '@modules/nucleooh/requests/requests-elements/faces/assigned/assigned.component';
import { NucleoohFacesService } from '@modules/nucleooh/requests/requests-elements/faces/nucleooh-faces.service';
import { UnassignedComponent } from '@modules/nucleooh/requests/requests-elements/faces/unassigned/unassigned.component';
import { NucleoohRequest } from '@modules/nucleooh/requests/requests.model';
import { TranslateModule } from '@ngx-translate/core';
import { NucleoohClient } from '@shared/models/nucleooh-profile.model';
import { QueryParams } from '@shared/models/query-params';
import { MinMax } from '@shared/models/simple.model';
import { ClientsService } from '@shared/services/clients.service';
import { PageSizeService } from '@shared/services/page-size.service';
import { StepperService } from '@shared/services/stepper.service';
import { cloneDeep, isNil, set } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'nucleooh-requests-faces',
    templateUrl: './faces.component.html',
    animations: [fuseAnimations],
    imports: [
        NgTemplateOutlet,
        NgClass,
        MatButtonModule,
        MatIconModule,
        MatButtonToggleModule,
        MatTooltipModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatSelectModule,
        MatProgressSpinnerModule,
        TranslateModule,
        InvianSearchOptionComponent,
        InvianFilterSimpleMenusComponent,
        InvianFilterOptionMenusComponent,
        InvianNumbersPipe,
        AssignedComponent,
        UnassignedComponent,
    ],
})
export class FacesComponent implements OnInit, OnDestroy {
    @ViewChild(UnassignedComponent, { static: false }) unassignedComponent!: UnassignedComponent;
    @ViewChild(AssignedComponent, { static: false }) assignedComponent!: AssignedComponent;

    private onDestroy = new Subject<void>();

    public assignedLength = 0;
    /**
     * Currency to show the price
     */
    public readonly currency = Currencies.getCurrency();

    public faceSettings: CampaignFaceSettings = {
        editable: true,
        selectable_faces: '1',
    };
    /**
     * Fast filters to show in the filter menu. The advanced filters are created dynamically
     */
    public filterColumns: FilterColumns[] = [];
    public filters: QueryParams = {};
    public formGroup!: FormGroup;
    /**
     * Function to format the impressions
     * @param value : number
     * @returns : string - formatted impressions
     */
    private formatLabelImpression = (value: number) => `${value}k`;
    /**
     * Function to format the price
     * @param value : number
     * @returns : string - formatted price
     */
    private formatLabelPrice = (value: number) => Currencies.format(value, true);
    /**
     * List of faces grouped by the grouping type selected
     */
    public groupedFaces: GroupedFaces[] = [];

    public groupingTypesSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'value',
            labels: 'label',
        },
        dataSource: GROUPING_TYPES,
    };
    /**
     * List of faces grouped by the grouping type selected
     */
    public limitsForRanges: Record<string, MinMax> = {
        price: { min: 0, max: 0 },
        impacts: { min: 0, max: 0 },
        reproductions: { min: 0, max: 0 },
    };
    public loading = false;
    public request!: NucleoohRequest;
    public requestSettings!: RequestSettings;
    public searchAssigned: string | null = null;
    public searchUnassigned: string | null = null;
    public selectablesFaces = '1';
    public unassignedFacesHasBeenLoaded = false;
    public unassignedLength = 0;
    public viewFaceType: 'assigned' | 'unassigned' = 'assigned';
    public viewMode: 'map' | 'grid' | 'list' = 'list';

    public groupedValid = false;

    public clientsFilter: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        dataSource: [],
    };

    constructor(
        private requestService: NucleoohRequestsService,
        public pageSizeService: PageSizeService,
        private unitFacesService: UnitFacesService,
        public stepperService: StepperService,
        private clientService: ClientsService,
        private requestFacesService: NucleoohFacesService
    ) {
        this.formGroup = new FormGroup({
            grouping_type: new FormControl(FaceGroupingType.FACE),
        });

        const currentClientsIds = this.requestService.getMultipleMediaOwners();

        if (currentClientsIds.length === 0) return;

        const currentClients = this.clientService
            .getNucleoohClients()
            .requests.filter((client) => currentClientsIds.includes(client.id));

        this.clientsFilter = set(this.clientsFilter, 'dataSource', currentClients);

        this.formGroup.addControl('client', new FormControl());
    }

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hook methods
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.requestService.requestValue$.pipe(takeUntil(this.onDestroy)).subscribe((request) => {
            if (!request || !this.newRequestHaveRelevantChanges(request)) return;
            this.request = request;
        });

        this.requestService.requestSettingsValue$.pipe(takeUntil(this.onDestroy)).subscribe((requestSettings) => {
            this.requestSettings = requestSettings;
            this.assignedLength = this.requestSettings.fullfilled.faces;
            this.faceSettings = cloneDeep(set(this.faceSettings, 'editable', this.requestSettings.editable.faces));
        });

        this.handleFaceControllers();
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Search a value
     * @param value : string | null
     */
    public getSearch(value: string | null): void {
        if (this.viewFaceType === 'assigned') {
            this.searchAssigned = value;
        } else {
            this.searchUnassigned = value;
        }
    }

    public onCancel(): void {
        this.requestFacesService.cancel();
    }

    public onSave(): void {
        this.loading = true;
        this.requestFacesService.save();
    }

    public onFilterSelected(value: any): void {
        this.filters = {
            ...this.filters,
            ...value,
        };
    }

    public onRangeSelected(value: any, filter: string): void {
        this.filters = {
            ...this.filters,
            [filter]: value,
        };
    }

    public onGroupedFacesChange(value: any): void {
        if (value.reload) {
            this.loading = false;
            this.requestFacesService.reloadAssignedFaces(true);
        }

        this.groupedValid = value.valid;
    }

    public onViewFaceTypeChanged(value: 'assigned' | 'unassigned'): void {
        this.viewFaceType = value;
        if (this.viewFaceType === 'unassigned') {
            if (!this.unassignedFacesHasBeenLoaded) {
                this.createAdvancedFilters();
                //TODO: Uncomment when API is available
                //this.getConfigurationSummary();
            }
            this.unassignedFacesHasBeenLoaded = true;
        }
    }

    public onSelectionChange(client: NucleoohClient): void {
        this.requestService.multipleRequestValue$.pipe(takeUntil(this.onDestroy)).subscribe((value) => {
            const filters = cloneDeep(this.filters);

            if (client === null) {
                const assignedNucleoohRequests: any = {};

                this.requestService.getMultipleRequestValue().forEach((requestId) => {
                    assignedNucleoohRequests[requestId] = false;
                });
                set(filters, 'assigned_nucleooh_requests', assignedNucleoohRequests);
                const clients = this.requestService.getMultipleMediaOwners();

                set(filters, 'clients', clients);
                this.filters = cloneDeep(filters);
                return;
            }

            set(filters, 'assigned_nucleooh_requests', {
                [value[client.id]]: false,
            });

            set(filters, 'clients', client.id);

            this.filters = cloneDeep(filters);
        });
    }

    public hasChanges(): boolean {
        if (this.loading) return false;

        if (this.viewFaceType === 'assigned') {
            const requestFacesBeingUnassigned = this.assignedComponent?.requestFacesBeingUnassigned.size;

            if (isNil(requestFacesBeingUnassigned)) {
                return false;
            }

            return requestFacesBeingUnassigned > 0;
        }

        if (this.viewFaceType === 'unassigned') {
            if (this.formGroup.get('grouping_type')?.value === 'faces') {
                const rowsBeingAdded = this.unassignedComponent?.rowsBeingAdded.size;

                if (isNil(rowsBeingAdded)) return false;

                return rowsBeingAdded > 0;
            } else {
                return this.groupedValid;
            }
        }

        return false;
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private handleFaceControllers(): void {
        this.requestService.facesAssign$.pipe(takeUntil(this.onDestroy)).subscribe((faces) => {
            this.loading = false;
            this.assignedLength += faces.length;

            this.requestService.setRequestSettingsByKey('fullfilled.faces', this.assignedLength);

            this.requestFacesService.reloadAssignedFaces(!this.requestSettings.fullfilled.distribution);
        });

        this.requestService.facesUnassign$.pipe(takeUntil(this.onDestroy)).subscribe((faces) => {
            this.loading = false;
            if (!faces || !this.unassignedFacesHasBeenLoaded) return;
            this.unassignedLength++;

            this.faceSettings = cloneDeep(set(this.faceSettings, 'unassigned_faces', this.unassignedLength));
        });
    }

    private createAdvancedFilters(): void {
        const clients = this.getClientsIds();
        const defaultFilters: FilterColumns[] = [
            {
                type: 'fast',
                filter: 'element_types',
                label: 'element_type.label',
                cleanable: true,
                multiple: false,
                fieldConfig: {
                    value: 'key',
                    labels: 'name',
                },
                dataSource: [
                    {
                        key: 'static',
                        name: 'static.label',
                    },
                    {
                        key: 'digital',
                        name: 'digital.label',
                    },
                ],
            },
            {
                type: 'fast',
                filter: 'unit_types',
                label: 'unit_type.label',
                cleanable: true,
                multiple: false,
                searchable: true,
                fieldConfig: {
                    value: 'id',
                    labels: 'name',
                },
                serviceParams: {
                    route: 'nucleooh/advertisers/units/types',
                    params: {
                        fields: ['id', 'name'],
                        contains: { fields: ['name'] },
                        paginate: false,
                        clients: clients,
                    },
                },
            },
            {
                type: 'fast',
                filter: 'cities',
                label: 'city.label',
                cleanable: true,
                multiple: false,
                searchable: true,
                fieldConfig: {
                    value: 'id',
                    labels: 'name',
                },
                serviceParams: {
                    route: 'nucleooh/advertisers/l10n/cities',
                    params: {
                        fields: ['id', 'name'],
                        contains: { fields: ['name'] },
                        paginate: false,
                        clients: clients,
                    },
                },
            },
            {
                type: 'fast',
                filter: 'face_types',
                label: 'face_type.label',
                cleanable: true,
                multiple: false,
                searchable: true,
                fieldConfig: {
                    value: 'id',
                    labels: 'name',
                },
                serviceParams: {
                    route: 'nucleooh/advertisers/units/faces/types',
                    params: {
                        fields: ['id', 'name'],
                        contains: { fields: ['name'] },
                        paginate: false,
                        clients: clients,
                    },
                },
            },
        ];

        this.filterColumns = defaultFilters;
    }

    private newRequestHaveRelevantChanges(newRequest: NucleoohRequest): boolean {
        if (!this.request) return true;

        const requestKeys: string[] = ['start_date', 'finish_date', 'id'];

        return requestKeys.some((key) => (this.request as any)[key] !== (newRequest as any)[key]);
    }

    private getClientsIds(): number[] {
        if (this.requestSettings.mode === 'create') {
            if (this.formGroup.get('client')?.value) {
                return [this.formGroup.get('client')?.value];
            }

            return this.requestService.getMultipleMediaOwners();
        }

        return [this.request.client.id];
    }

    private getConfigurationSummary(): void {
        if (!this.request) return;
        const params = {
            ranges: {
                start: Dates.format(new Date(this.request!.start_date), DateFormat.DATE_01),
                end: Dates.format(new Date(this.request!.finish_date), DateFormat.DATE_01),
            },
        };
        this.unitFacesService.getConfigurationSummary(params).subscribe({
            next: (response) => {
                this.limitsForRanges = {
                    price: response.data.price ?? { min: 0, max: 0 },
                    impacts: response.data.impacts ?? { min: 0, max: 0 },
                    reproductions: response.data.reproductions ?? { min: 0, max: 0 },
                };
            },
        });
    }
}
