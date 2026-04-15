/* eslint-disable @typescript-eslint/no-explicit-any */
import { NgClass, NgTemplateOutlet } from '@angular/common';
import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { fuseAnimations } from '@fuse/animations';
import { AvailabilityType } from '@invian/components/availability/availability-progress/availability.model';
import { InvianFilterOptionMenusComponent } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.component';
import { FilterColumns } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.model';
import { InvianFilterRangeComponent } from '@invian/components/filter-menu/filter-range/filter-range.component';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { Currencies } from '@invian/pipes/currencies/currencies.models';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { AssignedComponent } from '@modules/admin/apps/nucleooh/requests/requests-elements/faces/assigned/assigned.component';
import { defaultFacesFilters } from '@modules/admin/apps/nucleooh/requests/requests-elements/faces/faces.model';
import { GroupedComponent } from '@modules/admin/apps/nucleooh/requests/requests-elements/faces/grouped/grouped.component';
import { RequestsFacesService } from '@modules/admin/apps/nucleooh/requests/requests-elements/faces/requests-faces.service';
import { UnassignedComponent } from '@modules/admin/apps/nucleooh/requests/requests-elements/faces/unassigned/unassigned.component';
import { Request, RequestSettings } from '@modules/admin/apps/nucleooh/requests/requests.model';
import { RequestsService } from '@modules/admin/apps/nucleooh/requests/requests.service';
import {
    CampaignFaceSettings,
    FaceGroupingType,
    GROUPING_TYPES,
} from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import { UnitFacesService } from '@modules/admin/settings/inventory/faces/unit-faces.service';
import { TagsService } from '@modules/admin/settings/inventory/tags/tags.service';
import { TranslateModule } from '@ngx-translate/core';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { MinMax } from '@shared/models/simple.model';
import { PageSizeService } from '@shared/services/page-size.service';
import { StepperService } from '@shared/services/stepper.service';
import { cloneDeep, isNil, set } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

interface FacesFilters {
    element_types?: string;
    unit_types?: number;
    cities?: number;
    face_types?: number;
    tags?: number | number[];
    [key: string]: any;
}

