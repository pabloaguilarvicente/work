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
import { BoardCampaignsService } from '@modules/admin/cms/campaigns/board-campaigns/board-campaigns.service';
import { AssignedComponent } from '@modules/admin/cms/campaigns/campaigns-elements/faces/assigned/assigned.component';
import { QuickDistributionTypeAssignDialogComponent } from '@modules/admin/cms/campaigns/campaigns-elements/faces/assigned/quick-distribution-type-assign/quick-distribution-type-assign.component';
import { CampaignsFacesService } from '@modules/admin/cms/campaigns/campaigns-elements/faces/campaigns-faces.service';
import {
    AVAILABILITY_CS,
    CampaignFaceSettings,
    FACE_DISTRIBUTION_TYPES_CS,
    FaceDistributionType,
    FaceGroupingType,
    FaceSaleType,
    GROUPED_FACES_CS,
    defaultFacesFilters,
} from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import { GroupedComponent } from '@modules/admin/cms/campaigns/campaigns-elements/faces/grouped/grouped.component';
import { UnassignedComponent } from '@modules/admin/cms/campaigns/campaigns-elements/faces/unassigned/unassigned.component';
import { Campaign, CampaignSettings } from '@modules/admin/cms/campaigns/campaigns.models';
import { CampaignsService } from '@modules/admin/cms/campaigns/campaigns.service';
import { UnitFacesService } from '@modules/admin/settings/inventory/faces/unit-faces.service';
import { TagsService } from '@modules/admin/settings/inventory/tags/tags.service';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { ServiceId } from '@shared/models/services.model';
import { MinMax } from '@shared/models/simple.model';
import { ClientsService } from '@shared/services/clients.service';
import { PageSizeService } from '@shared/services/page-size.service';
import { StepperService } from '@shared/services/stepper.service';
import { assign, cloneDeep, omit, set } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

interface FacesFilters {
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

interface Range {
    from: number;
    to: number;
}

@Component({
    selector: 'campaigns-faces',
    templateUrl: './faces.component.html',
    animations: [fuseAnimations],
    imports: [
        NgClass,
        MatButtonModule,
        MatIconModule,
        MatButtonToggleModule,
        MatTooltipModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatSelectModule,
        TranslateModule,
        InvianSearchOptionComponent,
        InvianFormSelectFieldComponent,
        InvianFilterRangeComponent,
        InvianFilterOptionMenusComponent,
        //components
        AssignedComponent,
        UnassignedComponent,
        GroupedComponent,
    ],
})
export class FacesComponent implements OnInit, OnDestroy {
    private onDestroy = new Subject<void>();
    private haveBoard = this.clientsService.services.find((service) => service.id === ServiceId.BOARD) !== undefined;

    public campaign!: Campaign;
    public campaignSettings!: CampaignSettings;

    public viewMode: 'grid' | 'list' | 'map' = 'list';
    public viewFaceType: 'assigned' | 'unassigned' | 'grouped' = 'assigned';

    public filterColumns: FilterColumns[] = [];
    public filters: FacesFilters = {};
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

    public faceSettings: CampaignFaceSettings = {
        editable: true,
        selectable_faces: '1',
        availability_type: AvailabilityType.PARTIAL,
        face_distribution_type: FaceDistributionType.AUTOMATIC,
        sale_type: FaceSaleType.SLOT,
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
        private campaignService: CampaignsService,
        private campaignFaceService: CampaignsFacesService,
        private tagsService: TagsService,
        private unitFacesService: UnitFacesService,
        private boardCampaignsService: BoardCampaignsService,
        private clientsService: ClientsService
    ) {}

