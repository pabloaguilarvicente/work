/* eslint-disable @typescript-eslint/no-explicit-any */
import { AfterViewInit, Component, OnDestroy, signal } from '@angular/core';
import { FormControlStatus } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute, Router } from '@angular/router';
import { IDeactivateComponent } from '@core/auth/guards/deactivate.guard';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { InvianUserComponent } from '@invian/components/user/user.component';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { InvianCurrenciesPipe } from '@invian/pipes/currencies/currencies.pipe';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { Duration } from '@invian/pipes/duration/duration.model';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { CampaignDivisionProcessorComponent } from '@modules/admin/cms/campaigns/campaign-division/campaign-division-processor/campaign-division-processor.component';
import { CampaignDivisionTableComponent } from '@modules/admin/cms/campaigns/campaign-division/campaign-division-table/campaign-division-table.component';
import { CampaignDivisionService } from '@modules/admin/cms/campaigns/campaign-division/campaign-division.service';
import { CampaignsArtsService } from '@modules/admin/cms/campaigns/campaigns-elements/arts/campaigns-arts.service';
import { CampaignsDistributionService } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/campaigns-distribution.service';
import { CampaignsFacesService } from '@modules/admin/cms/campaigns/campaigns-elements/faces/campaigns-faces.service';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { CampaignsService } from '@modules/admin/cms/campaigns/campaigns.service';
import { ReportsLogsService } from '@modules/admin/dashboard/reports-log/reports-log.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { NotificationDialogComponent } from '@shared/components/dialogs/notification-dialog/notification-dialog.component';
import { NotificationData } from '@shared/components/dialogs/notification-dialog/notification-dialog.model';
import { SortDirection } from '@shared/models/query-params';
import { Observable, Subject, map, takeUntil } from 'rxjs';

@Component({
    selector: 'app-campaign-division',
    templateUrl: './campaign-division.component.html',
    imports: [
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        TranslateModule,
        InvianHeaderDetailsComponent,
        InvianDatesPipe,
        InvianCallbackPipe,
        InvianUserComponent,
        InvianMediaFilesComponent,
        InvianCurrenciesPipe,
        InvianNumbersPipe,
        // Internal components
        CampaignDivisionTableComponent,
        CampaignDivisionProcessorComponent,
    ],
})
export class CampaignDivisionComponent implements IDeactivateComponent, OnDestroy, AfterViewInit {
    private onDestroy = new Subject<void>();

    public campaign: Campaign | null = null;
    public campaignDivisions = signal<any[]>([]);
    public divisionFormGroupStatus = signal<FormControlStatus | null>(null);

