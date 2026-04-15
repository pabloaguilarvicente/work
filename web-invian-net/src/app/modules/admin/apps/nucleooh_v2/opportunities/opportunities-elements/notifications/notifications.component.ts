import { AsyncPipe, LowerCasePipe } from '@angular/common';
import { Component, effect, OnDestroy, OnInit, untracked, ViewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatTableDataSource } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { InvianTimeAgoPipe } from '@invian/pipes/time-ago/time-ago.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { AffectedFacesSolverDialogComponent } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/notifications/affected-faces-solver/affected-faces-solver.component';
import {
    AffectedFace,
    NotificationSolution,
} from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/notifications/affected-faces-solver/affected-faces-solver.model';
import { AffectedFacesSolverService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/notifications/affected-faces-solver/affected-faces-solver.service';
import { AffectedFacesDialogComponent } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/notifications/affected-faces/affected-faces.component';
import { NucleoohNotification } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/notifications/notifications.model';
import { OpportunitiesNotificationsService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/notifications/notifications.service';
import { OpportunitiesService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities.service';
import { Opportunity, OpportunitySettings } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunity.model';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { NotificationsService } from '@shared/services/notifications/notifications.service';
import { PageSizeService } from '@shared/services/page-size.service';
import { difference, isUndefined } from 'lodash';
import { distinctUntilChanged, filter, Subject, takeUntil, tap } from 'rxjs';

@Component({
    selector: 'opportunity-notifications',
    templateUrl: './notifications.component.html',
    imports: [
        AsyncPipe,
        LowerCasePipe,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatPaginatorModule,
        TranslateModule,
        InvianMediaFilesComponent,
        InvianDatesPipe,
        InvianTimeAgoPipe,
        InvianCallbackPipe,
    ],
})
export class NotificationsComponent implements OnInit, OnDestroy {
    @ViewChild(MatPaginator, { static: true }) matPaginator!: MatPaginator;

    private opportunity!: Opportunity;
    public opportunitySettings!: OpportunitySettings;
    private onDestroy = new Subject<void>();
    private affectedFaces: AffectedFace[] = [];
    private affectedFacesUnresolvedIds = new Set<number>();

    public loading = true;
    public dataSource = new MatTableDataSource<NucleoohNotification>([]);
    public dataSourceObservable = this.dataSource.connect();
    /**
     * Store how much faces has been fixed by each notification
     */
    public notificationsSolved = new Map<number, NotificationSolution>();
    public disabledSolver = true;

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private matDialog: MatDialog,
        public pageSizeService: PageSizeService,
        private invianMessages: InvianMessagesService,
        private opportunitiesService: OpportunitiesService,
        private nucleoohNotificationsService: OpportunitiesNotificationsService,
        private affectedFacesSolverService: AffectedFacesSolverService,
        private notificationsService: NotificationsService
    ) {
        effect(() => {
            this.notificationsService.notificationRefresh();
            untracked(() => this.getOpportunityNotifications());
        });
    }

    ngOnInit(): void {
        this.opportunitiesService.opportunity
            .pipe(
                takeUntil(this.onDestroy),
                filter((opportunity) => opportunity !== null),
                tap((data) => {
                    this.opportunity = data!;
                    this.dataSource.paginator = this.matPaginator;
                }),
                distinctUntilChanged((opp1, opp2) => opp1?.id === opp2?.id)
            )
            .subscribe(() => {
                this.getOpportunityNotifications();
            });

        this.opportunitiesService.opportunitiesSettings
            .pipe(takeUntil(this.onDestroy))
            .subscribe((opportunitySettings) => {
                this.opportunitySettings = opportunitySettings;
            });
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getOpportunityNotifications(): void {
        if (!this.opportunity) return;

        this.loading = true;

        const params = {
            fields: [],
            sort: { created_at: SortDirection.DESC },
            paginate: false,
            opportunities: this.opportunity.id,
        };
        this.nucleoohNotificationsService.getNucleoohNotifications(params).subscribe({
            next: (response) => {
                this.dataSource.data = response.data;

                this.opportunitiesService.setSettingsByKey(
                    'fullfilled.notifications',
                    this.getUnreadNotifications(response.data)
                );

                const ids = response.data.map((item) => item.notification.data.affected_units_faces_ids).flat();

                this.getAffectedFaces(ids);
            },
        });
    }

    private getAffectedFaces(ids: number[]): void {
        const params = {
            opportunity: this.opportunity.id,
            unit_faces: ids,
            paginate: false,
        };
        this.affectedFacesSolverService.get(params).subscribe({
            next: (response) => {
                this.affectedFaces = response.data;

                const notificationsSolvedMap = new Map<number, NotificationSolution>();
                const affectedFacesUnresolvedIds = response.data.map((item) => item.face.id);

                this.affectedFacesUnresolvedIds = new Set<number>(affectedFacesUnresolvedIds);

                this.dataSource.data.forEach((item) => {
                    const fixedFacesIds = difference(
                        item.notification.data.affected_units_faces_ids,
                        affectedFacesUnresolvedIds
                    );

                    notificationsSolvedMap.set(item.id, {
                        totalFacesIds: item.notification.data.affected_units_faces_ids,
                        fixedFacesIds: fixedFacesIds,
                        totallyFixed: fixedFacesIds.length === item.notification.data.affected_units_faces_ids.length,
                    });

                    if (fixedFacesIds.length !== item.notification.data.affected_units_faces_ids.length) {
                        this.disabledSolver = false;
                    }
                });

                this.notificationsSolved = notificationsSolvedMap;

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

    public goToOpportunity(data: NucleoohNotification): void {
        this.router.navigate([
            'apps/nucleooh_v2/opportunities/details',
            data.notification.data.approved_opportunity.id,
        ]);
    }

    public getUnreadNotifications(data: NucleoohNotification[]): number {
        return data.filter((notification) => !notification.read_at).length;
    }

    public markAsRead(data?: NucleoohNotification): void {
        this.loading = true;

        let ids: number[] = [];
        let read = true;

        if (data) {
            ids = [data.id];

            if (data.read_at) {
                read = false;
            }
        } else {
            this.dataSource.data.forEach((item) => {
                if (!item.read_at) {
                    ids.push(item.id);
                }
            });
        }

        if (ids.length === 0) {
            this.loading = false;
            return;
        }

        const params = {
            ids: ids,
            read: read,
        };
        this.nucleoohNotificationsService.updateNucleoohNotification(params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.notificationsService.setNotificationRefresh();
                this.getOpportunityNotifications();
            },
        });
    }

    public seeAffectedFaces(data: NucleoohNotification): void {
        const ids = difference(
            this.notificationsSolved.get(data.id)!.totalFacesIds,
            this.notificationsSolved.get(data.id)!.fixedFacesIds
        );

        if (ids.length === 0) return;

        this.matDialog.open(AffectedFacesDialogComponent, {
            autoFocus: false,
            maxHeight: '90vh',
            data: {
                opportunity: data.notification.data.opportunity,
                ids: ids,
            },
        });
    }

    public openAffectedFacesSolver(): void {
        this.matDialog
            .open(AffectedFacesSolverDialogComponent, {
                autoFocus: false,
                maxHeight: '90vh',
                width: '90%',
                maxWidth: '800px',
                panelClass: 'p-0-dialog',
                data: {
                    opportunity: this.opportunity,
                    affected_faces: this.affectedFaces,
                    affected_faces_ids: Array.from(this.affectedFacesUnresolvedIds),
                },
            })
            .afterClosed()
            .subscribe((result) => {
                if (isUndefined(result) || result === 0) return;
                this.getOpportunityNotifications();
            });
    }
}
