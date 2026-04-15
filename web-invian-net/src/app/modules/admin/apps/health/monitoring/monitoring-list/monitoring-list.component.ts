/* eslint-disable @typescript-eslint/no-explicit-any */
import { DecimalPipe, LowerCasePipe, NgClass, NgTemplateOutlet } from '@angular/common';
import { AfterViewInit, Component, OnDestroy } from '@angular/core';
import { FormControl } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { PageEvent } from '@angular/material/paginator';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { InvianFilterOptionMenusComponent } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.component';
import { FilterColumns } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.model';
import { InvianFilterSimpleMenusComponent } from '@invian/components/filter-menu/filter-simple-menus/filter-simple-menus.component';
import { InvianHideOptionComponent } from '@invian/components/filter-menu/hide-option-menu/hide-option-menu.component';
import { InvianOrderOptionComponent } from '@invian/components/filter-menu/order-option-menu/order-option-menu.component';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianTimeAgoPipe } from '@invian/pipes/time-ago/time-ago.pipe';
import { InvianFiltersService } from '@invian/services/filters/filters.service';
import { UnitsDialogComponent } from '@modules/admin/apps/health/monitoring/monitoring-list/dialog/dialog.component';
import { Device, ILicence } from '@modules/admin/apps/health/monitoring/monitoring.model';
import { HealthUnitsService } from '@modules/admin/apps/health/monitoring/monitoring.service';
import { AuthService } from '@modules/auth/auth.service';
import { TranslateModule } from '@ngx-translate/core';
import { setParams } from '@shared/functions/set-params';
import { SortDirection } from '@shared/models/query-params';
import { PaginatedResponse } from '@shared/models/response.models';
import { PageSizeService } from '@shared/services/page-size.service';
import { SocketEvents } from '@shared/services/websocket/websocket.model';
import { WebSocketService } from '@shared/services/websocket/websocket.service';
import { differenceInSeconds } from 'date-fns';
import { assign, cloneDeep, get } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

interface Filters {
    cities?: number;
}

interface DeviceDetails {
    cpu_percentage: number;
    ram_percentage: number;
    disk_percentage: number;
    temp_percentage: number;
    last_beat: string;
    on: boolean;
}

@Component({
    selector: 'app-units-list',
    templateUrl: './monitoring-list.component.html',
    imports: [
        NgClass,
        DecimalPipe,
        LowerCasePipe,
        NgTemplateOutlet,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatMenuModule,
        TranslateModule,
        InvianTimeAgoPipe,
        InvianDatesPipe,
        InvianCallbackPipe,
        InvianBreadCrumbComponent,
        InvianSearchOptionComponent,
        InvianFilterSimpleMenusComponent,
        InvianFilterOptionMenusComponent,
        InvianOrderOptionComponent,
        InvianHideOptionComponent,
        InvianTableComponent,
        InvianNumbersPipe,
    ],
})
export class MonitoringListComponent implements AfterViewInit, OnDestroy {
    private dataSource: any[] = [];
    private socketOpen = false;
    private socketAuthorized = false;
    private isSocketOpenInterval: number | undefined;
    private filtersSelected: Filters = {};
    private search: string | null = '';
    private onDestroy = new Subject<void>();