    public loading = {
        campaign: false,
        arts: false,
        faces: false,
        distribution: false,
        reports: false,
        submit: false,
    };

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private activatedRoute: ActivatedRoute,
        private matDialog: MatDialog,
        private translateService: TranslateService,
        private invianConfirmation: InvianConfirmationService,
        private campaignService: CampaignsService,
        private campaignsArtsService: CampaignsArtsService,
        private campaignDivisionService: CampaignDivisionService,
        private reportsLogsService: ReportsLogsService,
        private campaignsDistributionService: CampaignsDistributionService,
        private campaignsFacesService: CampaignsFacesService
    ) {
        this.activatedRoute.params.subscribe((params) => {
            if (!params['id']) return;

            const id = parseInt(params['id']);

            this.getCampaign(id);
        });
    }

    ngAfterViewInit(): void {
        this.getCampaignDivisions();
        this.getDivisionFormGroupStatus();
    }

    ngOnDestroy(): void {
        this.campaignDivisionService.clear();

        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // --------------------------------------------------------------------------------------------
    // @ Private methods
    // --------------------------------------------------------------------------------------------

    private getCampaign(id: number): void {
        this.loading.campaign = true;

        this.campaignService.find(id).subscribe({
            next: (response) => {
                this.campaign = response.data;
                this.campaignDivisionService.setCampaign(response.data);

                this.loading.campaign = false;

                this.getCampaignArts();
                this.getCampaignFaces();
                this.getDistribution();
                this.getReports();
            },
            error: () => {
                this.loading.campaign = false;
            },
        });
    }

    private getCampaignArts(): void {
        if (!this.campaign) return;

        this.loading.arts = true;

        const params = {
            fields: [],
            sort: { created_at: SortDirection.DESC },
            paginate: false,
            campaigns: this.campaign.id,
        };
        this.campaignsArtsService.get(params).subscribe({
            next: (response) => {
                this.campaignDivisionService.setCampaignArts(response.data);
                this.loading.arts = false;
            },
            error: () => {
                this.loading.arts = false;
            },
        });
    }

    private getCampaignFaces(): void {
        if (!this.campaign) return;

        this.loading.faces = true;

        const params = {
            fields: [],
            sort: { created_at: SortDirection.DESC },
            paginate: false,
            campaigns: this.campaign.id,
        };
        this.campaignsFacesService.getCampaignsUnitsFaces(params).subscribe({
            next: (response) => {
                this.campaignDivisionService.setCampaignFaces(response.data);
                this.loading.faces = false;
            },
            error: () => {
                this.loading.faces = false;
            },
        });
    }

    private getDistribution(): void {
        if (!this.campaign) return;

        this.loading.distribution = true;

        const params = {
            fields: [],
            sort: { id: SortDirection.DESC },
            paginate: false,
            campaigns: this.campaign.id,
        };
        this.campaignsDistributionService.getAll(params).subscribe({
            next: (response) => {
                this.campaignDivisionService.setCampaignDistribution(response.data);
                this.loading.distribution = false;
            },
            error: () => {
                this.loading.distribution = false;
            },
        });
    }

    private getReports(): void {
        if (!this.campaign) return;

        this.loading.reports = true;

        const params = {
            fields: ['id', 'name', 'type', 'size', 'url'],
            sort: { id: SortDirection.DESC },
            paginate: false,
            campaigns: this.campaign.id,
        };
        this.reportsLogsService.getReportsLogs(params).subscribe({
            next: (response) => {
                this.campaignDivisionService.setCampaignReports(response.data);
                this.loading.reports = false;
            },
            error: () => {
                this.loading.reports = false;
            },
        });
    }

    private getCampaignDivisions(): void {
        this.campaignDivisionService
            .getCampaignDivisions()
            .pipe(takeUntil(this.onDestroy))
            .subscribe((data) => {
                this.campaignDivisions.set(data);
            });
    }

    private getDivisionFormGroupStatus(): void {
        this.campaignDivisionService.divisionFormGroupStatus.pipe(takeUntil(this.onDestroy)).subscribe((status) => {
            this.divisionFormGroupStatus.set(status);
        });
    }

    // --------------------------------------------------------------------------------------------
    // @ Public methods
    // --------------------------------------------------------------------------------------------

    public getTimeInDays(start: string, end: string): string {
        return Duration.convertRangeToReadableTime(start, end, 1);
    }

    public canExit(): Observable<boolean> | boolean {
        if (this.campaignDivisions().length > 1 && !this.loading.submit) {
            return this.invianConfirmation
                .unsavedChanges()
                .afterClosed()
                .pipe(map((result) => result === 'confirmed'));
        } else {
            return true;
        }
    }

    public cancel(): void {
        this.router.navigate(['cms/campaigns']);
    }

    public submit(notify = false): void {
        if (this.divisionFormGroupStatus() === 'INVALID' || this.campaignDivisions().length < 2) return;

        if (!notify) {
            this.loading.submit = true;
            this.campaignDivisionService.submitted = {
                is_notified: false,
                notification: null,
            };
            return;
        }

        const dialogRef = this.matDialog.open(NotificationDialogComponent, {
            width: '95%',
            maxWidth: '600px',
            maxHeight: '90vh',
            autoFocus: false,
            data: {
                subject: `${this.translateService.instant('campaign.new_division')}: ${this.campaign?.name} (${this.campaignDivisions().length})`,
            },
        });

        dialogRef.afterClosed().subscribe((result: NotificationData | null) => {
            if (!result) return;

            this.loading.submit = true;
            this.campaignDivisionService.submitted = {
                is_notified: true,
                notification: result,
            };
        });
    }
}
