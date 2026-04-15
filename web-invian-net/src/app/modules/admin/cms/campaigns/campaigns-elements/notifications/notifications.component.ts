/* eslint-disable @typescript-eslint/no-explicit-any */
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
import { AffectedFacesSolverDialogComponent } from '@modules/admin/cms/campaigns/campaigns-elements/notifications/affected-faces-solver/affected-faces-solver.component';
import { AffectedFacesSolverService } from '@modules/admin/cms/campaigns/campaigns-elements/notifications/affected-faces-solver/affected-faces-solver.service';
import { AffectedFacesDialogComponent } from '@modules/admin/cms/campaigns/campaigns-elements/notifications/affected-faces/affected-faces.component';
import { SendNotificationDialogComponent } from '@modules/admin/cms/campaigns/campaigns-elements/notifications/send-notification/send-notification.component';
import { Campaign, CampaignSettings } from '@modules/admin/cms/campaigns/campaigns.models';
import { CampaignsService } from '@modules/admin/cms/campaigns/campaigns.service';
import { TranslateModule } from '@ngx-translate/core';
import { NotificationData } from '@shared/components/dialogs/notification-dialog/notification-dialog.model';
import { Person } from '@shared/models/person.model';
import { SortDirection } from '@shared/models/query-params';
import { EMAIL_NAMES, EmailRequest, EMAILS } from '@shared/services/emails/emails.model';
import { EmailsService } from '@shared/services/emails/emails.service';
import { Notification, NotificationType } from '@shared/services/notifications/notifications.model';
import { NotificationsService } from '@shared/services/notifications/notifications.service';
import { PageSizeService } from '@shared/services/page-size.service';
import { PersonService } from '@shared/services/person.service';
import { ProfileService } from '@shared/services/profile.service';
import { difference, isObject, isUndefined } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

interface NotificationsSolved {
    totalFacesIds: number[];
    fixedFacesIds: number[];
    totallyFixed: boolean;
}