    public loadingSocket = true;
    public filteredDataSource: any[] = [];
    public loading = true;
    public resultsLength = 0;
    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };
    public statusSummary: [string, number][] = [];
    public statusFormControl = new FormControl<string | null>(null);
    public deviceDetails = new Map<number, DeviceDetails>();

    public columns: Columns[] = [
        {
            header: { key: 'status', label: 'status.label' },
            cell: 'status',
            type: 'template',
            sortable: false,
            hide: { label: 'status.label', visible: true },
        },
        {
            header: { key: 'unit.name', label: 'unit.label' },
            cell: 'unit.name',
            type: 'template',
            sortable: true,
            hide: { label: 'unit.label', visible: true },
        },
        {
            header: { key: 'details.cpu', label: 'CPU' },
            cell: 'details.cpu',
            type: 'template',
            sortable: true,
            hide: { label: 'CPU', visible: true },
        },
        {
            header: { key: 'details.ram', label: 'RAM' },
            cell: 'details.ram',
            type: 'template',
            sortable: true,
            hide: { label: 'RAM', visible: true },
        },
        {
            header: { key: 'details.disk', label: 'storage.label' },
            cell: 'details.disk',
            type: 'template',
            sortable: true,
            hide: { label: 'storage.label', visible: true },
        },
        {
            header: { key: 'last_beat', label: 'last_beat' },
            cell: 'dates.last_beat',
            type: 'template',
            sortable: false,
            hide: { label: 'last_beat', visible: true },
        },
        {
            header: { key: 'details_cpu_percentage', label: 'cpu.used' },
            cell: '',
            type: 'template',
            sortable: false,
            hide: { label: 'cpu.used', visible: true },
        },
        {
            header: { key: 'details_ram_percentage', label: 'ram.used' },
            cell: '',
            type: 'template',
            sortable: false,
            hide: { label: 'ram.used', visible: true },
        },
        {
            header: { key: 'units_used_storage', label: 'storage.used' },
            cell: 'units.used_storage',
            type: 'template',
            sortable: false,
            hide: { label: 'storage.used', visible: true },
        },
        {
            header: { key: 'units_temp', label: 'temperature.label' },
            cell: 'units.temp',
            type: 'template',
            sortable: false,
            hide: { label: 'temperature.label', visible: true },
        },
        {
            header: { key: 'created_at', label: 'created_date.label' },
            cell: 'created_at',
            type: 'date',
            sortable: true,
            hide: { label: 'created_date.label', visible: true },
        },
        {
            header: { key: 'options', label: '' },
            cell: 'id',
            type: 'template',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];

    public statusSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'key',
            labels: 'name',
        },
        dataSource: [
            {
                key: 'online',
                name: 'online.label',
            },
            {
                key: 'offline',
                name: 'offline.label',
            },
        ],
    };

    public filterColumns: FilterColumns[] = [
        {
            type: 'fast',
            filter: 'cities',
            label: 'city.label',
            cleanable: true,
            multiple: false,
            searchable: true,
            fieldConfig: {
                value: 'id',
                labels: 'name',
            },
            serviceParams: {
                route: 'l10n/cities',
                params: {
                    fields: ['id', 'name'],
                    contains: { fields: ['name'] },
                    paginate: false,
                },
            },
        },
    ];

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private matDialog: MatDialog,
        public pageSizeService: PageSizeService,
        private authService: AuthService,
        private invianFiltersService: InvianFiltersService,
        private healthUnitsService: HealthUnitsService,
        private webSocketService: WebSocketService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngAfterViewInit(): void {
        this.recoverFilters();
        this.getDevices();
        this.handleSocket();
    }

    ngOnDestroy(): void {
        clearInterval(this.isSocketOpenInterval);
        this.webSocketService.disconnect();

        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // Private methods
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

            if (data.event === SocketEvents.SET_FRONT_DEVICES && data.message === 'ok') {
                this.loadingSocket = false;
            }

            if (data.event === SocketEvents.DEVICE || data.event === SocketEvents.FRONT_DEVICE) {
                this.setUnitDeviceValues(data.data);
                this.getStatusSummary();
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

    private recoverFilters(): void {
        const savedFilters = this.invianFiltersService.getAll();

        if (!savedFilters) return;

        this.filtersSelected = savedFilters.filtersSelected ?? this.filtersSelected;
        this.sort = savedFilters.sort ?? this.sort;
        this.search = savedFilters.search ?? this.search;
    }

    private getDevices(): void {
        this.loading = true;

        this.healthUnitsService.getDevices(this.getParams()).subscribe({
            next: (response) => {
                this.setData(response);
            },
            complete: () => {
                this.loading = false;
            },
        });
    }

    private getParams(): any {
        const defaultParams = {
            fields: [],
            contains: {
                fields: ['unit.name'],
                text: this.search,
            },
            sort: { [this.sort.active]: this.sort.direction },
            paginate: false,
        };

        const queryParams = setParams(defaultParams, this.filtersSelected);

        this.invianFiltersService.set('filtersSelected', this.filtersSelected);
        this.invianFiltersService.set('sort', this.sort);

        return queryParams;
    }

    private setData(response: PaginatedResponse<ILicence[]>): void {
        response.data.forEach((element: any) => {
            element.details.disk = get(element, `details.disks.${element.details.hdd_os}`);
        });

        this.dataSource = response.data;

        this.onFilteredDataSource();

        this.isSocketOpenInterval = setInterval(() => {
            if (this.socketOpen === true && this.socketAuthorized === true) {
                clearInterval(this.isSocketOpenInterval);

                this.sendDevices();
            }
        }, 1000);

        this.loading = false;
    }

    private onFilteredDataSource(): void {
        this.filteredDataSource = cloneDeep(
            this.dataSource.filter((x) => {
                const status = this.deviceDetails.get(x.device.id)?.on ?? false;

                return this.statusFormControl.value
                    ? status === (this.statusFormControl.value === 'online' ? true : false)
                    : true;
            })
        );
    }

    private getPercentage(total: number, current: number): number {
        if (total === undefined || !total || total === 0 || current === undefined || !current || current === 0) {
            return 0;
        } else {
            let response = (current / total) * 100;
            if (response > 100) {
                response = 100;
            }
            return Number(response.toFixed(0));
        }
    }

    private getTemperaturePercentageTemp(element: any, limitSensors: any, currentSensors: any): any {
        let max = 0;
        let max_sensor = null;
        let percentage = null;

        for (const sensor in currentSensors) {
            if (currentSensors[sensor] >= max) {
                max = currentSensors[sensor];
                max_sensor = sensor;
            }
        }

        if (max_sensor && limitSensors) {
            percentage = this.getPercentage(limitSensors[max_sensor], max);
        }

        return percentage;
    }

    private sendDevices(): void {
        const devices = this.dataSource.map((element) => element.device.id);

        if (devices.length === 0) return;

        this.webSocketService.send({
            event: SocketEvents.SET_FRONT_DEVICES,
            data: {
                devices: devices,
            },
        });
    }

    private setUnitDeviceValues(device: any): void {
        const currentValuesWS: Device = device;

        const element = this.dataSource.find((el) => el.device.id === currentValuesWS?.ud_id);

        if (element) {
            this.deviceDetails.set(element.device.id, {
                cpu_percentage: this.getPercentage(element.details.cpu, currentValuesWS.cpu),
                ram_percentage: this.getPercentage(element.details.ram, currentValuesWS.ram),
                disk_percentage: this.getPercentage(get(element, 'details.disks.C'), currentValuesWS.disk?.C),
                temp_percentage: this.getTemperaturePercentageTemp(
                    element,
                    element.details.temperatures,
                    currentValuesWS.temp
                ),
                last_beat: currentValuesWS.current_timestamp!,
                on: this.getUnitDeviceStatus(currentValuesWS),
            });
        }
    }

    /**
     * Get the status of the unit device based on the timestamp
     * @param unitDevice
     * @returns type boolean
     */
    private getUnitDeviceStatus(unitDevice: Device): boolean {
        const date = new Date(unitDevice.timestamp ?? unitDevice.ts);
        const now = new Date();
        const difference: number = differenceInSeconds(now, date);
        const minutes = Math.round(difference / 60) % 60;

        return minutes > 3 ? false : true;
    }

    private getStatusSummary(): void {
        const statusSummary = new Map<string, number>();

        this.deviceDetails.forEach((value) => {
            if (value.on) {
                statusSummary.set('online', (statusSummary.get('online') ?? 0) + 1);
            }
        });

        statusSummary.set('offline', this.dataSource.length - (statusSummary.get('online') ?? 0));

        this.statusSummary = Array.from(statusSummary);
    }

    // -----------------------------------------------------------------------------------------------------
    // Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSearch(value: string | null): void {
        this.search = value;
        this.getDevices();
    }

    public getBackgroundColorStatus(status: string) {
        switch (status) {
            case 'offline':
                return 'bg-error-50 text-error-800 dark:bg-white dark:bg-opacity-5 dark:text-error-500';
            case 'online':
                return 'bg-success-50 text-success-800 dark:bg-white dark:bg-opacity-5 dark:text-success-500';
            default:
                return '';
        }
    }

    public onStatusChange(): void {
        this.onFilteredDataSource();
    }

    public getFilters(values: Filters): void {
        assign(this.filtersSelected, values);
        this.getDevices();
    }

    public onPageChange(value: PageEvent): void {
        this.pageSizeService.setPageSize(value.pageSize);
        this.getDevices();
    }

    /**
     * Sort table
     * @param value : Sort - sort value
     */
    public getSort(value: Sort): void {
        this.sort = value;
        this.getDevices();
    }

    /**
     * Get current columns of the table
     * @param value : Colums[] - columns of the table
     */
    public getColumns(value: Columns[]): void {
        this.columns = value;
    }

    public onSelectRow(id: any): void {
        this.router.navigate([`/apps/health/status/details/${id}`]);
    }

    public openOptionsDialog(device: Device): void {
        this.matDialog
            .open(UnitsDialogComponent, {
                width: '100%',
                maxWidth: '375px',
                autoFocus: false,
                disableClose: true,
                data: device,
            })
            .afterClosed()
            .subscribe((result: any) => {
                if (result) {
                    this.healthUnitsService
                        .editTarget(device.id, {
                            options: result,
                        })
                        .subscribe(() => {
                            this.getDevices();
                        });
                }
            });
    }
}
