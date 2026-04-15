/* eslint-disable @typescript-eslint/no-explicit-any */
import { NgClass } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { ActivatedRoute } from '@angular/router';
import { InvianFilterDateComponent } from '@invian/components/filter-menu/filter-date/filter-date.component';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { DateRange } from '@invian/pipes/dates/dates.models';
import { BasicInfoComponent } from '@modules/admin/apps/health/monitoring/monitoring-details/basic-info/basic-info.component';
import { BlackListComponent } from '@modules/admin/apps/health/monitoring/monitoring-details/black-list/black-list.component';
import { ChartsComponent } from '@modules/admin/apps/health/monitoring/monitoring-details/charts/charts.component';
import { NewApplicationsDialogComponent } from '@modules/admin/apps/health/monitoring/monitoring-details/new-applications/new-applications.component';
import { RemoteOrdersComponent } from '@modules/admin/apps/health/monitoring/monitoring-details/remote-orders/remote-orders.component';
import { WhiteListComponent } from '@modules/admin/apps/health/monitoring/monitoring-details/white-list/white-list.component';
import { HealthUnitsService } from '@modules/admin/apps/health/monitoring/monitoring.service';
import { HealthLicence } from '@modules/admin/apps/health/settings/licences/licence.models';
import { AuthService } from '@modules/auth/auth.service';
import { TranslateModule } from '@ngx-translate/core';
import { SocketEvents } from '@shared/services/websocket/websocket.model';
import { WebSocketService } from '@shared/services/websocket/websocket.service';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'app-units-details',
    templateUrl: './monitoring-details.component.html',
    imports: [
        NgClass,
        MatTabsModule,
        MatButtonModule,
        MatIconModule,
        TranslateModule,
        InvianHeaderDetailsComponent,
        InvianFilterDateComponent,
        ChartsComponent,
        BasicInfoComponent,
        WhiteListComponent,
        BlackListComponent,
        RemoteOrdersComponent,
    ],
})
export class MonitoringDetailsComponent implements OnInit, OnDestroy {
    private id?: number;
    private licenceId?: number;
    private selectedTabOption?: number;
    private socketOpen = false;
    private socketAuthorized = false;
    private isSocketOpenInterval: number | undefined;
    private onDestroy = new Subject<void>();

    public actualData?: HealthLicence;
    public loadingSocket = true;
    public deviceDetails: any | null = null;

    public lazyOpened: Record<string, boolean> = {
        settings: false,
        remoteOrders: false,
    };

    /**
     * Constructor
     */
    constructor(
        private activatedRoute: ActivatedRoute,
        private matDialog: MatDialog,
        private healthUnitsService: HealthUnitsService,
        private webSocketService: WebSocketService,
        private authService: AuthService
    ) {
        this.activatedRoute.params.subscribe((params) => {
            if (params['id']) {
                this.licenceId = parseInt(params['id']);
            }
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.activatedRoute.params.subscribe((params) => {
            if (params['id']) {
                this.id = parseInt(params['id']);
                this.getUnitDevice();
                this.handleSocket();
            }
        });
    }

    ngOnDestroy(): void {
        clearInterval(this.isSocketOpenInterval);
        this.webSocketService.disconnect();

        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private handleSocket(): void {
        this.webSocketService.connect();

        /* WHEN CONNECTION IS OPEN */
        this.webSocketService.onOpen$.pipe(takeUntil(this.onDestroy)).subscribe(() => {
            this.webSocketService.send({
                event: SocketEvents.FRONT_LOGIN,
                data: {
                    Authorization: this.authService.token,
                },
            });

            this.socketOpen = true;
        });

        /* WHEN RECEIVING MESSAGES FROM WEBSOCKET */
        this.webSocketService.onMessage$.pipe(takeUntil(this.onDestroy)).subscribe((data: any) => {
            if (data.event === SocketEvents.FRONT_LOGIN && data.message === SocketEvents.AUTHORIZED) {
                this.socketAuthorized = true;
            }

            if (data.event === SocketEvents.SET_DEVICE_REMOTE && data.data.length > 0) {
                this.healthUnitsService.setRefreshCommands(true);
            }

            if (data.event === SocketEvents.SET_FRONT_DEVICE && data.message === 'ok') {
                this.loadingSocket = false;
            }

            if (data.event === SocketEvents.DEVICE || data.event === SocketEvents.FRONT_DEVICE) {
                this.deviceDetails = data.data;
                this.healthUnitsService.setWsInfoDevice(data.data);
            }
        });

        /* WHEN CONNECTION IS CLOSED OR ERROR */
        this.webSocketService.onError$.pipe(takeUntil(this.onDestroy)).subscribe(() => {
            clearInterval(this.isSocketOpenInterval);
            this.loadingSocket = false;
            this.socketOpen = false;
            this.socketAuthorized = false;
        });
    }

    private getUnitDevice(): void {
        if (!this.id) return;

        const params = {
            fields: ['id', 'name', 'unit.name', 'device.*', 'details.*', 'options'],
        };
        this.healthUnitsService.getUnitDevice(this.id, params).subscribe({
            next: (resp) => {
                this.actualData = resp.data;
                this.healthUnitsService.setUnitDevice(resp.data);

                this.isSocketOpenInterval = setInterval(() => {
                    if (this.socketOpen === true && this.socketAuthorized === true) {
                        clearInterval(this.isSocketOpenInterval);

                        this.sendDevices();
                    }
                }, 1000);
            },
        });
    }

    private sendDevices(): void {
        if (!this.actualData) return;

        this.webSocketService.send({
            event: SocketEvents.SET_FRONT_DEVICE,
            data: {
                devices: [this.actualData.device.id],
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public selectedTab(index: number) {
        this.selectedTabOption = index;
    }

    public openDialog(): void {
        if (!this.actualData) return;

        this.matDialog.open(NewApplicationsDialogComponent, {
            width: '100%',
            maxWidth: '375px',
            autoFocus: false,
            data: {
                licenceId: this.licenceId,
                vhUnitDeviceId: this.actualData!.id,
                unitDeviceId: this.actualData!.device.id,
                selectedTabOption: this.selectedTabOption,
            },
        });
    }

    public onRangeDatesChange(value: DateRange<Date> | null) {
        if (!value) {
            return;
        }
        this.healthUnitsService.setFilterDates(value);
    }

    public onTabChange(event: any) {
        if (event === 2) {
            this.lazyOpened['settings'] = true;
        }
        if (event === 3) {
            this.lazyOpened['remoteOrders'] = true;
        }
    }
}