@Component({
    selector: 'campaigns-notifications',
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

    private campaign!: Campaign;
    private onDestroy = new Subject<void>();
    private affectedFaces: any[] = [];
    private affectedFacesUnresolvedIds: number[] = [];

    public loading = true;
    public dataSource = new MatTableDataSource<Notification>([]);
    public dataSourceObservable = this.dataSource.connect();
    public notificationsSolved = new Map<number, NotificationsSolved>();
    public disabledSolver = true;
    public campaignSettings!: CampaignSettings;
    public persons = new Map<number, Person>();
    public notificationTypes = NotificationType;

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private matDialog: MatDialog,
        public pageSizeService: PageSizeService,
        private invianMessages: InvianMessagesService,
        private profileService: ProfileService,
        private campaignService: CampaignsService,
        private notificationsService: NotificationsService,
        private affectedFacesSolverService: AffectedFacesSolverService,
        private emailsService: EmailsService,
        private personService: PersonService
    ) {
        effect(() => {
            this.notificationsService.notificationRefresh();
            untracked(() => this.getNotifications());
        });
    }

    ngOnInit() {
        this.campaignService.campaignValue$.pipe(takeUntil(this.onDestroy)).subscribe((campaign) => {
            if (!campaign) return;

            this.campaign = campaign;

            this.getNotifications();
        });

        this.campaignService.campaignSettingsValue$.pipe(takeUntil(this.onDestroy)).subscribe((settings) => {
            this.campaignSettings = settings;
        });
    }

    ngOnDestroy() {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getNotifications(): void {
        this.loading = true;

        const userId = this.profileService.profile.id;

        const params = {
            fields: [],
            sort: { created_at: SortDirection.DESC },
            paginate: false,
            users: userId,
            types: [
                NotificationType.AFFECTED_CAMPAIGN,
                NotificationType.CAMPAIGN_DETAIL,
                NotificationType.CAMPAIGN_DIVISIONS,
                NotificationType.AFFECTED_CAMPAIGNS_SUMMARY,
            ],
            references_ids: this.campaign.id,
        };
        this.notificationsService.get(params).subscribe({
            next: (response) => {
                this.dataSource.data = response.data;

                this.campaignService.setCampaignSettingsByKey(
                    'fullfilled.notifications',
                    this.getUnreadNotifications(response.data)
                );

                this.getPersons();
                this.getAffectedFaces();
            },
        });
    }

    private getPersons(): void {
        const userIds = new Set<number>();

        this.dataSource.data.forEach((item) => {
            if (item.notification.created_by && !this.persons.has(item.notification.created_by)) {
                userIds.add(item.notification.created_by);
            }
        });

        if (userIds.size === 0) return;

        const params = {
            fields: ['id', 'name', 'lastname', 'email', 'avatar_url', 'user.id'],
            sort: { created_at: SortDirection.DESC },
            paginate: false,
            users: Array.from(userIds),
        };
        this.personService.getPersons(params).subscribe({
            next: (response) => {
                if (response.data.length > 0) {
                    response.data.forEach((item) => {
                        this.persons.set(item.user.id, item);
                    });
                }
            },
        });
    }

    /**
     * Se obtiene las caras reemplazadas o por reemplazar en la campaña
     * La busqueda se realiza por los ids de las caras y el id de la campaña
     */
    private getAffectedFaces(): void {
        const ids = this.dataSource.data
            .filter((item) => item.notification.type === NotificationType.AFFECTED_CAMPAIGN)
            .map((item) => item.notification.data.affected_units_faces_ids)
            .flat();

        if (ids.length === 0) {
            this.loading = false;
            return;
        }

        const params = {
            campaigns: this.campaign.id,
            unit_faces: ids,
            paginate: false,
        };
        this.affectedFacesSolverService.get(params).subscribe({
            next: (response) => {
                this.affectedFaces = response.data;

                const notificationsSolvedMap = new Map<number, any>();
                const affectedFacesUnresolvedIds = new Set<number>();

                this.affectedFaces.forEach((item) => {
                    if (item.face) return;
                    affectedFacesUnresolvedIds.add(item.replaced_face.id);
                });

                this.affectedFacesUnresolvedIds = Array.from(affectedFacesUnresolvedIds);

                this.dataSource.data.forEach((item) => {
                    if (item.notification.type !== NotificationType.AFFECTED_CAMPAIGN) return;

                    const fixedFacesIds = difference(
                        item.notification.data.affected_units_faces_ids,
                        Array.from(affectedFacesUnresolvedIds.values())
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

    private updateNotification(ids: number[], read: boolean): void {
        const params = {
            ids: ids,
            read: read,
        };
        this.notificationsService.update(params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.getNotifications();
                this.notificationsService.setNotificationRefresh();
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public goToCampaign(data: Notification): void {
        this.router.navigate(['cms/campaigns/details', data.notification.data.approved_campaign.id]);
    }

    public getUnreadNotifications(data: Notification[]): number {
        return data.filter((notification) => !notification.read_at).length;
    }

    public markAsRead(data?: Notification): void {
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

        if (!data || (data && data.read_at)) {
            this.updateNotification(ids, read);
            return;
        }

        if (data.notification.type !== this.notificationTypes.AFFECTED_CAMPAIGN) {
            this.updateNotification(ids, read);
            return;
        }

        const dialogRef = this.matDialog.open(SendNotificationDialogComponent, {
            width: '95%',
            maxWidth: '700px',
            maxHeight: '90vh',
            autoFocus: false,
        });

        dialogRef.afterClosed().subscribe((result: NotificationData | null) => {
            if (!result) {
                this.loading = false;
                return;
            }

            this.updateNotification(ids, read);

            if (isObject(result)) {
                const notification = result;

                const params: EmailRequest = {
                    service: EMAILS[EMAIL_NAMES.AFFECTED_CAMPAIGNS_SUMMARY].service,
                    action: EMAILS[EMAIL_NAMES.AFFECTED_CAMPAIGNS_SUMMARY].action,
                    emails: notification?.emails ?? [],
                    subject: notification?.subject,
                    message: notification?.message,
                    data: null,
                };

                params.data = [
                    {
                        id: this.campaign.id,
                        name: this.campaign.name,
                        start_date: this.campaign.start_date,
                        finish_date: this.campaign.finish_date,
                        status: this.campaign.status,
                        advertiser: this.campaign.advertiser,
                        responsable: this.campaign.responsable,
                        total_faces: this.campaign.total.faces_static + this.campaign.total.faces_digital,
                        affected_faces: data.notification.data.affected_units_faces_ids.length,
                    },
                ];

                this.emailsService.create(params).subscribe({
                    next: () => {
                        this.invianMessages.success('send_notification.success');
                        this.notificationsService.setNotificationRefresh();
                    },
                });
            }
        });
    }

    public seeAffectedFaces(data: Notification): void {
        const ids = difference(
            this.notificationsSolved.get(data.id)!.totalFacesIds,
            this.notificationsSolved.get(data.id)!.fixedFacesIds
        );

        if (ids.length === 0) return;

        this.matDialog.open(AffectedFacesDialogComponent, {
            autoFocus: false,
            maxHeight: '90vh',
            data: {
                campaign: data.notification.data.campaign,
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
                    campaign: this.campaign,
                    affected_faces: this.affectedFaces.filter((item) => item.face === null),
                    affected_faces_ids: this.affectedFacesUnresolvedIds,
                },
            })
            .afterClosed()
            .subscribe((result) => {
                if (isUndefined(result) || result === 0) return;
                this.getNotifications();
            });
    }
}
