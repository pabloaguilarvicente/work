/* eslint-disable @typescript-eslint/no-explicit-any */
import { DOCUMENT, NgClass } from '@angular/common';
import {
    ApplicationRef,
    Component,
    ComponentFactoryResolver,
    ComponentRef,
    ElementRef,
    Inject,
    Injector,
    OnDestroy,
    OnInit,
    TemplateRef,
    ViewChild,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatRadioModule } from '@angular/material/radio';
import { MatDrawer, MatSidenavModule } from '@angular/material/sidenav';
import { MatSort } from '@angular/material/sort';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { FuseConfigService } from '@fuse/services/config/config.service';
import { InvianFilterDateComponent } from '@invian/components/filter-menu/filter-date/filter-date.component';
import { InvianFilterOptionMenusComponent } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.component';
import { FilterColumns } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.model';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { MAP_DARK_STYLE, latLongCountries } from '@invian/components/google-map/google-map.model';
import { LoaderService } from '@invian/components/google-map/loader.service';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { TaskActivitities, WorkOrders } from '@modules/admin/apps/task/work-order-results/work-order-map.model';
import { InfoWindowsComponent } from '@modules/admin/apps/task/work-order-results/work-order-map/info-windows/info-windows.component';
import {
    defaultMarkerLabel,
    statusList,
} from '@modules/admin/apps/task/work-order-results/work-order-map/work-order-map.model';
import { WorkOrdersService } from '@modules/admin/apps/task/work-orders/work-orders.service';
import { Coordinates } from '@modules/admin/settings/inventory/units/unit.model';
import { TranslateModule } from '@ngx-translate/core';
import { LayoutInfoBodyComponent } from '@shared/components/layout-info-body/layout-info-body.component';
import { setParams } from '@shared/functions/set-params';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { PageSizeService } from '@shared/services/page-size.service';
import { ProfileService } from '@shared/services/profile.service';
import { ThemeService } from '@shared/services/theme.service';
import { differenceInDays, differenceInHours, differenceInMinutes, differenceInSeconds, subMonths } from 'date-fns';
import { clamp, cloneDeep, find, get, set, some, uniqBy } from 'lodash-es';
import { NgApexchartsModule } from 'ng-apexcharts';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'work-order-map',
    templateUrl: './work-order-map.component.html',
    imports: [
        MatSort,
        NgClass,
        ReactiveFormsModule,
        MatPaginatorModule,
        MatMenuModule,
        MatTooltipModule,
        MatButtonModule,
        MatIconModule,
        MatProgressSpinnerModule,
        MatRadioModule,
        MatFormFieldModule,
        MatInputModule,
        MatSidenavModule,
        MatTableModule,
        MatDatepickerModule,
        TranslateModule,
        InvianFilterDateComponent,
        NgApexchartsModule,
        InvianSearchOptionComponent,
        InvianFilterOptionMenusComponent,
        InvianDatesPipe,
        InvianMediaFilesComponent,
        InvianCallbackPipe,
        InfoWindowsComponent,
    ],
})
export class WorkOrderMapComponent implements OnInit, OnDestroy {
    @ViewChild(MatDrawer, { static: true }) drawer!: MatDrawer;
    @ViewChild('fullScreen') fullScreen?: ElementRef;
    @ViewChild('infoWindows') infoWindows?: InfoWindowsComponent;
    @ViewChild('map', { static: true }) mapElement: any;
    @ViewChild(MatSort, { static: true }) sort!: MatSort;
    @ViewChild(MatPaginator, { static: true }) matPaginator!: MatPaginator;

    private onDestroy: Subject<void> = new Subject<void>();
    private componentRef?: ComponentRef<LayoutInfoBodyComponent>;
    private countryCode?: string = this.profileService.profile.client?.country!.abbr;

