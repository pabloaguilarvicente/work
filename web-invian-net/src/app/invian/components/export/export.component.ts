/* eslint-disable @typescript-eslint/no-explicit-any */
import { NgClass } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, Input, OnChanges, OnDestroy, SimpleChanges } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { Files } from '@invian/components/media-files/media-files.models';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { ProcessStatus } from '@invian/services/uploading-list/uploading-list.model';
import { TranslateModule } from '@ngx-translate/core';
import { QueueProcessesService } from '@shared/services/queue-processes/queue-processes.service';
import { ReportsService } from '@shared/services/reports/reports.service';
import { merge } from 'lodash-es';
import { Subject, catchError, interval, switchMap, takeUntil, takeWhile, tap, throwError } from 'rxjs';

export enum REPORT_REFERENCES {
    MERCADOOH_LICENCES = 'mercadooh.licences.xlsx',
    HEALTH_LICENCES = 'health.licences.xlsx',
    LIVE_LICENCES = 'live.licences.xlsx',
    POP_LICENCES = 'pop_v2.licences.xlsx',
    SCREEN_LICENCES = 'screen.licences.xlsx',
    TASK_LICENCES = 'task.licences.xlsx',
    SMART_PLAYER_LICENCES = 'smart_player.licences.xlsx',
    BOARD_LICENCES = 'board.licences.xlsx',

    INCIDENCES = 'units.incidences.xlsx',

    CONFIABILITY = 'screen.confiability.xlsx',
    DIAGNOSTICS = 'screen.diagnostics.xlsx',
    AVAILABILITY = 'screen.availability.xlsx',

    DASHBOARD_WORK_ORDERS = 'task.workorders.xlsx',
    DASHBOARD_TASKS = 'task.tasks.xlsx',
    DASHBOARD_ACTIVITIES = 'task.activities.xlsx',
    DASHBOARD_WORK_ORDERS_LICENCES = 'task.workorders_licences.xlsx',
    DASHBOARD_USERS = 'task.users.xlsx',
    DASHBOARD_GROUPS = 'task.groups.xlsx',
    DASHBOARD_BREAKS = 'task.breaks.xlsx',
    DASHBOARD_MATERIALS = 'task.materials.xlsx',
    DASHBOARD_WORK_ORDERS_ACTIVITIES = 'task.workorders_activities.xlsx',
    DASHBOARD_WORK_ORDERS_DETAILS = 'task.workorders_details.xlsx',
    WORK_ORDERS_DETAILS = 'task.workorders.all.xlsx',
    VTA_WORK_ORDERS_TASKS_GROUP_ACTIVITIES = 'task.work_orders_tasks_group_activities.xlsx',
    VTA_WORK_ORDERS_TASKS_SOLID = 'task.work_orders_tasks_solid.xlsx',

    MERCADOOH_CAMPAIGNS = 'mercadooh.campaigns.xlsx',
    CAMPAIGNS = 'base.campaigns.xlsx',
    MERCADOOH_ADVERTISERS = 'mercadooh.advertisers.xlsx',

    REQUESTS = 'nucleooh.requests.xlsx',
    NUCLEOOH_REQUEST = REQUESTS,
    NUCLEOOH_REQUEST_PDF = 'nucleooh.request.pdf',

    OPPORTUNITIES = 'nucleooh_v2.opportunities.xlsx',
    NUCLEOOH_CAMPAIGNS = 'nucleooh.campaigns.xlsx',
    NUCLEOOH_OPPORTUNITIES = OPPORTUNITIES,
    NUCLEOOH_OPPORTUNITY_PDF = 'nucleooh_v2.opportunity.pdf',
    NUCLEOOH_OPPORTUNITIES_DETAILS_XLSX = 'nucleooh_v2.opportunities_details.xlsx',
    NUCLEOOH_BLOCKED_FACES = 'nucleooh_v2.blocked_faces.xlsx',
    NUCLEOOH_OPPORTUNITIES_FLOWS = 'nucleooh_v2.opportunities_flows.xlsx',

    UNITS = 'units.units.xlsx',
    FACES = 'units.faces.xlsx',
    UNITS_FACES_AVAILABILITIES = 'units.faces_availabilities.xlsx',
    UNITS_CAMPAIGNS = 'units.campaign.pdf',

    USERS = 'rbac.users.xlsx',
    USER_ACTION_LOGS = 'logger.custom.users.xlsx',

    DUPLICATE_CAMPAIGN = 'base.campaign_duplicate.xlsx',
    CAMPAIGNS_DETAILS = 'base.campaigns_details.xlsx',

    SMART_PLAYER_PLAYLIST = 'smart_player.playlist.xlsx',
    SMART_PLAYER_PLAYLOG_PDF = 'smart_player.playlog.pdf',
    SMART_PLAYER_PLAYLOG_PDF_02 = 'smart_player.playlog_02.pdf',
    SMART_PLAYER_PLAYLOG_XLSX = 'smart_player.playlog.xlsx',

