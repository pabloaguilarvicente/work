/* eslint-disable @typescript-eslint/no-explicit-any */
import { NgClass } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AvailabilityType } from '@invian/components/availability/availability-progress/availability.model';
import { InvianFilterOptionMenusComponent } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.component';
import { FilterColumns } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.model';
import { InvianFilterRangeComponent } from '@invian/components/filter-menu/filter-range/filter-range.component';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { Currencies } from '@invian/pipes/currencies/currencies.models';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { AssignedComponent } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/faces/assigned/assigned.component';
import { QuickDistributionTypeAssignDialogComponent } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/faces/assigned/quick-distribution-type-assign/quick-distribution-type-assign.component';
import { defaultFacesFilters } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/faces/faces.model';
import { GroupedComponent } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/faces/grouped/grouped.component';
import { OpportunitiesFacesService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/faces/opportunities-faces.service';
import { UnassignedComponent } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/faces/unassigned/unassigned.component';
import { OpportunitiesService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities.service';
import {
    Opportunity,
    OpportunityFaceSettings,
    OpportunitySettings,
} from '@modules/admin/apps/nucleooh_v2/opportunities/opportunity.model';
import {
    AVAILABILITY_CS,
    FACE_DISTRIBUTION_TYPES_CS,
    FaceDistributionType,
    FaceGroupingType,
    FaceSaleType,
    GROUPED_FACES_CS,
} from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import { UnitFacesService } from '@modules/admin/settings/inventory/faces/unit-faces.service';
import { TagsService } from '@modules/admin/settings/inventory/tags/tags.service';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { FromTo, MinMax } from '@shared/models/simple.model';
import { PageSizeService } from '@shared/services/page-size.service';
import { StepperService } from '@shared/services/stepper.service';
import { assign, cloneDeep, omit, set } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

interface Filters {
    prices_range?: Range;
    impacts_range?: Range;
    reproductions_range?: Range;
    element_types?: string;
    unit_types?: number;
    cities?: number;
    face_types?: number[];
    tags?: number | number[];
    [key: string]: any;
}

@Component({
    selector: 'opportunities-faces',
    templateUrl: './faces.component.html',
    imports: [
        NgClass,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatButtonToggleModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatSelectModule,
        TranslateModule,
        InvianFilterOptionMenusComponent,
        InvianFilterRangeComponent,
        InvianFormSelectFieldComponent,
        InvianSearchOptionComponent,
        //imports
        UnassignedComponent,
        AssignedComponent,
        GroupedComponent,
    ],
})
export class FacesComponent implements OnInit, OnDestroy {
    private onDestroy = new Subject<void>();

    public opportunity!: Opportunity;
    public opportunitySettings!: OpportunitySettings;

    public viewMode: 'grid' | 'list' | 'map' = 'list';
    public viewFaceType: 'assigned' | 'unassigned' = 'assigned';

    public filterColumns: FilterColumns[] = [];
    public filters: Filters = {};
    public formGroup!: FormGroup;
    public faceDistributionTypesSelectorConfig: SelectorConfig = FACE_DISTRIBUTION_TYPES_CS;
    public groupingTypesSelectorConfig: SelectorConfig = GROUPED_FACES_CS;
    public availabilityTypeSelectorConfig: SelectorConfig = AVAILABILITY_CS;
    public limitsForRanges: Record<string, MinMax> = {
        price: { min: 0, max: 0 },
        impacts: { min: 0, max: 0 },
        reproductions: { min: 0, max: 0 },
    };

    public search: Record<'assigned' | 'unassigned', string | null> = {
        assigned: null,
        unassigned: null,
    };
    public resultsLength: Record<'assigned' | 'unassigned', number> = {
        assigned: 0,
        unassigned: 0,
    };

    public readonly currency = Currencies.getCurrency();

    public faceSettings: OpportunityFaceSettings = {
        face_distribution_type: FaceDistributionType.AUTOMATIC,
        grouping_type: FaceGroupingType.FACE,
        sale_type: FaceSaleType.SLOT,
        availability_type: AvailabilityType.PARTIAL,
    };

    public reloadDistributionType = new Subject<void>();
    public unassignedFacesHasBeenLoaded = false;

    /**
     * Constructor
     */
    constructor(
        private matDialog: MatDialog,
        public stepperService: StepperService,
        public pageSizeService: PageSizeService,
        private opportunitiesService: OpportunitiesService,
        private opportunityFacesService: OpportunitiesFacesService,
        private unitFacesService: UnitFacesService,
        private tagsService: TagsService
    ) {}

    ngOnInit(): void {
        this.opportunitiesService.opportunity.pipe(takeUntil(this.onDestroy)).subscribe((opportunity) => {
            if (!opportunity || !this.datesHasChange) return;

            this.opportunity = opportunity;
            this.resultsLength = {
                assigned: opportunity.total.faces_digital + opportunity.total.faces_static,
                unassigned: 0,
            };
        });

        this.opportunitiesService.opportunitiesSettings.pipe(takeUntil(this.onDestroy)).subscribe((settings) => {
            this.opportunitySettings = settings;
        });

        this.handleFacesControllers();

        this.initFormGroup();

        this.createAdvancedFilters();

        this.getConfigurationSummary();
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private datesHasChange(value: Opportunity): boolean {
        if (!this.opportunity) return true;

        const keys: string[] = ['start_date', 'finish_date'];

        return keys.some((key) => (this.opportunity as any)[key] !== (value as any)[key]);
    }

    private handleFacesControllers(): void {
        this.opportunityFacesService.onCreate.pipe(takeUntil(this.onDestroy)).subscribe((faces) => {
            if (!faces || faces.length === 0) return;

            set(this.resultsLength, 'assigned', this.resultsLength.assigned + faces.length);

            if (!this.unassignedFacesHasBeenLoaded) return;
            set(this.resultsLength, 'unassigned', this.resultsLength.unassigned - faces.length);
        });

        this.opportunityFacesService.onDelete.pipe(takeUntil(this.onDestroy)).subscribe((value) => {
            set(this.resultsLength, 'assigned', this.resultsLength.assigned - value.length);
            if (!this.unassignedFacesHasBeenLoaded) return;
            set(this.resultsLength, 'unassigned', this.resultsLength.unassigned + value.length);
        });
    }

    private initFormGroup(): void {
        this.formGroup = new FormGroup({
            face_distribution_type: new FormControl<FaceDistributionType>(FaceDistributionType.AUTOMATIC),
            grouping_type: new FormControl<FaceGroupingType>(FaceGroupingType.FACE),
            sale_type: new FormControl<FaceSaleType>(FaceSaleType.SLOT),
            availability_type: new FormControl(AvailabilityType.PARTIAL),
        });
    }

    /**
     * Create the advanced filters using the tags, the occupation and the inventory
     */
    private createAdvancedFilters(): void {
        const defaultFilters = cloneDeep(defaultFacesFilters);
        // this.filterColumns = cloneDeep(defaultFilters);

        // TODO: commented until update tag usage
        const params = {
            fields: ['id', 'name', 'parent_id'],
            sort: { name: SortDirection.ASC },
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
                        multiple: true,
                        fieldConfig: {
                            value: 'id',
                            labels: 'name',
                        },
                        dataSource: children.filter((child) => child.parent_id === tag.id),
                    });
                });

                this.filterColumns = cloneDeep(defaultFilters);
            },
            error: () => {
                this.filterColumns = cloneDeep(defaultFilters);
            },
        });
    }

    private getConfigurationSummary(): void {
        if (!this.opportunity) return;

        const params = {
            ranges: {
                start: Dates.format(new Date(this.opportunity!.start_date), DateFormat.DATE_01),
                end: Dates.format(new Date(this.opportunity!.finish_date), DateFormat.DATE_01),
            },
        };
        this.unitFacesService.getConfigurationSummary(params).subscribe({
            next: (response) => {
                this.limitsForRanges = {
                    price: response.data.price ?? { min: 0, max: 0 },
                    impacts: {
                        min: Math.round(((response.data.impacts?.min ?? 0) * 24) / 1000),
                        max: Math.round(((response.data.impacts?.max ?? 0) * 24) / 1000),
                    },
                    reproductions: {
                        min: Math.round(response.data.reproductions?.min ?? 0),
                        max: Math.round(response.data.reproductions?.max ?? 0),
                    },
                };
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public onViewFaceTypeChanged(value: 'assigned' | 'unassigned'): void {
        this.viewFaceType = value;

        // lazy load unassigned faces
        if (this.viewFaceType === 'unassigned' && !this.unassignedFacesHasBeenLoaded) {
            this.unassignedFacesHasBeenLoaded = true;
        }

        if (this.viewFaceType === 'unassigned') {
            if (this.formGroup.controls['sale_type'].value === FaceSaleType.SCREEN_PERCENTAGE) {
                this.formGroup.controls['sale_type'].setValue(FaceSaleType.IMPRESSION);
                this.onFaceSettingsChanged();
            }
        }
    }

    /**
     * Search a value
     * @param search : string | null
     */
    public getSearch(search: string | null): void {
        if (this.viewFaceType === 'assigned') {
            this.search.assigned = search;
        } else {
            this.search.unassigned = search;
        }
    }

    public onFaceSettingsChanged(): void {
        this.faceSettings = this.formGroup.value;
    }

    public onDistributeDistributionType(): void {
        this.matDialog
            .open(QuickDistributionTypeAssignDialogComponent, {
                width: '100%',
                maxWidth: '900px',
                disableClose: true,
                autoFocus: false,
                data: {
                    opportunityId: this.opportunity.id,
                    size: this.resultsLength.assigned,
                },
            })
            .afterClosed()
            .subscribe((response) => {
                if (!response) return;

                setTimeout(() => {
                    this.reloadDistributionType.next();
                });
            });
    }

    public onRangeSelected(value: Record<string, FromTo<number> | null>): void {
        if (Object.values(value)[0] === null) {
            this.filters = cloneDeep(omit(this.filters, Object.keys(value)[0]));
            return;
        }

        if (Object.keys(value)[0] === 'impacts_range') {
            set(this.filters, 'impacts_range', {
                from: (value['impacts_range']!.from * 1000) / 24,
                to: (value['impacts_range']!.to * 1000) / 24,
            });
            this.filters = cloneDeep(this.filters);
            return;
        }

        assign(this.filters, value);
        this.filters = cloneDeep(this.filters);
    }

    public onFilterSelected(value: Filters): void {
        const tags: number[] = [];

        for (const key in value) {
            if (!isNaN(parseInt(key)) && value[key] !== null) {
                if (Array.isArray(value[key])) {
                    tags.push(...value[key]);
                } else {
                    tags.push(value[key]);
                }
            }
        }

        const filters = {
            element_types: value.element_types,
            unit_types: value.unit_types,
            cities: value.cities,
            face_types: value.face_types,
            tags: tags,
        };

        assign(this.filters, filters);
        this.filters = cloneDeep(this.filters);
    }
}
