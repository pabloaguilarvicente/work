/* eslint-disable @typescript-eslint/no-explicit-any */
import { Clipboard } from '@angular/cdk/clipboard';
import { AsyncPipe, LowerCasePipe, NgClass } from '@angular/common';
import { AfterViewInit, Component, effect, untracked, ViewChild, ViewEncapsulation } from '@angular/core';
import { FormControl } from '@angular/forms';
import { MatBadgeModule } from '@angular/material/badge';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginator, MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterLink } from '@angular/router';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import {
    DrawFlowThumbail,
    InvianDrawFlowThumbnailComponent,
} from '@invian/components/draw-flows/draw-flow-thumbnail/draw-flow-thumbnail.component';
import { InvianFilterDateComponent } from '@invian/components/filter-menu/filter-date/filter-date.component';
import { InvianFilterOptionMenusComponent } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.component';
import { FilterColumns } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.model';
import { InvianFilterSimpleMenusComponent } from '@invian/components/filter-menu/filter-simple-menus/filter-simple-menus.component';
import { InvianHideOptionComponent } from '@invian/components/filter-menu/hide-option-menu/hide-option-menu.component';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianProgressDateComponent } from '@invian/components/progress-date/progress-date.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { InvianContrastColorPipe } from '@invian/pipes/contrast-color/contrast-color.pipe';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianTimeAgoPipe } from '@invian/pipes/time-ago/time-ago.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianFiltersService } from '@invian/services/filters/filters.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { ProcessStatus } from '@invian/services/uploading-list/uploading-list.model';
import { OpportunityByStatus } from '@modules/admin/apps/nucleooh_v2/dashboard/opportunity-dashboard.model';
import { OpportunityDashboardService } from '@modules/admin/apps/nucleooh_v2/dashboard/opportunity-dashboard.service';
import { OpportunitiesFlowService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/flow/opportunities-flow.service';
import { OpportunitiesNotificationsService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/notifications/notifications.service';
import { ConvertToCampaignDialogComponent } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-list/convert-to-campaign/convert-to-campaign.component';
import { DuplicateDialogComponent } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-list/duplicate-dialog/duplicate-dialog.component';
import { ExportDialogComponent } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-list/export-dialog/export-dialog.component';
import {
    opportunityIsExpired,
    OpportunityListColumns,
    OpportunityListFilter,
} from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-list/opportunities-list.helper';
import { OpportunitiesService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities.service';
import { Opportunity } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunity.model';
import { Advertiser } from '@modules/admin/cms/advertisers/advertisers/advertisers.models';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { sendObservablesInSequence } from '@shared/functions/sequence-observables';
import { setParams } from '@shared/functions/set-params';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { BasicSelector } from '@shared/models/simple.model';
import { NotificationsService } from '@shared/services/notifications/notifications.service';
import { PageSizeService } from '@shared/services/page-size.service';
import { ProfileService } from '@shared/services/profile.service';
import { assign, debounce, forIn, get, groupBy, set } from 'lodash-es';
import { finalize } from 'rxjs';

interface AvailableFiltersOptions {
    selected: boolean;
    length: number;
}

interface Filters {
    range_column?: string;
    ranges?: DateRange<string>;
    creators?: number[];
    responsables?: number[];
    advertisers?: number[];
    opportunity_types?: number;
    operation_types?: number[];
    status?: string[];
    is_campaign?: boolean;
}

@Component({
    selector: 'app-opportunities-list',
    templateUrl: './opportunities-list.component.html',
    styleUrls: ['./opportunities-list.component.scss'],
    encapsulation: ViewEncapsulation.None,
    imports: [
        NgClass,
        AsyncPipe,
        LowerCasePipe,
        RouterLink,
        MatButtonModule,
        MatIconModule,
        MatProgressSpinnerModule,
        MatPaginatorModule,
        MatMenuModule,
        MatBadgeModule,
        MatTooltipModule,
        TranslateModule,
        InvianCallbackPipe,
        InvianProgressDateComponent,
        InvianDatesPipe,
        InvianContrastColorPipe,
        InvianTimeAgoPipe,
        InvianBreadCrumbComponent,
        InvianSearchOptionComponent,
        InvianFilterDateComponent,
        InvianFilterOptionMenusComponent,
        InvianFilterSimpleMenusComponent,
        InvianHideOptionComponent,
        InvianTableComponent,
        InvianDrawFlowThumbnailComponent,
        InvianNumbersPipe,
    ],
})
export class OpportunitiesListComponent implements AfterViewInit {
    @ViewChild(MatPaginator, { static: true }) matPaginator!: MatPaginator;

    private search: string | null = '';

    public filtersSelected: Filters = {};
    public dataSource: Opportunity[] = [];
    public resultsLength = 0;
    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };
    public chartData: OpportunityByStatus[] = [];
    public notifications = new Map<number, number>();

    public loading = {
        table: true,
        opportunity: new Set<number>(),
        chart: true,
        to_approve: true,
        available_conversions: true,
        export: false,
    };

    public available_flows_approval: AvailableFiltersOptions = {
        selected: false,
        length: 0,
    };

    public available_conversions: AvailableFiltersOptions = {
        selected: false,
        length: 0,
    };

    public createdByMe = false;
    private userId = this.profileService.profile.id;

    public aboutToExpire = false;

    public columns: Columns[] = OpportunityListColumns;

    public rangeColumnControl = new FormControl('start_date');
    public rangeColumnValue = 'start_date';
    public rangeColumnTitle: Record<string, string> = {
        start_date: 'start_date.label',
        finish_date: 'end_date.label',
        created_at: 'created_date.label',
        verified_at: 'verified_date.label',
        converted_at: 'converted_date.label',
        expired_at: 'expired_date.label',
    };
    public rangeColumnConfig: SelectorConfig<BasicSelector<string>> = {
        fieldConfig: {
            value: 'value',
            labels: 'label',
        },
        dataSource: [
            {
                value: 'start_date',
                label: 'start_date.label',
            },
            {
                value: 'finish_date',
                label: 'end_date.label',
            },
            {
                value: 'created_at',
                label: 'created_date.label',
            },
            {
                value: 'verified_at',
                label: 'verified_date.label',
            },
            {
                value: 'converted_at',
                label: 'converted_date.label',
            },
            {
                value: 'expired_at',
                label: 'expired_date.label',
            },
        ],
    };

    public filterColumns: FilterColumns[] = OpportunityListFilter.map((filter) => {
        // Set categories for responsables filter
        if (filter.filter === 'responsables') {
            set(
                filter,
                'serviceParams.params.categories',
                this.profileService.profile.client?.settings.campaigns_categories_responsables_id
            );
        }

        // Added missing advertiser captions data
        if (filter.filter === 'advertisers') {
            filter.fieldConfig.captions = (row: Advertiser | null) => {
                if (row?.is_agency) {
                    return this.translateService.instant('agency.media');
                } else {
                    return row?.agency
                        ? this.translateService.instant('by.label') + ' ' + row.agency?.name
                        : this.translateService.instant('advertiser.label');
                }
            };

            filter.fieldConfig.tooltip = (row: Advertiser | null) =>
                !row?.enabled ? this.translateService.instant('advertiser.disabled.label') : null;
        }

        return filter;
    });

    /**
     * Map of opportunities flows
     * key: opportunity id
     * value: OpportunityFlow[]
     */
    public opportunityFlows = new Map<number, DrawFlowThumbail[]>();

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private clipboard: Clipboard,
        private matDialog: MatDialog,
        private translateService: TranslateService,
        public pageSizeService: PageSizeService,
        private invianMessages: InvianMessagesService,
        private invianConfirmation: InvianConfirmationService,
        private invianFiltersService: InvianFiltersService,
        private profileService: ProfileService,
        private opportunitiesService: OpportunitiesService,
        private opportunitiesFlowService: OpportunitiesFlowService,
        private opportunityDashboard: OpportunityDashboardService,
        private opportunitiesNotificationsService: OpportunitiesNotificationsService,
        private notificationsService: NotificationsService
    ) {
        effect(() => {
            this.notificationsService.notificationRefresh();
            untracked(() => this.getNucleoohNotifications());
        });
    }

    ngAfterViewInit(): void {
        this.recoverFilters();
        this.getConvertionsAndFlows();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private recoverFilters(): void {
        const savedFilters = this.invianFiltersService.getAll();

        if (!savedFilters) return;

        if (this.matPaginator) {
            if (savedFilters.offset) {
                this.matPaginator.pageIndex = (savedFilters.offset ?? 1) - 1;
            }

            if (savedFilters.limit) {
                this.matPaginator.pageSize = savedFilters.limit;
            }
        }

        this.filtersSelected = savedFilters.filtersSelected ?? this.filtersSelected;

        set(this.available_conversions, 'selected', savedFilters.available_conversions);
        set(this.available_flows_approval, 'selected', savedFilters.available_flows_approval);

        this.createdByMe = savedFilters.created_by_me ?? this.createdByMe;
        this.aboutToExpire = savedFilters.about_to_expire ?? this.aboutToExpire;

        this.sort = savedFilters.sort ?? this.sort;
        this.search = savedFilters.search ?? this.search;
    }

    private getConvertionsAndFlows(reloadPagination = false, reloadFaces = true): void {
        this.loading.to_approve = true;
        this.loading.available_conversions = true;

        const params = this.getParams();

        sendObservablesInSequence([
            this.opportunityDashboard.getFlowsToApprove(params),
            this.opportunityDashboard.getAvailableConversions(params),
        ]).subscribe({
            next: ([flows, conversions]) => {
                this.available_flows_approval.length = flows.data[0].total;
                this.available_conversions.length = conversions.data[0].total;

                this.loading.to_approve = false;
                this.loading.available_conversions = false;

                if (!reloadFaces) return;

                this.getOpportunities(reloadPagination);
            },
            error: () => {
                this.loading.to_approve = false;
                this.loading.available_conversions = false;
            },
        });
    }

    private getAvailableConversions(reloadFaces = true): void {
        this.loading.available_conversions = true;

        const params = this.getParams();

        this.opportunityDashboard.getAvailableConversions(params).subscribe({
            next: (response) => {
                this.available_conversions.length = response.data[0].total;

                if (this.available_conversions.length === 0) {
                    this.available_conversions.selected = false;
                }

                this.loading.available_conversions = false;

                if (!reloadFaces) return;

                this.getOpportunities(false);
            },
            error: () => {
                this.loading.available_conversions = false;
            },
        });
    }

    private onGetFlowsToApprove(): void {
        this.available_flows_approval.selected = !this.available_flows_approval.selected;
        this.getOpportunities(true);
    }

    private onGetOpportunitiesToApprove(): void {
        this.available_conversions.selected = !this.available_conversions.selected;
        this.getOpportunities(true);
    }

    private onGetOpportunitiesToCreatedMy(): void {
        this.createdByMe = !this.createdByMe;
        this.getOpportunities(true);
    }

    private onGetOpportunitiesToExpiring(): void {
        this.aboutToExpire = !this.aboutToExpire;
        this.getOpportunities(true);
    }

    private getOpportunities(reloadPagination?: boolean): void {
        if (reloadPagination) {
            this.matPaginator.pageIndex = 0;
        }

        this.loading.table = true;

        this.opportunitiesService.getAll(this.getParams()).subscribe({
            next: (response) => {
                this.dataSource = response.data;
                this.resultsLength = response.meta.total;
                this.loading.table = false;

                this.getOpportunitiesFlow();
            },
            error: () => {
                this.loading.table = false;
            },
        });
    }

    private getOpportunitiesFlow(): void {
        const params = {
            fields: ['flow', 'id', 'opportunity', 'opportunity_type_flow', 'status'],
            sort: { 'opportunity_type_flow.position': SortDirection.ASC },
            paginate: false,
            opportunities: this.dataSource.map((a) => a.id),
        };
        this.opportunitiesFlowService.getAll(params).subscribe((response) => {
            const grouped = groupBy(response.data, 'opportunity.id');

            for (const key in grouped) {
                if (Object.prototype.hasOwnProperty.call(grouped, key)) {
                    const flows = grouped[key];
                    this.opportunityFlows.set(
                        parseInt(key),
                        flows.map((flow) => {
                            return {
                                id: flow.opportunity_type_flow.id,
                                status: flow.status,
                                flow: {
                                    id: flow.flow.id!,
                                    name: flow.flow.name!,
                                    description: flow.flow.description!,
                                    color: flow.flow.color!,
                                },
                                dependencies: flow.opportunity_type_flow.dependencies,
                            };
                        })
                    );
                }
            }

            this.getConvertionsAndFlows(false, false);
            this.opportunityByStatus();
            this.getNucleoohNotifications();
        });
    }

    private opportunityByStatus(): void {
        this.loading.chart = true;

        if (this.available_conversions.length === 0 && this.available_conversions.selected) {
            this.available_conversions.selected = false;
        }
        if (this.available_flows_approval.length === 0 && this.available_flows_approval.selected) {
            this.available_flows_approval.selected = false;
        }
        if (this.available_conversions.selected || this.available_flows_approval.selected) {
            this.chartData = [];
            if (this.available_flows_approval.selected) {
                this.chartData.push({
                    status: ProcessStatus.PENDING,
                    total: this.available_flows_approval.length,
                });
            }

            if (this.available_conversions.selected) {
                this.chartData.push({
                    status: ProcessStatus.APPROVED,
                    total: this.available_conversions.length,
                });
            }
            this.loading.chart = false;
            return;
        }

        const params = this.getParams();

        this.opportunityDashboard.getOpportunityByStatus(params).subscribe({
            next: (response) => {
                this.loading.chart = false;
                this.chartData = response.data;
            },
            error: () => {
                this.loading.chart = false;
            },
        });
    }

    private getNucleoohNotifications(): void {
        const params = {
            fields: [],
            sort: { created_at: SortDirection.DESC },
            paginate: false,
            opportunities: this.dataSource.map((opportunity) => opportunity.id),
            read: false,
        };
        this.opportunitiesNotificationsService.getNucleoohNotifications(params).subscribe({
            next: (response) => {
                if (response.data.length > 0) {
                    const grouped = groupBy(response.data, (item) => item.notification.data.opportunity.id);

                    forIn(grouped, (value, key) => {
                        this.notifications.set(parseInt(key), value.length);
                    });
                }
            },
        });
    }

    private getParams(): QueryParams {
        const queryParams: QueryParams = {
            fields: [],
            contains: {
                fields: ['name', 'contract_code'],
                text: this.search,
            },
            sort: { [this.sort.active]: this.sort.direction },
            offset: this.matPaginator.pageIndex + 1,
            limit: this.matPaginator.pageSize,
            available_flows_approval:
                this.available_flows_approval.selected && this.available_flows_approval.length > 0,
            available_conversion: this.available_conversions.selected && this.available_conversions.length > 0,
        };

        const params = setParams(queryParams, this.filtersSelected);

        // If the option created by me is checked, it is added to the filters
        if (this.createdByMe) {
            const creators = new Set<number>(get(this.filtersSelected, 'creators', []) ?? []);
            creators.add(this.userId);
            set(params, 'creators', Array.from(creators));
        }

        // If the option about to expire is checked, it is added to the filters
        if (this.aboutToExpire) {
            const status = new Set<string>(get(this.filtersSelected, 'status', []) ?? []);
            status.add('pending');
            status.add('observed');
            set(params, 'status', Array.from(status));
        }

        this.invianFiltersService.set('sort', this.sort);
        this.invianFiltersService.set('offset', this.matPaginator.pageIndex + 1);
        this.invianFiltersService.set('limit', this.matPaginator.pageSize);
        this.invianFiltersService.set('filtersSelected', this.filtersSelected);
        this.invianFiltersService.set('available_flows_approval', this.available_flows_approval.selected);
        this.invianFiltersService.set('available_conversions', this.available_conversions.selected);
        this.invianFiltersService.set('created_by_me', this.createdByMe);
        this.invianFiltersService.set('about_to_expire', this.aboutToExpire);

        return params;
    }

    private onDeleteRow(id: number): void {
        this.opportunitiesService.delete(id).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);

                this.getConvertionsAndFlows(true);
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public onGetFlowsToApproveDebounce = debounce(this.onGetFlowsToApprove, 250, {
        leading: false,
        trailing: true,
    });

    public onGetOpportunitiesToApproveDebounce = debounce(this.onGetOpportunitiesToApprove, 250, {
        leading: false,
        trailing: true,
    });

    public onGetOpportunitiesToCreatedMyDebounce = debounce(this.onGetOpportunitiesToCreatedMy, 250, {
        leading: false,
        trailing: true,
    });

    public onGetOpportunitiesToExpiringDebounce = debounce(this.onGetOpportunitiesToExpiring, 250, {
        leading: false,
        trailing: true,
    });

    public onConvertToCampaign(opportunity: Opportunity): void {
        this.matDialog
            .open(ConvertToCampaignDialogComponent, {
                width: 'auto',
                minWidth: '600px',
                maxWidth: '100%',
                autoFocus: false,
                data: opportunity,
            })
            .afterClosed()
            .subscribe((result) => {
                if (result) {
                    this.getAvailableConversions();
                }
            });
    }

    public onExportDialog(type: string, data?: Opportunity): void {
        if (data) this.loading.opportunity.add(data.id);
        if (!data) this.loading.export = true;

        this.matDialog
            .open(ExportDialogComponent, {
                data: {
                    type: type,
                    opportunity: data,
                    filters: this.filtersSelected,
                },
                width: '100%',
                maxWidth: '400px',
                autoFocus: false,
            })
            .beforeClosed()
            .subscribe(() => {
                if (data) this.loading.opportunity.delete(data.id);
                if (!data) this.loading.export = false;
            });
    }

    public getSearch(value: string | null): void {
        this.search = value;
        this.getOpportunities(true);
    }

    public getBackgroundColorStatus(status: string): string {
        switch (status) {
            case 'pending':
                return 'bg-gray-50 text-gray-800 dark:bg-white dark:bg-opacity-5 dark:text-gray-200';
            case 'rejected':
                return 'bg-error-50 text-error-800 dark:bg-white dark:bg-opacity-5 dark:text-error-500';
            case 'observed':
                return 'bg-warning-50 text-warning-800 dark:bg-white dark:bg-opacity-5 dark:text-warning-500';
            case 'approved':
                return 'bg-success-50 text-success-800 dark:bg-white dark:bg-opacity-5 dark:text-success-500';
            case 'expired':
                return 'bg-slate-700 text-gray-100 dark:bg-white dark:bg-opacity-5 dark:text-slate-500';
            default:
                return '';
        }
    }

    public onRangeColumnChange(data: BasicSelector<string>): void {
        this.rangeColumnValue = data.value;
        set(this.filtersSelected, 'range_column', data.value);

        this.getOpportunities(true);
    }

    public onRangeDatesChange(value: DateRange<Date> | null): void {
        if (!value) {
            set(this.filtersSelected, 'ranges', null);
        } else {
            const ranges = {
                start: Dates.format(value.start, DateFormat.DATE_01),
                end: Dates.format(value.end, DateFormat.DATE_01),
            };

            set(this.filtersSelected, 'ranges', ranges);
        }

        this.getOpportunities(true);
    }

    public getSelection(value: any): void {
        this.filtersSelected = assign(this.filtersSelected, value);

        this.getOpportunities(true);
    }

    public getSort(value: Sort): void {
        this.sort = value;
        this.getOpportunities(true);
    }

    /**
     * Get current columns of the table
     * @param value : Colums[] - columns of the table
     */
    public getColumns(value: Columns[]): void {
        this.columns = value;
    }

    public onSelectRow(id: number): void {
        this.router.navigate(['apps/nucleooh_v2/opportunities/details', id]);
    }

    public onPageChange(value: PageEvent): void {
        this.pageSizeService.setPageSize(value.pageSize);
        this.getOpportunities();
    }

    public goToCampaign(opportunity: Opportunity): void {
        this.router.navigate(['cms/campaigns/details/' + opportunity.campaigns_id_ref]);
    }

    public onCopy(data: Opportunity): void {
        this.translateService
            .get([
                'opportunity.label',
                'status.label',
                'created_by.label',
                'name.label',
                'advertiser.label',
                'start_date.label',
                'end_date.label',
                'arts.label',
                'faces.label',
                'type.label',
                data.status + '.label',
                'opportunity_type.label',
            ])
            .pipe(
                finalize(() => {
                    this.invianMessages.success('copy_to_clipboard.copied');
                })
            )
            .subscribe((resp: Record<string, string>) => {
                this.clipboard.copy(
                    `*${resp['opportunity.label']}*\n` +
                        `${resp['status.label']}: ${resp[data.status + '.label']}\n` +
                        `${resp['created_by.label']}: ${data.generated?.name} ${data.generated?.lastname}\n` +
                        `${resp['name.label']}: ${data.name}\n` +
                        `${resp['advertiser.label']}: ${data.advertiser?.name}\n` +
                        `${resp['start_date.label']}: ${data.start_date}\n` +
                        `${resp['end_date.label']}: ${data.finish_date}\n` +
                        `${resp['arts.label']}: ${data.total.arts}\n` +
                        `${resp['faces.label']}: ${data.total.faces_digital + data.total.faces_static}\n` +
                        `${resp['opportunity_type.label']}: ${data.type.name}`
                );
            });
    }

    public isExpired(opportunity: Opportunity): boolean {
        return opportunityIsExpired(opportunity);
    }

    public openDialogToDelete(data: Opportunity): void {
        this.loading.opportunity.add(data.id);

        this.invianConfirmation
            .delete()
            .afterClosed()
            .subscribe((response) => {
                if (response === 'confirmed') {
                    this.onDeleteRow(data.id);
                }

                this.loading.opportunity.delete(data.id);
            });
    }

    public duplicate(data: Opportunity): void {
        this.matDialog
            .open(DuplicateDialogComponent, {
                data: data,
                width: '100%',
                maxWidth: '700px',
                maxHeight: '90vh',
                autoFocus: false,
            })
            .afterClosed()
            .subscribe((response: Opportunity) => {
                if (response) {
                    this.getOpportunities(true);
                    this.invianMessages.success(
                        this.translateService.instant('opportunity.has_been_duplicated', {
                            value: response.name,
                        })
                    );
                }
            });
    }
}