    ADVERTISERS = 'base.advertisers.xlsx',
    DASHBOARD_GENERAL = 'units.dashboard.general.sales.xlsx',
}

@Component({
    selector: 'invian-export',
    templateUrl: './export.component.html',
    imports: [NgClass, MatIconModule, MatButtonModule, MatProgressSpinnerModule, MatTooltipModule, TranslateModule],
})
export class InvianExportComponent implements OnChanges, OnDestroy {
    public tooltip = '';
    public loading = false;

    private onDestroy: Subject<void> = new Subject<void>();

    @Input() reference!: keyof typeof REPORT_REFERENCES;
    @Input() metadata?: any;
    @Input() filters?: any;
    @Input() data?: any;
    @Input() disabledWhen?: Record<string, boolean>;

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private reportsService: ReportsService,
        private invianMessages: InvianMessagesService,
        private invianConfirmation: InvianConfirmationService,
        private queueProcessesService: QueueProcessesService
    ) {}

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['disabledWhen']) {
            this.tooltip = this.getTooltip();
        }
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getTooltip(): string {
        if (!this.disabledWhen) return '';

        for (const key in this.disabledWhen) {
            if (this.disabledWhen[key]) return key;
        }

        return '';
    }

    private generateReport(metadata: any): void {
        const params = {
            reference: REPORT_REFERENCES[this.reference],
            metadata: metadata,
            data: this.data,
        };
        this.reportsService.createReport(params).subscribe({
            next: (response) => {
                if (response.data.url) {
                    Files.open(response.data.url);
                } else {
                    this.invianMessages.error('report.report_not_created');
                }

                this.loading = false;
            },
            error: (error: HttpErrorResponse) => {
                // In case the report falls due to Gateway Timeout, open the moda
                if (error.status === 504) {
                    this.invianConfirmation
                        .queueReport()
                        .afterClosed()
                        .subscribe((result) => {
                            if (result === 'confirmed') {
                                this.router.navigate(['dashboard/reports-log']);
                            }
                        });
                }

                this.loading = false;
            },
        });
    }

    private generateReportV2(metadata: any): void {
        const params = {
            reference: REPORT_REFERENCES[this.reference],
            metadata: metadata,
            data: this.data,
        };
        this.reportsService.createReportV2(params).subscribe({
            next: (response) => {
                this.invianMessages.success('report.queue.information');

                if (response.data.id) {
                    this.getQueueProcesses(response.data.id);
                } else {
                    this.invianMessages.error('report.report_not_created');
                }
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    /**
     * Generates a loop that watches the queue of the excel import
     * @param queueId : number - Id of the queue to watch
     */
    private getQueueProcesses(queueId: number): void {
        this.loading = true;

        interval(10_000)
            .pipe(
                switchMap(() =>
                    this.queueProcessesService.get(queueId).pipe(
                        catchError((error) => {
                            this.onDestroy.next(); // Stop the interval in case of error
                            return throwError(() => new Error(error));
                        })
                    )
                ),
                tap((response) => {
                    if (response.data.status === ProcessStatus.SUCCESS) {
                        this.loading = false;

                        if (response.data.result?.url) {
                            Files.open(response.data.result.url);
                        } else {
                            this.invianMessages.error('report.report_not_created');
                        }

                        this.onDestroy.next(); // Stop the interval in case of success
                    }

                    if (response.data.status === ProcessStatus.ERROR) {
                        this.loading = false;
                        this.invianMessages.error(response.data.result?.message || '');
                        this.onDestroy.next(); // Stop the interval in case of error
                    }
                }),
                takeWhile((response) => response.data.status !== ProcessStatus.SUCCESS),
                takeUntil(this.onDestroy)
            )
            .subscribe({
                error: () => {
                    this.loading = false;
                },
            });
    }

    private generateNucleoohReport(metadata: any): void {
        const params = {
            reference: REPORT_REFERENCES[this.reference],
            metadata: metadata,
            data: this.data,
        };
        this.reportsService.createNucleoohReportV2(params).subscribe({
            next: (response) => {
                if (response.data.url) {
                    Files.open(response.data.url);
                } else {
                    this.invianMessages.error('report.report_not_created');
                }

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

    public export(): void {
        this.loading = true;

        const realMetadata = merge(
            {
                timestamp: Dates.format(new Date(), DateFormat.DATETIME_01),
            },
            {
                filters: this.filters,
            },
            this.metadata
        );

        if (this.isAdvertiserToken()) {
            this.generateNucleoohReport(realMetadata);
        } else {
            this.generateReport(realMetadata);
        }
    }

    private isAdvertiserToken(): boolean {
        return (
            this.reference === 'NUCLEOOH_CAMPAIGNS' ||
            this.reference === 'NUCLEOOH_OPPORTUNITIES' ||
            this.reference === 'NUCLEOOH_REQUEST'
        );
    }
}
