/* eslint-disable @typescript-eslint/no-explicit-any */
import { Overlay, OverlayRef } from '@angular/cdk/overlay';
import { TemplatePortal } from '@angular/cdk/portal';
import { LowerCasePipe, NgClass, NgTemplateOutlet } from '@angular/common';
import {
    ChangeDetectionStrategy,
    Component,
    OnDestroy,
    OnInit,
    TemplateRef,
    ViewChild,
    ViewContainerRef,
    ViewEncapsulation,
    effect,
    signal,
    untracked,
} from '@angular/core';
import { MatButton, MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { InvianTimeAgoPipe } from '@invian/pipes/time-ago/time-ago.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { TranslateModule } from '@ngx-translate/core';
import { setParams } from '@shared/functions/set-params';
import { Person } from '@shared/models/person.model';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { Notification, NotificationType } from '@shared/services/notifications/notifications.model';
import { NotificationsService } from '@shared/services/notifications/notifications.service';
import { PersonService } from '@shared/services/person.service';
import { ProfileService } from '@shared/services/profile.service';
import { concat } from 'lodash-es';
import { InfiniteScrollDirective } from 'ngx-infinite-scroll';
import { Subject } from 'rxjs';

@Component({
    selector: 'notifications',
    templateUrl: './notifications.component.html',
    encapsulation: ViewEncapsulation.None,
    changeDetection: ChangeDetectionStrategy.OnPush,
    exportAs: 'notifications',
    imports: [
        NgClass,
        NgTemplateOutlet,
        LowerCasePipe,
        RouterLink,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatProgressSpinnerModule,
        MatMenuModule,
        InfiniteScrollDirective,
        TranslateModule,
        InvianMediaFilesComponent,
        InvianDatesPipe,
        InvianTimeAgoPipe,
    ],
})
export class NotificationsComponent implements OnDestroy, OnInit {
    @ViewChild('notificationsOrigin') private notificationsOrigin!: MatButton;
    @ViewChild('notificationsPanel') private notificationsPanel!: TemplateRef<any>;

    private overlayRef?: OverlayRef;
    private onDestroy: Subject<void> = new Subject<void>();
    private offset = 1;

    protected notifications = signal<Notification[]>([]);
    protected persons = new Map<number, Person>();
    protected notificationTypes = NotificationType;
    protected unreadCount = signal(0);
    protected loading = {
        all: false,
        items: new Set<number>(),
    };
    protected viewAll = false;
    protected resultsLength = 0;

    /**
     * Constructor
     */
    constructor(
        private overlay: Overlay,
        private viewContainerRef: ViewContainerRef,
        private invianMessages: InvianMessagesService,
        private profileService: ProfileService,
        private notificationsService: NotificationsService,
        private personService: PersonService
    ) {
        effect(() => {
            this.notificationsService.notificationRefresh();
            untracked(() => {
                this.getUnreadNotifications();
                this.getNotifications(true);
            });
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    /**
     * On init
     */
    ngOnInit(): void {
        this.getUnreadNotifications();
        this.getNotifications(true);
    }

    /**
     * On destroy
     */
    ngOnDestroy(): void {
        // Unsubscribe from all subscriptions
        this.onDestroy.next();
        this.onDestroy.complete();

        // Dispose the overlay
        if (this.overlayRef) {
            this.overlayRef.dispose();
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getUnreadNotifications(): void {
        const userId = this.profileService.profile.id;

        const params = {
            fields: [],
            sort: { created_at: SortDirection.DESC },
            limit: 1,
            offset: 1,
            types: [
                NotificationType.AFFECTED_CAMPAIGN,
                NotificationType.CAMPAIGN_DETAIL,
                NotificationType.CAMPAIGN_DIVISIONS,
                NotificationType.AFFECTED_CAMPAIGNS_SUMMARY,
            ],
            read: false,
            users: userId,
        };
        this.notificationsService.get(params).subscribe({
            next: (response) => {
                this.unreadCount.set(response.meta.total);
            },
        });
    }

    private getParams(): QueryParams {
        const userId = this.profileService.profile.id;

        const defaultParams: QueryParams = {
            fields: [],
            sort: { created_at: SortDirection.DESC },
            limit: this.viewAll ? 10 : undefined,
            offset: this.viewAll ? this.offset : undefined,
            paginate: this.viewAll ? true : false,
        };

        const queryParams: QueryParams = {
            types: [
                NotificationType.AFFECTED_CAMPAIGN,
                NotificationType.CAMPAIGN_DETAIL,
                NotificationType.CAMPAIGN_DIVISIONS,
                NotificationType.AFFECTED_CAMPAIGNS_SUMMARY,
            ],
            read: this.viewAll ? undefined : false,
            users: userId,
        };

        return setParams(defaultParams, queryParams);
    }

    private getPersons(): void {
        const userIds = new Set<number>();

        this.notifications().forEach((item) => {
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

    private updateNotification(notificationId: number, read: boolean): void {
        const params = {
            ids: [notificationId],
            read: read,
        };
        this.notificationsService.update(params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                const readAt = response.data[0].read_at;

                if (this.viewAll) {
                    const notification = this.notifications().find((item) => item.id === notificationId);
                    if (notification) notification.read_at = readAt;
                } else {
                    this.notifications.set(this.notifications().filter((item) => item.id !== notificationId));
                    this.resultsLength--;
                }

                this.unreadCount.update((value) => value + (readAt ? -1 : 1));
                this.loading.items.delete(notificationId);

                this.notificationsService.setNotificationRefresh();
            },
            error: () => {
                this.loading.items.delete(notificationId);
            },
        });
    }

    /**
     * Create the overlay
     */
    private createOverlay(): void {
        // Create the overlay
        this.overlayRef = this.overlay.create({
            hasBackdrop: true,
            backdropClass: 'fuse-backdrop-on-mobile',
            scrollStrategy: this.overlay.scrollStrategies.block(),
            positionStrategy: this.overlay
                .position()
                .flexibleConnectedTo(this.notificationsOrigin._elementRef.nativeElement)
                .withLockedPosition(true)
                .withPush(true)
                .withPositions([
                    {
                        originX: 'start',
                        originY: 'bottom',
                        overlayX: 'start',
                        overlayY: 'top',
                    },
                    {
                        originX: 'start',
                        originY: 'top',
                        overlayX: 'start',
                        overlayY: 'bottom',
                    },
                    {
                        originX: 'end',
                        originY: 'bottom',
                        overlayX: 'end',
                        overlayY: 'top',
                    },
                    {
                        originX: 'end',
                        originY: 'top',
                        overlayX: 'end',
                        overlayY: 'bottom',
                    },
                ]),
        });

        // Detach the overlay from the portal on backdrop click
        this.overlayRef.backdropClick().subscribe(() => {
            this.overlayRef?.detach();
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Open the notifications panel
     */
    public openPanel(): void {
        // Return if the notifications panel or its origin is not defined
        if (!this.notificationsPanel || !this.notificationsOrigin) {
            return;
        }

        // Create the overlay if it doesn't exist
        if (!this.overlayRef) {
            this.createOverlay();
        }

        // Attach the portal to the overlay
        this.overlayRef?.attach(new TemplatePortal(this.notificationsPanel, this.viewContainerRef));
    }

    /**
     * Marca la notificación como leída al hacer clic en el link de navegación
     */
    public markAsRead(notification: Notification): void {
        if (!notification.read_at) {
            this.toggleRead(notification);
        }
        this.closePanel();
    }

    /**
     * Close the notifications panel
     */
    public closePanel(): void {
        this.overlayRef?.detach();
    }

    /**
     * Toggle read status of the given notification
     */
    public toggleRead(notification: Notification): void {
        if (this.loading.all || this.loading.items.has(notification.id)) return;

        this.loading.items.add(notification.id);

        this.updateNotification(notification.id, !notification.read_at);
    }

    /**
     * Track by function for ngFor loops
     *
     * @param index
     * @param item
     */
    public trackByFn(index: number, item: any): any {
        return item.id || index;
    }

    public onScrollDown(): void {
        if (this.loading.all || this.notifications().length === this.resultsLength) return;

        this.getNotifications();
    }

    public getNotifications(clear = false): void {
        this.loading.all = true;

        if (clear) {
            this.offset = 1;
            this.resultsLength = 0;
            this.notifications.set([]);
        } else {
            this.offset++;
        }

        this.notificationsService.get(this.getParams()).subscribe({
            next: (response) => {
                this.notifications.update((value) => (clear ? response.data : concat(value, response.data)));
                this.resultsLength = this.viewAll ? response.meta.total : response.data.length;
                this.loading.all = false;

                this.getPersons();
            },
            error: () => {
                this.loading.all = false;
            },
        });
    }
}
