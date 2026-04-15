/* eslint-disable @typescript-eslint/no-explicit-any */
import { NgClass } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AvailabilityType } from '@invian/components/availability/availability-progress/availability.model';
import { FilterColumns } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.model';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { FaceGroupingType } from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import { GROUPING_TYPES } from '@modules/nucleooh/campaigns/campaigns.models';
import { AssignedComponent } from '@modules/nucleooh/opportunities/opportunities-elements/faces/assigned/assigned.component';
import { GroupedComponent } from '@modules/nucleooh/opportunities/opportunities-elements/faces/grouped/grouped.component';
import { OpportunitiesFacesService } from '@modules/nucleooh/opportunities/opportunities-elements/faces/opportunities-faces.service';
import { UnassignedComponent } from '@modules/nucleooh/opportunities/opportunities-elements/faces/unassigned/unassigned.component';
import { OpportunitiesService } from '@modules/nucleooh/opportunities/opportunities.service';
import { Opportunity, OpportunitySettings } from '@modules/nucleooh/opportunities/opportunity.model';
import { TranslateModule } from '@ngx-translate/core';
import { PageSizeService } from '@shared/services/page-size.service';
import { StepperService } from '@shared/services/stepper.service';
import { isNull, set } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'nucleooh-opportunities-faces',
    templateUrl: './faces.component.html',
    imports: [
        NgClass,
        MatButtonModule,
        MatIconModule,
        MatButtonToggleModule,
        MatTooltipModule,
        TranslateModule,
        InvianSearchOptionComponent,
        AssignedComponent,
        UnassignedComponent,
        GroupedComponent,
    ],
})
export class FacesComponent implements OnInit, OnDestroy {
    private onDestroy = new Subject<void>();

    protected viewMode: 'grid' | 'list' | 'map' | 'grouped' = 'list';
    public selectedClient!: number;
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
     * Fast filters to show in the filter menu. The advanced filters are created dynamically
     */
    public filterColumns: FilterColumns[] = [];

    public groupingTypesSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'value',
            labels: 'label',
        },
        dataSource: GROUPING_TYPES,
    };
    public loading = false;
    public opportunity!: Opportunity;
    public opportunitySettings!: OpportunitySettings;
    public search: Record<'assigned' | 'unassigned', string | null> = {
        assigned: null,
        unassigned: null,
    };
    public viewFaceType: 'assigned' | 'unassigned' = 'assigned';
    public resultsLength: Record<'assigned' | 'unassigned', number> = {
        assigned: 0,
        unassigned: 0,
    };

    public unassignedFacesHasBeenLoaded = false;
    public groupedType: { availability_type: AvailabilityType; face_grouping_type: FaceGroupingType } | null = null;

    constructor(
        private opportunitiesService: OpportunitiesService,
        public pageSizeService: PageSizeService,
        public stepperService: StepperService,
        private requestFacesService: OpportunitiesFacesService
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
    }

    public onViewFaceTypeChanged(value: 'assigned' | 'unassigned'): void {
        this.viewFaceType = value;

        if (this.viewFaceType === 'assigned' && this.viewMode === 'grouped') {
            this.viewMode = 'list';
        }

        if (this.viewFaceType === 'unassigned' && !isNull(this.groupedType)) {
            this.viewMode = 'grouped';
        }

        // lazy load unassigned faces
        if (this.viewFaceType === 'unassigned' && !this.unassignedFacesHasBeenLoaded) {
            this.unassignedFacesHasBeenLoaded = true;
        }
    }

    private handleFacesControllers(): void {
        this.requestFacesService.onCreate.pipe(takeUntil(this.onDestroy)).subscribe((faces) => {
            set(this.resultsLength, 'assigned', this.resultsLength.assigned + faces.length);
            if (!this.unassignedFacesHasBeenLoaded) return;
            set(this.resultsLength, 'unassigned', this.resultsLength.unassigned - faces.length);
        });

        this.requestFacesService.onDelete.pipe(takeUntil(this.onDestroy)).subscribe((value) => {
            set(this.resultsLength, 'assigned', this.resultsLength.assigned - value.length);
            if (!this.unassignedFacesHasBeenLoaded) return;
            set(this.resultsLength, 'unassigned', this.resultsLength.unassigned + value.length);
        });
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    public onGroup(event: any): void {
        if (event.face_grouping_type === FaceGroupingType.FACE) {
            this.viewMode = 'list';
            this.groupedType = null;
            return;
        }

        this.viewMode = 'grouped';
        this.groupedType = {
            availability_type: event.availability_type,
            face_grouping_type: event.face_grouping_type,
        };
    }

    private datesHasChange(value: Opportunity): boolean {
        if (!this.opportunity) return true;

        const keys: string[] = ['start_date', 'finish_date'];

        return keys.some((key) => (this.opportunity as any)[key] !== (value as any)[key]);
    }

    getSearch(search: string | null): void {
        if (this.viewFaceType === 'assigned') {
            this.search.assigned = search;
        } else {
            this.search.unassigned = search;
        }
    }
}