    ngOnInit(): void {
        this.campaignService.campaignValue$.pipe(takeUntil(this.onDestroy)).subscribe((campaign) => {
            if (!campaign) return;
            this.campaign = campaign;
        });

        this.campaignService.campaignSettingsValue$.pipe(takeUntil(this.onDestroy)).subscribe((settings) => {
            this.campaignSettings = settings;
            this.resultsLength.assigned = settings.fullfilled.faces ?? 0;

            this.faceSettings = cloneDeep(set(this.faceSettings, 'editable', settings.editable.faces));
        });

        this.handleFaceControllers();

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

    private handleFaceControllers(): void {
        this.campaignFaceService.onCreate.pipe(takeUntil(this.onDestroy)).subscribe((faces) => {
            this.getCampaign(this.campaign!.id);

            if (!faces || faces.length === 0) return;

            this.resultsLength.assigned += faces.length;

            this.campaignService.setCampaignSettingsByKey('fullfilled.faces', this.resultsLength.assigned);
        });

        this.campaignFaceService.onDelete.pipe(takeUntil(this.onDestroy)).subscribe((faces) => {
            this.getCampaign(this.campaign!.id);

            if (!faces || !this.unassignedFacesHasBeenLoaded) return;

            this.resultsLength.unassigned += faces.length;

            this.faceSettings = cloneDeep(set(this.faceSettings, 'unassigned_faces', this.resultsLength.unassigned));
        });
    }

    private getCampaign(id: number): void {
        this.campaignService.find(id).subscribe({
            next: (response) => {
                this.campaignService.campaignNext = response.data;
                this.getBoardCampaigns();
            },
        });
    }

    /**
     * Validate if the campaign is on board
     */
    private getBoardCampaigns(): void {
        const boardCampaignData = this.boardCampaignsService.boardCampaign;

        if (
            !this.haveBoard ||
            !this.campaign ||
            this.campaign.total.faces_digital > 0 ||
            this.campaign.total.faces_static === 0 ||
            boardCampaignData
        ) {
            return;
        }

        const params = {
            fields: ['id', 'campaign_id'],
            campaigns: this.campaign.id,
            paginate: false,
        };
        this.boardCampaignsService.getAll(params).subscribe({
            next: (response) => {
                if (response.data.length > 0) {
                    this.boardCampaignsService.boardCampaign = {
                        campaign_id: response.data[0].campaign_id,
                        board_campaign_id: response.data[0].id,
                    };
                }
            },
        });
    }

    private initFormGroup(): void {
        this.formGroup = new FormGroup({
            face_distribution_type: new FormControl(FaceDistributionType.AUTOMATIC),
            grouping_type: new FormControl(FaceGroupingType.FACE),
            sale_type: new FormControl<FaceSaleType>(FaceSaleType.SLOT),
            availability_type: new FormControl(AvailabilityType.PARTIAL),
        });

        this.formGroup.get('face_distribution_type')?.valueChanges.subscribe((value: string) => {
            this.faceSettings = cloneDeep(set(this.faceSettings, 'face_distribution_type', value));
        });

        this.formGroup.get('sale_type')?.valueChanges.subscribe((value: string) => {
            this.faceSettings = cloneDeep(set(this.faceSettings, 'sale_type', value));
        });

        this.formGroup.get('availability_type')?.valueChanges.subscribe((value: string) => {
            this.faceSettings = cloneDeep(set(this.faceSettings, 'availability_type', value));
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
        if (!this.campaign) return;

        const params = {
            ranges: {
                start: Dates.format(new Date(this.campaign!.start_date), DateFormat.DATE_01),
                end: Dates.format(new Date(this.campaign!.finish_date), DateFormat.DATE_01),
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
                    reproductions: response.data.reproductions ?? { min: 0, max: 0 },
                };
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public onViewFaceTypeChanged(value: 'assigned' | 'unassigned' | 'grouped'): void {
        this.viewFaceType = value;

        if (this.viewFaceType === 'unassigned') {
            if (!this.unassignedFacesHasBeenLoaded) {
                this.createAdvancedFilters();
                this.getConfigurationSummary();
            }

            this.unassignedFacesHasBeenLoaded = true;

            if (this.formGroup.controls['sale_type'].value === FaceSaleType.SCREEN_PERCENTAGE) {
                this.formGroup.controls['sale_type'].setValue(FaceSaleType.IMPRESSION);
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

    public onDistributeDistributionType(): void {
        this.matDialog
            .open(QuickDistributionTypeAssignDialogComponent, {
                width: '100%',
                maxWidth: '900px',
                disableClose: true,
                autoFocus: false,
                data: {
                    campaignId: this.campaign.id,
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

    public onRangeSelected(value: Record<string, Range | null>): void {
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

    public onFilterSelected(value: FacesFilters): void {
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

    public onGroupedFacesChange(value: any): void {
        if (value.reload) {
            this.campaignFaceService.onCreate = [];
        }
    }
}
