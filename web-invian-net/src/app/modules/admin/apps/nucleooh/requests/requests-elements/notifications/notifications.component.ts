import { AsyncPipe, LowerCasePipe } from '@angular/common';
import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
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
import { AffectedFacesDialogComponent } from '@modules/admin/apps/nucleooh/requests/requests-elements/notifications/dialogs/affected-faces/affected-faces.component';
import { NucleoohNotification } from '@modules/admin/apps/nucleooh/requests/requests-elements/notifications/notifications.model';
import { NucleoohNotificationsService } from '@modules/admin/apps/nucleooh/requests/requests-elements/notifications/notifications.service';
import { Request } from '@modules/admin/apps/nucleooh/requests/requests.model';
import { RequestsService } from '@modules/admin/apps/nucleooh/requests/requests.service';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { PageSizeService } from '@shared/services/page-size.service';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'request-notifications',
    templateUrl: './notifications.component.html',
    imports: [
        LowerCasePipe,
        AsyncPipe,
        MatPaginatorModule,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        TranslateModule,
        InvianDatesPipe,
        InvianTimeAgoPipe,
        InvianMediaFilesComponent,
        InvianCallbackPipe,
    ],
})
export class RequestNotificationsComponent implements OnInit, OnDestroy {
    @ViewChild(MatPaginator, { static: true }) matPaginator!: MatPaginator;

    private onDestroy = new Subject<void>();
    private request!: Request;

    public loading = true;
    public dataSource: MatTableDataSource<NucleoohNotification> = new MatTableDataSource<NucleoohNotification>([]);
    public dataSourceObservable = this.dataSource.connect();
    public notificationsLoading = new Map<number, boolean>();

    /**
     * Constructor
     */
    constructor(
        public pageSizeService: PageSizeService,
        private router: Router,
        private matDialog: MatDialog,
        private invianMessages: InvianMessagesService,
        private nucleoohNotificationsService: NucleoohNotificationsService,
        private requestService: RequestsService
    ) {}

    ngOnInit(): void {
        this.requestService.requestValue$.pipe(takeUntil(this.onDestroy)).subscribe((data) => {
            if (data) {
                this.request = data;
                this.dataSource.paginator = this.matPaginator;
                this.getRequestsNotifications();
            }
        });
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getRequestsNotifications(): void {
        this.loading = true;

        const params = {
            requests: this.request.id,
            sort: { created_at: SortDirection.DESC },
            paginate: false,
        };
        this.nucleoohNotificationsService.getNucleoohNotifications(params).subscribe({
            next: (response) => {
                this.dataSource.data = response.data;
                this.requestService.setRequestSettingsByKey(
                    'fullfilled.notifications',
                    this.getUnreadNotifications(response.data)
                );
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

    public goToRequest(data: NucleoohNotification): void {
        this.router.navigate(['apps/nucleooh/requests/details', data.notification.data.approved_request.id]);
    }

    public seeAffectedFaces(data: NucleoohNotification): void {
        this.matDialog.open(AffectedFacesDialogComponent, {
            data: {
                request: data.notification.data.request,
                ids: data.notification.data.affected_units_faces_ids,
            },
            maxHeight: '90vh',
            autoFocus: false,
        });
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
            this.dataSource.data.forEach((notification) => {
                if (!notification.read_at) {
                    ids.push(notification.id);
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
                this.getRequestsNotifications();
                this.invianMessages.success(response.message);
            },
        });
    }

    public getUnreadNotifications(data: NucleoohNotification[]): number {
        return data.filter((notification) => !notification.read_at).length;
    }
}