@Component({
    selector: 'requests-faces',
    templateUrl: './faces.component.html',
    animations: [fuseAnimations],
    imports: [
        GroupedComponent,
        NgClass,
        MatProgressSpinnerModule,
        MatButtonModule,
        NgTemplateOutlet,
        MatTooltipModule,
        MatFormFieldModule,
        MatIconModule,
        MatSelectModule,
        MatButtonToggleModule,
        MatInputModule,
        ReactiveFormsModule,
        AssignedComponent,
        UnassignedComponent,
        TranslateModule,
        InvianSearchOptionComponent,
        InvianFormSelectFieldComponent,
        InvianFilterRangeComponent,
        InvianFilterOptionMenusComponent,
        InvianNumbersPipe,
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
        availability_type: AvailabilityType.PARTIAL,
    };
    /**
     * Fast filters to show in the filter menu. The advanced filters are created dynamically
     */
    public filterColumns: FilterColumns[] = [];
    public filters?: QueryParams;
    public formGroup!: FormGroup;

    public groupingTypesSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'value',
            labels: 'label',
        },
        dataSource: GROUPING_TYPES,
    };

    public availabilityDataSource = [
        {
            id: AvailabilityType.TOTAL,
            name: 'total.label',
            description: 'total.availability',
        },
        {
            id: AvailabilityType.PARTIAL,
            name: 'partial.label',
            description: 'partial.availability',
        },
    ];

    /**
     * List of faces grouped by the grouping type selected
     */
    public limitsForRanges: Record<string, MinMax> = {
        price: { min: 0, max: 0 },
        impacts: { min: 0, max: 0 },
        reproductions: { min: 0, max: 0 },
    };
    public loading = false;
    public request!: Request;
    public requestSettings!: RequestSettings;
    public searchAssigned: string | null = null;
    public searchUnassigned: string | null = null;
    public selectablesFaces = '1';
    public unassignedFacesHasBeenLoaded = false;
    public unassignedLength = 0;
    public viewFaceType: 'assigned' | 'unassigned' = 'assigned';
    public viewMode: 'map' | 'grid' | 'list' = 'list';

    public groupedValid = false;

    /**
     * Constructor
     */
    constructor(
        private requestService: RequestsService,
        public pageSizeService: PageSizeService,
        private tagsService: TagsService,
        private unitFacesService: UnitFacesService,
        public stepperService: StepperService,
        private requestFacesService: RequestsFacesService
    ) {}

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

        this.initFormGroup();
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    public hasChanges(): boolean {
        if (this.loading) return false;

        if (this.viewFaceType === 'assigned') {
            const facesChangingLockStatus = this.assignedComponent?.facesChangingLockStatus.size;
            const requestFacesBeingUnassigned = this.assignedComponent?.requestFacesBeingUnassigned.size;

            if (isNil(facesChangingLockStatus) || isNil(requestFacesBeingUnassigned)) {
                return false;
            }

            return facesChangingLockStatus + requestFacesBeingUnassigned > 0;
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

    private initFormGroup(): void {
        this.formGroup = new FormGroup({
            grouping_type: new FormControl(FaceGroupingType.FACE),
            availability_type: new FormControl(this.faceSettings.availability_type),
        });

        this.formGroup.get('availability_type')?.valueChanges.subscribe((value: string) => {
            this.faceSettings = cloneDeep(set(this.faceSettings, 'availability_type', value));
        });
    }

    private handleFaceControllers(): void {
        this.requestService.facesAssign$.pipe(takeUntil(this.onDestroy)).subscribe((faces) => {
            this.loading = false;
            if (!faces) return;
            this.assignedLength++;

            this.requestService.setRequestSettingsByKey('fullfilled.faces', this.assignedLength);

            this.requestFacesService.reloadAssignedFaces(!this.requestSettings.fullfilled.distribution);
        });

        this.requestService.facesUnassign$.pipe(takeUntil(this.onDestroy)).subscribe((faces) => {
            this.loading = false;
            if (!faces || !this.unassignedFacesHasBeenLoaded) return;
            this.unassignedLength++;

            this.faceSettings = cloneDeep(set(this.faceSettings, 'unassigned_faces', this.unassignedLength));
        });

        this.requestFacesService.changeFacesLockStatus$.pipe(takeUntil(this.onDestroy)).subscribe(() => {
            this.loading = false;
        });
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

    public onRangeSelected(value: any): void {
        this.filters = {
            ...this.filters,
            ...value,
        };
    }

    public onFilterSelected(value: FacesFilters): void {
        const tags: number[] = [];

        for (const key in value) {
            if (!isNaN(parseInt(key)) && value[key] !== null) {
                tags.push(value[key]);
            }
        }

        const filters = {
            element_types: value.element_types,
            unit_types: value.unit_types,
            cities: value.cities,
            face_types: value.face_types,
            tags: tags,
        };

        this.filters = {
            ...this.filters,
            ...filters,
        };
    }

    public onCancel(): void {
        this.requestFacesService.cancel();
    }

    public onSave(): void {
        this.loading = true;
        this.requestFacesService.save();
    }

    private newRequestHaveRelevantChanges(newRequest: Request): boolean {
        if (!this.request) return true;

        const requestKeys: string[] = ['start_date', 'finish_date', 'id'];

        return requestKeys.some((key) => (this.request as any)[key] !== (newRequest as any)[key]);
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
                this.getConfigurationSummary();
            }
            this.unassignedFacesHasBeenLoaded = true;
        }
    }

    /**
     * Create the advanced filters using the tags, the occupation and the inventory
     */
    private createAdvancedFilters(): void {
        const defaultFilters: FilterColumns[] = cloneDeep(defaultFacesFilters);

        const params = {
            fields: ['id', 'name', 'parent_id'],
            sort: { created_at: SortDirection.DESC },
            paginate: false,
        };
        this.tagsService.getAll(params).subscribe({
            next: (response) => {
                if (!response) {
                    this.filterColumns = cloneDeep(defaultFilters);
                    return;
                }

                const children = response.data.filter((tag) => tag.parent_id);
                const parents = response.data.filter((tag) => !tag.parent_id);

                parents.forEach((tag) => {
                    defaultFilters.push({
                        type: 'advanced',
                        filter: tag.id.toString() ?? '-',
                        label: tag.name ?? '-',
                        searchable: true,
                        cleanable: true,
                        multiple: false,
                        fieldConfig: {
                            value: 'id',
                            labels: 'name',
                        },
                        dataSource: children.filter((child) => child.parent_id === tag.id),
                    });
                });

                //TODO: Uncomment when the filters are ready
                // filterColumnsCopy.push({
                //     type: 'advanced',
                //     filter: 'occupation',
                //     label: 'occupied.label',
                //     searchable: false,
                //     cleanable: true,
                //     multiple: false,
                //     fieldConfig: {
                //         value: 'id',
                //         labels: 'name',
                //     },
                //     dataSource: [
                //         {
                //             id: 'partial',
                //             name: 'partial.label',
                //         },
                //         {
                //             id: 'total',
                //             name: 'total.label',
                //         },
                //     ],
                // });

                // filterColumnsCopy.push({
                //     type: 'advanced',
                //     filter: 'inventory',
                //     label: 'inventory.label',
                //     searchable: false,
                //     cleanable: true,
                //     multiple: false,
                //     fieldConfig: {
                //         value: 'id',
                //         labels: 'name',
                //     },
                //     dataSource: [
                //         {
                //             id: 'available',
                //             name: 'available.label',
                //         },
                //         {
                //             id: 'occupied',
                //             name: 'occupied.label',
                //         },
                //     ],
                // });

                this.filterColumns = cloneDeep(defaultFilters);
            },
            error: () => {
                this.filterColumns = cloneDeep(defaultFilters);
            },
        });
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
                    impacts: {
                        min: Math.floor((response.data.impacts?.min ?? 0) / 1000),
                        max: Math.floor((response.data.impacts?.max ?? 0) / 1000),
                    },
                    reproductions: response.data.reproductions ?? { min: 0, max: 0 },
                };
            },
        });
    }
}