    private groupByUnits: any[] = [];
    private infowindow?: google.maps.InfoWindow;
    private latitude = -12.04309158781776;
    private longitude = -77.04448250043498;
    private mapProperties?: google.maps.MapOptions;
    private markerIcon: any = null;
    private markerLabel: any = defaultMarkerLabel;
    private markers: any[] = [];
    private polyline: any[] = [];
    private status = statusList;

    public containerHeight = 400;
    public displayedColumnsByUnits: string[] = ['position', 'order', 'unit'];
    public element: any;
    public isFullscreen = false;
    public loading = true;
    public map?: google.maps.Map;
    public resultsLength = 0;
    public selectedMarker?: any = null;
    public workOrders: TaskActivitities[] = [];

    public filterGroupControl = new FormGroup({
        ranges: new FormGroup({
            start: new FormControl(subMonths(new Date(), 1)),
            end: new FormControl(new Date()),
        }),
        search: new FormControl<string | null>(null),
        cities: new FormControl<number | null>(null),
        unit_types: new FormControl<number[]>([]),
        routes: new FormControl<number | null>(null),
        finalized_by: new FormControl<number[]>([]),
    });

    public filterColumns: FilterColumns[] = [
        {
            type: 'fast',
            filter: 'finalized_by',
            label: 'finalized.by',
            cleanable: true,
            multiple: true,
            searchable: true,
            fieldConfig: {
                value: 'user.users_id',
                avatar: 'user.avatar_url',
                labels: (row) => `${row.user.name} ${row.user.lastname}`,
                captions: 'group.name',
            },
            serviceParams: {
                route: 'task/groups/users',
                params: {
                    fields: ['id', 'user', 'group'],
                    contains: { fields: ['user.name', 'user.lastname', 'group.name'] },
                    sort: { name: SortDirection.ASC },
                    paginate: false,
                },
            },
        },
        {
            type: 'fast',
            filter: 'cities',
            label: 'city.label',
            cleanable: true,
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
                    sort: { name: SortDirection.ASC },
                    paginate: false,
                },
            },
        },
        {
            type: 'fast',
            filter: 'routes',
            label: 'routes.label',
            cleanable: true,
            multiple: false,
            searchable: true,
            fieldConfig: {
                value: 'id',
                labels: 'name',
            },
            serviceParams: {
                route: 'task/custom/routes',
                params: {
                    fields: ['id', 'name'],
                    contains: { fields: ['name'] },
                    sort: { name: SortDirection.ASC },
                    paginate: false,
                },
            },
        },
        {
            type: 'fast',
            filter: 'unit_types',
            label: 'unit_type.label',
            cleanable: true,
            multiple: true,
            searchable: true,
            fieldConfig: {
                value: 'id',
                labels: 'name',
            },
            serviceParams: {
                route: 'units/types',
                params: {
                    fields: ['id', 'name'],
                    contains: { fields: ['name'] },
                    sort: { name: SortDirection.ASC },
                    paginate: false,
                },
            },
        },
    ];

    /**
     * Constructor
     */
    constructor(
        public pageSizeService: PageSizeService,
        private elementRef: ElementRef,
        private injector: Injector,
        @Inject(DOCUMENT) private document: Document,
        private profileService: ProfileService,
        private applicationRef: ApplicationRef,
        private fuseConfigService: FuseConfigService,
        private router: Router,
        private resolver: ComponentFactoryResolver,
        private workOrdersService: WorkOrdersService,
        private themeService: ThemeService,
        private loaderService: LoaderService
    ) {
        this.updateMapHeight();

        if (this.countryCode) {
            const latLang = latLongCountries[this.countryCode];
            if (latLang) {
                this.latitude = latLang.latitude;
                this.longitude = latLang.longitude;
            }
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.countryCode = this.profileService.profile.client?.country!.abbr;
        if (this.countryCode) {
            const latLang = latLongCountries[this.countryCode];
            if (latLang) {
                this.latitude = latLang.latitude;
                this.longitude = latLang.longitude;
            }
        }

        this.loaderService.load().then(() => {
            this.markerIcon = {
                url: '',
                size: new google.maps.Size(34, 40),
                origin: new google.maps.Point(0, 0),
                anchor: new google.maps.Point(18, 18),
                labelOrigin: new google.maps.Point(16, 15),
            };
            this.infowindow = new google.maps.InfoWindow();
            this.initMap();
            this.getWorkOrders();
        });
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Activate fullscreen mode
     */
    private activateFullScreen(): void {
        if (this.element.requestFullscreen) {
            this.element.requestFullscreen();
        } else if (this.element.mozRequestFullScreen) {
            this.element.mozRequestFullScreen();
        } else if (this.element.webkitRequestFullscreen) {
            this.element.webkitRequestFullscreen();
        } else if (this.element.msRequestFullscreen) {
            this.element.msRequestFullscreen();
        }
    }

    private getParams(): QueryParams {
        const defaultParams: QueryParams = {
            contains: {
                fields: ['code', 'unit.name'],
            },
            sort: { 'unit.distance': SortDirection.ASC },
            offset: this.matPaginator.pageIndex + 1,
            limit: this.matPaginator.pageSize,
        };

        const params: QueryParams = {
            reference_point: [this.latitude, this.longitude],
            type_licences: 'all',
            status: 'finalized',
            ranges: {
                start: Dates.startOrEnd('start', this.filterGroupControl.get('ranges.start')!.value),
                end: Dates.startOrEnd('end', this.filterGroupControl.get('ranges.end')!.value),
                field: 'finalized_at',
            },
            contains: {
                text: this.filterGroupControl.controls['search'].value,
            },
            cities: this.filterGroupControl.controls['cities'].value,
            unit_types: this.filterGroupControl.controls['unit_types'].value,
            routes: this.filterGroupControl.controls['routes'].value,
            finalized_by: this.filterGroupControl.controls['finalized_by'].value,
        };

        return setParams(defaultParams, params);
    }

    private getWorkOrders(): void {
        this.loading = true;
        this.workOrders = [];
        this.workOrdersService.getWorkOrders(this.getParams()).subscribe({
            next: (response: any) => {
                this.workOrders = response.data;
                this.resultsLength = response.meta.total;
                this.setWorkOrders(this.workOrders);
            },
        });
    }

    private initMap(): void {
        const mapProperties = {
            zoom: 14,
            fullscreenControl: false,
            center: new google.maps.LatLng(this.latitude, this.longitude),
            mapTypeId: google.maps.MapTypeId.ROADMAP,
            streetViewControl: true,
            ...this.mapProperties,
            styles: this.themeService.isDarkTheme ? MAP_DARK_STYLE : [],
        };
        this.map = new google.maps.Map(this.mapElement.nativeElement, mapProperties);

        this.themeService.themeChange.pipe(takeUntil(this.onDestroy)).subscribe(() => {
            const newMapProperties = {
                ...mapProperties,
                styles: this.themeService.isDarkTheme ? MAP_DARK_STYLE : [],
            };
            this.map?.setOptions(newMapProperties);
        });
    }

    private addMarkers(): void {
        this.clearMarkers();

        this.groupByUnits.forEach((each) => {
            let status;
            let markerLabel = this.markerLabel;

            if (each.orders?.length === 1) {
                status = get(this.status, each.status!);
                markerLabel = set(markerLabel, 'text', each.position?.toString());
                markerLabel = set(markerLabel, 'color', status.unselected.text);
            } else {
                status = get(this.status, 'group');
                markerLabel = undefined;
            }
            const markerIcon: any = set(this.markerIcon, 'url', status.unselected.icon);

            const marker: any = new google.maps.Marker({
                position: each.unit?.coordinates as Coordinates,
                title: `${each.unit?.name}`,
                label: markerLabel,
                icon: markerIcon,
            });

            this.markers.push(marker);

            marker['item'] = each;
            marker['status'] = status;
            marker.addListener('click', () => {
                if (each.orders?.length === 1) {
                    this.selectMarker(marker, each.orders[0]);
                } else {
                    const status: any = get(marker, 'status');
                    const item: any = get(marker, 'item');
                    this.markers.forEach((each) => {
                        if (each.getTitle() === item.unit?.name) {
                            const markerIcon = get(set(each, 'icon.url', status?.selected.icon), 'icon');
                            each.setIcon(markerIcon);
                            if (item.orders?.length === 1) {
                                const markerLabel = get(set(each, 'label.color', status?.selected.text), 'label');
                                each.setLabel(markerLabel);
                            } else {
                                each.setLabel('');
                            }
                        } else {
                            const markerIcon = get(set(each, 'icon.url', each.status?.unselected.icon), 'icon');
                            each.setIcon(markerIcon);
                            if (each.item!.orders?.length === 1) {
                                const markerLabel = get(set(each, 'label.color', status?.unselected.text), 'label');
                                each.setLabel(markerLabel);
                            } else {
                                each.setLabel(null);
                            }
                        }
                    });
                    this.setLayoutInfoWindows(marker);
                }

                this.setInitialCoordinates(get(marker, 'item.unit.coordinates') as Coordinates);
            });
            marker.setMap(this.map);
        });
    }

    /**
     * Clear markers of map
     */
    private clearMarkers(): void {
        this.markers.forEach((each) => each.setMap(null));
        this.markers.length = 0;
    }

    /**
     * Clear lines
     */
    private clearPolylines(): void {
        this.polyline.forEach((each: any) => each.setMap(null));
        this.polyline.length = 0;
    }

    /**
     * Close fullscreen mode
     */
    private closeFullScreen(): void {
        const elem = this.fullScreen?.nativeElement;
        if (this.document.exitFullscreen) {
            this.document.exitFullscreen();
        } else if (elem.mozCancelFullScreen) {
            elem.mozCancelFullScreen();
        } else if (elem.webkitExitFullscreen) {
            elem.webkitExitFullscreen();
        } else if (elem.msExitFullscreen) {
            elem.msExitFullscreen();
        }
    }

    private setGroupByUnits(workOrders: any): void {
        this.groupByUnits = uniqBy(cloneDeep(workOrders), 'unit.id');

        this.groupByUnits.forEach((each) => {
            delete each.order;
            each.orders = [];
        });

        workOrders.forEach((each: any) => {
            this.groupByUnits.forEach((item) => {
                if (item.unit?.id === each.unit?.id) {
                    item?.orders?.push(each);
                }
            });
        });

        if (workOrders && workOrders.length > 0) {
            this.setInitialCoordinates(workOrders[0].unit?.coordinates as Coordinates);
            this.addMarkers();
            this.setPolylines();
        } else {
            this.clearMarkers();
            this.clearPolylines();
        }
        this.loading = false;
    }

    /**
     * Set initial coordinate
     * @param coordinates
     */
    private setInitialCoordinates(coordinates: Coordinates): void {
        this.drawer.open();
        this.map?.setCenter(new google.maps.LatLng(coordinates.lat, coordinates.lng));
    }

    /**
     * Set layout to infowindow
     */
    private setLayoutInfoWindows(marker: google.maps.MVCObject): void {
        if (this.componentRef) {
            this.componentRef.destroy();
        }

        const compFactory = this.resolver.resolveComponentFactory(LayoutInfoBodyComponent);
        this.componentRef = compFactory.create(this.injector);
        this.componentRef = set(
            this.componentRef,
            'instance.template',
            this.infoWindows?.template as TemplateRef<HTMLElement>
        );
        this.componentRef.instance.templateData = marker;
        this.applicationRef?.attachView(this.componentRef.hostView);
        const div = document.createElement('div');
        div.appendChild(this.componentRef.location.nativeElement);
        this.infowindow?.setContent(div);
        this.infowindow?.open(this.map, marker);
    }

    /**
     * Set polylines
     */
    private setPolylines(): void {
        this.clearPolylines();

        const lineSymbol = {
            path: 'M30,15V30h0L15,15,0,30V15L15,0Z',
            fillColor: '#FFFFFF',
            fillOpacity: 1,
            strokeOpacity: 0,
            scale: 0.5,
            anchor: new google.maps.Point(15, 15),
        };

        const polyline: any = new google.maps.Polyline({
            path: this.workOrders.map((item) => {
                return item.unit?.coordinates as Coordinates;
            }),
            icons: [
                {
                    icon: lineSymbol,
                    repeat: '30px',
                },
            ],
            geodesic: true,
            strokeColor: '#05A0F5',
            strokeOpacity: 1,
            strokeWeight: 15,
        });

        polyline.setMap(this.map);

        this.polyline.push(polyline);
    }

    /**
     * Set Activities
     */
    private setWorkOrders(workOrders: any): void {
        workOrders.forEach((each: any, index: number) => {
            if (each.unit?.coordinates) {
                each.unit.coordinates = {
                    lat: parseFloat((each.unit.coordinates as string)[0]),
                    lng: parseFloat((each.unit.coordinates as string)[1]),
                };
            }

            if (each) {
                each.position = this.matPaginator.pageSize * this.matPaginator.pageIndex + index + 1;
            }

            if (each.image_url) {
                each.image_url = BaseUrl.format(each.order?.image_url as string);
            }

            if (each.generated?.at) {
                each.generated.at = Dates.format(each.generated.at, DateFormat.DATETIME_01);
            }

            if (each.generated?.avatar_url) {
                each.generated.avatar_url = BaseUrl.format(each.generated.avatar_url);
            }

            if (each.started?.at) {
                each.started.at = Dates.format(each.started.at, DateFormat.DATETIME_01);
            }

            if (each.started?.avatar_url) {
                each.started.avatar_url = BaseUrl.format(each.started.avatar_url);
            }

            if (each.finalized?.at) {
                each.finalized.at = Dates.format(each.finalized.at, DateFormat.DATETIME_01);
            }

            if (each.finalized?.avatar_url) {
                each.finalized.avatar_url = BaseUrl.format(each.finalized.avatar_url as string);
            }
        });

        this.setGroupByUnits(workOrders);
    }

    private updateMapHeight() {
        const layout = this.fuseConfigService.config.layout;
        const value: number = window.innerHeight;
        switch (layout) {
            case 'classic':
                this.containerHeight = clamp(value - 210, 400, Infinity);
                break;
            case 'classy':
                this.containerHeight = clamp(value - 210, 400, Infinity);
                break;
            case 'compact':
                this.containerHeight = clamp(value - 210, 400, Infinity);
                break;
            case 'dense':
                this.containerHeight = clamp(value - 210, 400, Infinity);
                break;
            case 'futuristic':
                this.containerHeight = clamp(value - 210, 400, Infinity);
                break;
            case 'thin':
                this.containerHeight = clamp(value - 210, 400, Infinity);
                break;
            case 'centered':
                this.containerHeight = clamp(value - 290, 400, Infinity);
                break;
            case 'enterprise':
                this.containerHeight = clamp(value - 354, 400, Infinity);
                break;
            case 'material':
                this.containerHeight = clamp(value - 351, 400, Infinity);
                break;
            case 'modern':
                this.containerHeight = clamp(value - 226, 400, Infinity);
                break;
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public close(): void {
        this.markers.forEach((each) => {
            if (each.getTitle() === this.selectedMarker?.unit!.name) {
                const markerIcon = get(set(each, 'icon.url', each.status.unselected.icon), 'icon');
                each.setIcon(markerIcon);

                if (this.selectedMarker?.orders!.length === 1) {
                    const markerLabel = get(set(each, 'label.color', each.status.unselected.text), 'label');
                    each.setLabel(markerLabel);
                }
            }
        });
    }

    public getDateDifference(end: string, start: string): string | null {
        const daysDifference = differenceInDays(new Date(end), new Date(start));
        const hoursDifference = differenceInHours(new Date(end), new Date(start)) % 24;
        const minutsDifference = differenceInMinutes(new Date(end), new Date(start)) % 60;
        const secDifference = differenceInSeconds(new Date(end), new Date(start)) % 60;

        let result = '';
        if (daysDifference > 0) {
            result += `${daysDifference}d `;
        }
        if (hoursDifference > 0) {
            result += ` ${hoursDifference}h `;
        }
        if (minutsDifference > 0) {
            result += ` ${minutsDifference}m `;
        }
        if (secDifference > 0) {
            result += `${secDifference}s `;
        }

        return result.trim();
    }

    public getSearch(): void {
        this.getWorkOrders();
    }

    public getSelection() {
        this.matPaginator.firstPage();
        this.getWorkOrders();
    }

    public handleExitFullScreen(): void {
        this.isFullscreen = !this.isFullscreen;
    }

    public onRangeDatesChange(value: DateRange<Date>): void {
        this.filterGroupControl.controls['ranges'].setValue(value);
        this.getWorkOrders();
    }

    public onSelectFromList(row: WorkOrders): void {
        const marker = find(this.markers, (marker) => some(marker.item.orders, (order) => order.id === row.id));
        if (marker) {
            this.selectMarker(marker, row);
            this.setLayoutInfoWindows(marker);
        }
    }

    public onSelectMarker(): void {
        this.router.navigate([`/apps/task/work-orders/details/${this.selectedMarker.order.id}`], {
            fragment: 'work-order-map',
        });
    }

    /**
     * Set layout to infowindow
     */
    public selectMarker(marker: google.maps.MVCObject, order: WorkOrders): void {
        this.selectedMarker = get(marker, 'item');

        this.selectedMarker = set(this.selectedMarker!, 'order', order);
        const itemUnitName = get(this.selectedMarker, 'unit.name');

        this.markers.forEach((each) => {
            const status = get(each, 'status', {});
            const selectedIcon = get(status, 'selected.icon');
            const unselectedIcon = get(status, 'unselected.icon');
            const selectedText = get(status, 'selected.text');
            const unselectedText = get(status, 'unselected.text');

            if (each.getTitle() === itemUnitName) {
                const markerIcon = get(set(each, 'icon.url', selectedIcon), 'icon');
                each.setIcon(markerIcon);

                if (get(each, 'item.orders.length', 0) === 1) {
                    const markerLabel = get(set(each, 'label.color', selectedText), 'label');
                    each.setLabel(markerLabel);
                } else {
                    each.setLabel(null);
                }
                this.setInitialCoordinates({ lat: each.position.lat(), lng: each.position.lng() });
            } else {
                const markerIcon = get(set(each, 'icon.url', unselectedIcon), 'icon');
                each.setIcon(markerIcon);

                if (get(each, 'item.orders.length', 0) === 1) {
                    const markerLabel = get(set(each, 'label.color', unselectedText), 'label');
                    each.setLabel(markerLabel);
                } else {
                    each.setLabel(null);
                }
            }
        });
        this.drawer.open();
    }

    public setPageSize(event: { pageSize: any }): void {
        this.pageSizeService.setPageSize(event.pageSize);
        this.getWorkOrders();
    }

    /**
     * Toggle the fullscreen mode
     */
    public toggleFullScreen(): void {
        this.isFullscreen = !this.isFullscreen;
        this.element = this.elementRef.nativeElement;

        if (this.isFullscreen) {
            this.activateFullScreen();
        } else {
            this.closeFullScreen();
        }
    }
}
