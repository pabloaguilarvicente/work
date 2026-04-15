import { DecimalPipe, NgClass } from '@angular/common';
import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTabChangeEvent, MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute, Router } from '@angular/router';
import { IDeactivateComponent } from '@core/auth/guards/deactivate.guard';
import { FuseAlertComponent } from '@fuse/components/alert';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { InvianCurrenciesPipe } from '@invian/pipes/currencies/currencies.pipe';
import Numbers from '@invian/pipes/numbers/numbers.models';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { isFinished } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-edition/opportunities-edition.helper';
import { ArtsComponent } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/arts/arts.component';
import { BasicInformationComponent } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/basic-information/basic-information.component';
import { DiscountsComponent } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/discounts/discounts.component';
import { OpportunityDiscounts } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/discounts/discounts.model';
import { OpportunitiesDiscountsService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/discounts/discounts.service';
import { DistributionComponent } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/distribution.component';
import { FacesComponent } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/faces/faces.component';
import { FlowComponent } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/flow/flow.component';
import { FlowStepService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/flow/services/flow-step.service';
import { NotificationsComponent } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/notifications/notifications.component';
import { ReportsComponent } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/reports/reports.component';
import { OpportunitiesService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities.service';
import { Opportunity, OpportunitySettings } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunity.model';
import { OpportunityTypesUnitTypesService } from '@modules/admin/apps/nucleooh_v2/settings/general/opportunity-types/details/unit-types/unit-types.service';
import { OpportunityTypesService } from '@modules/admin/apps/nucleooh_v2/settings/general/opportunity-types/opportunity-types.service';
import { TranslateModule } from '@ngx-translate/core';
import { differenceMatchPaths, objectDiff } from '@shared/functions/map-process';
import { SortDirection } from '@shared/models/query-params';
import { ProfileService } from '@shared/services/profile.service';
import { startOfDay } from 'date-fns';
import { isNil } from 'lodash-es';
import { Observable, Subject, map, takeUntil } from 'rxjs';

@Component({
    selector: 'app-opportunities-edition',
    templateUrl: './opportunities-edition.component.html',
    imports: [
        DecimalPipe,
        NgClass,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatTabsModule,
        TranslateModule,
        FuseAlertComponent,
        InvianHeaderDetailsComponent,
        InvianCallbackPipe,
        InvianCurrenciesPipe,
        // Components
        FlowComponent,
        BasicInformationComponent,
        ArtsComponent,
        FacesComponent,
        DistributionComponent,
        DiscountsComponent,
        ReportsComponent,
        NotificationsComponent,
    ],
})
export class OpportunitiesEditionComponent implements OnInit, OnDestroy, IDeactivateComponent {
    private onDestroy = new Subject<void>();

    protected opportunity?: Opportunity;
    protected opportunitySettings!: OpportunitySettings;

    @ViewChild('basicInformation', { static: false }) basicInformation?: BasicInformationComponent;
    @ViewChild('distribution', { static: false }) distribution?: DistributionComponent;

    public lazyLoaded: Record<string, boolean> = {
        faces: false,
        arts: false,
        distribution: false,
        discounts: false,
        reports: false,
    };
    public loading = false;
    public today = startOfDay(new Date());
    public opportunityDiscounts: OpportunityDiscounts | null = null;

    public isEditorAndIsApproved = false;

    /**
     * Constructor
     */
    constructor(
        public profileService: ProfileService,
        private activatedRoute: ActivatedRoute,
        private router: Router,
        private opportunitiesService: OpportunitiesService,
        private invianConfirmation: InvianConfirmationService,
        private opportunityTypesUnitTypesService: OpportunityTypesUnitTypesService,
        private opportunityTypesService: OpportunityTypesService,
        private opportunitiesDiscountsService: OpportunitiesDiscountsService,
        private flowStepService: FlowStepService
    ) {}

    ngOnInit(): void {
        this.activatedRoute.params.subscribe((params) => {
            if (!params['id']) return;

            const id = parseInt(params['id']);

            this.getOpportunity(id);
        });

        this.opportunitiesService.opportunitiesSettings.pipe(takeUntil(this.onDestroy)).subscribe((settings) => {
            this.opportunitySettings = settings;

            if (
                this.opportunity &&
                this.opportunity.total &&
                settings.fullfilled &&
                settings.fullfilled.faces != null
            ) {
                const tooltipTotal =
                    (this.opportunity.total.faces_digital ?? 0) + (this.opportunity.total.faces_static ?? 0);
                if (settings.fullfilled.faces !== tooltipTotal) {
                    this.getOpportunityTotals();
                }
            }
        });

        this.opportunitiesService.opportunity.pipe(takeUntil(this.onDestroy)).subscribe((opportunity) => {
            if (!opportunity) {
                this.loading = false;
                return;
            }

            const objDiff = objectDiff(this.opportunity, opportunity);

            if (this.opportunity === undefined || differenceMatchPaths(objDiff, ['total.*', 'status'])) {
                this.computeSettings(opportunity);
            }

            this.opportunity = opportunity;
            this.loading = false;
        });

        this.opportunitiesService.opportunityDiscounts.pipe(takeUntil(this.onDestroy)).subscribe((data) => {
            this.opportunityDiscounts = data;
        });
    }

    ngOnDestroy(): void {
        this.opportunitiesService.cleanData();
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // ----------------------------------------------------------------------------------------------------

    private isEditable(opportunity: Opportunity): boolean {
        const finished = isFinished(opportunity);

        if (finished) {
            return false;
        }

        return this.roleHasPermissionToEdit(opportunity);
    }

    private computeSettings(opportunity: Opportunity): void {
        const finished = isFinished(opportunity);

        const editable = this.isEditable(opportunity);

        // TODO: Added momentarily
        const categories = this.profileService.profile.categories.map((category) => category.id);
        if (
            opportunity?.type?.options.editors_categories?.some((category) => categories.includes(category)) &&
            opportunity.status === 'approved' &&
            isNil(opportunity.converted)
        ) {
            this.isEditorAndIsApproved = true;
        } else {
            this.isEditorAndIsApproved = false;
        }

        this.opportunitiesService.opportunitiesSettings = {
            mode: 'update',
            editable: {
                basicInformation: this.isEditorAndIsApproved || editable,
                faces: this.isEditorAndIsApproved || editable,
                arts: this.isEditorAndIsApproved || editable,
                distribution: this.isEditorAndIsApproved || editable,
                reports: this.isEditorAndIsApproved || !finished,
                notifications: this.isEditorAndIsApproved || !finished,
            },
            fullfilled: {
                faces: opportunity.total.faces_digital + opportunity.total.faces_static,
                arts: opportunity.total.arts ?? 0,
                distribution: false,
                reports: null,
                notifications: null,
            },
        };
    }

    private getOpportunity(id: number): void {
        this.loading = true;
        this.opportunitiesService.get(id).subscribe({
            next: (response) => {
                if (id !== this.opportunity?.id) {
                    // After getting a new opportunity, we clean the data and set the new opportunity.
                    // This avoid conflicts when the user navigates to another opportunity without refreshing the page or
                    // leaving the details page.
                    this.opportunitiesService.cleanData();
                }

                if (response.data.type) {
                    this.getUnitTypesOfOpportunityType(response.data.type.id);
                    this.flowStepService.checkOpportunityEditor(response.data.type);
                }

                this.opportunitiesService.opportunity = response.data;

                this.opportunitiesService.setSettingsByKey('mode', 'update');
                // Get opportunity discounts
                this.getOpportunityDiscounts(id);
            },
            error: () => {
                this.router.navigate(['/apps/nucleooh_v2/opportunities']);
            },
        });
    }

    /**
     * Get type of opportunity type units for unassigned face filter
     */
    private getUnitTypesOfOpportunityType(id?: number): void {
        if (!id) return;

        const params = {
            fields: ['id', 'unit_type.id', 'unit_type.name'],
            sort: { id: SortDirection.DESC },
            opportunity_types: id,
        };
        this.opportunityTypesUnitTypesService.getAll(params).subscribe({
            next: (response) => {
                this.opportunitiesService.unitsTypesOfOpportunityType = response.data;
            },
        });
    }

    /**
     * Get opportunity discounts
     */
    private getOpportunityDiscounts(id: number): void {
        const params = {
            opportunities: id,
        };
        this.opportunitiesDiscountsService.getAll(params).subscribe({
            next: (response) => {
                if (response.data.length > 0) {
                    this.opportunitiesService.opportunityDiscounts = response.data[0];
                } else {
                    this.opportunitiesService.opportunityDiscounts = null;
                }
            },
            error: () => {
                this.opportunitiesService.opportunityDiscounts = null;
            },
        });
    }

    private getOpportunityTotals(): void {
        if (!this.opportunity?.id) return;

        this.opportunitiesService.get(this.opportunity.id).subscribe({
            next: (response) => {
                if (response.data?.total) {
                    this.opportunity!.total = response.data.total;
                }
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public roleHasPermissionToEdit(opportunity?: Opportunity): boolean {
        if (!opportunity) return false;

        if (this.profileService.profile.id === opportunity.generated?.id) {
            return true;
        }

        if (this.profileService.profile.person.id === opportunity.responsable.id) {
            return true;
        }

        const categories = this.profileService.profile.categories.map((category) => category.id);
        if (opportunity?.type.options.editors_categories?.some((category) => categories.includes(category))) {
            return true;
        }

        return false;
    }

    /**
     * Alert User about Unsaved Changes
     */
    public canExit(): Observable<boolean> | boolean {
        if (this.basicInformation?.formGroup?.dirty || this.distribution?.hasChanges()) {
            return this.invianConfirmation
                .unsavedChanges()
                .afterClosed()
                .pipe(map((result) => result === 'confirmed'));
        } else {
            return true;
        }
    }

    public onTabChange(event: MatTabChangeEvent): void {
        switch (event.index) {
            case 0:
                this.opportunitiesService.tab = 'flow';
                break;
            case 1:
                this.opportunitiesService.tab = 'basicInfo';
                break;
            case 2:
                this.opportunitiesService.tab = 'arts';
                this.lazyLoaded['arts'] = true;
                break;
            case 3:
                this.opportunitiesService.tab = 'faces';
                this.lazyLoaded['faces'] = true;
                break;
            case 4:
                this.opportunitiesService.tab = 'distribution';
                this.lazyLoaded['distribution'] = true;
                break;
            case 5:
                this.opportunitiesService.tab = 'discounts';
                this.lazyLoaded['discounts'] = true;
                break;
            case 6:
                this.opportunitiesService.tab = 'reports';
                this.lazyLoaded['reports'] = true;
                break;
        }
    }

    public calculatePercentageChange(value: number | null, baseValue: number | null): number {
        if (isNil(value) || isNil(baseValue) || baseValue === 0) return 0;
        return Numbers.toFixed(((value - baseValue) / baseValue) * 100, 4);
    }

    public toAbsolute(value: number | null): number | null {
        if (isNil(value)) return null;
        return Math.abs(value);
    }
}
