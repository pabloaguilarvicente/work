import { AsyncPipe, LowerCasePipe, NgClass, NgTemplateOutlet } from '@angular/common';
import { AfterViewInit, Component, Input, OnInit, ViewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginator, MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { InvianExportComponent } from '@invian/components/export/export.component';
import { InvianFilterOptionMenusComponent } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.component';
import { FilterColumns } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.model';
import { InvianHideOptionComponent } from '@invian/components/filter-menu/hide-option-menu/hide-option-menu.component';
import { InvianOrderOptionComponent } from '@invian/components/filter-menu/order-option-menu/order-option-menu.component';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { Currencies } from '@invian/pipes/currencies/currencies.models';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianFiltersService } from '@invian/services/filters/filters.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { Hour, ScheduleDay } from '@modules/admin/settings/general/schedules/schedules.model';
import { SchedulesService } from '@modules/admin/settings/general/schedules/schedules.service';
import { CostsDialogComponent } from '@modules/admin/settings/inventory/faces/dialogs/costs-dialog/costs-dialog.component';
import { FacePricesDialogComponent } from '@modules/admin/settings/inventory/faces/dialogs/face-prices-dialog/face-prices-dialog.component';
import { FacesDetailsComponent } from '@modules/admin/settings/inventory/faces/dialogs/faces-details/faces-details.component';
import { MaterialsDialogComponent } from '@modules/admin/settings/inventory/faces/dialogs/materials-dialog/materials-dialog.component';
import { Face, FaceResponseDialog } from '@modules/admin/settings/inventory/faces/face.model';
import { UnitFacesService } from '@modules/admin/settings/inventory/faces/unit-faces.service';
import { TagsService } from '@modules/admin/settings/inventory/tags/tags.service';
import { UnitDevice } from '@modules/admin/settings/inventory/units/dialogs/unit-device-dialog/units-devices.model';
import { UnitsDevicesService } from '@modules/admin/settings/inventory/units/dialogs/unit-device-dialog/units-devices.service';
import { FaceTag } from '@modules/admin/settings/inventory/units/unit-elements/faces/face-tags/face-tags.model';
import { FaceTagsService } from '@modules/admin/settings/inventory/units/unit-elements/faces/face-tags/face-tags.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { setParams } from '@shared/functions/set-params';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { PageSizeService } from '@shared/services/page-size.service';
import { assign, orderBy, set } from 'lodash-es';
import { catchError, of } from 'rxjs';

interface Filters {
    element_types?: string;
    unit_types?: number[];
    face_types?: number[];
    cities?: number[];
    routes?: number[];
    tags?: number[];
}

interface AdvertiserData {
    advertisers: number | null;
    percentage: number | null;
}

interface UnitsDevicesResponse {
    data: UnitDevice[];
}

interface ScheduleDaysResponse {
    data: ScheduleDay[];
}

@Component({
    selector: 'unit-faces',
    templateUrl: './faces-list.component.html',
    imports: [
        NgClass,
        RouterLink,
        AsyncPipe,
        LowerCasePipe,
        NgTemplateOutlet,
        MatPaginatorModule,
        MatMenuModule,
        MatTooltipModule,
        MatButtonModule,
        MatIconModule,
        TranslateModule,
        InvianSearchOptionComponent,
        InvianTableComponent,
        InvianBreadCrumbComponent,
        InvianFilterOptionMenusComponent,
        InvianExportComponent,
        InvianOrderOptionComponent,
        InvianHideOptionComponent,
        InvianMediaFilesComponent,
        InvianNumbersPipe,
    ],
})
export class FacesListComponent implements OnInit, AfterViewInit {
    @Input() public unitId: number | null = null;
    @ViewChild(MatPaginator, { static: true }) matPaginator!: MatPaginator;

    private search: string | null = null;
    public readonly currencyCode: string = Currencies.getCurrency();
    private toFace?: number;

    public selectedFilters: Filters = {};
    public dataSource: Face[] = [];
    public loading = true;
    public resultsLength = 0;
    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };
    public rowsBeingDeleted = new Set<number>();
    public viewMode: 'grid' | 'list' = 'list';
    public tagsRestoreParams = false;
    public faceTags = new Map<number, FaceTag[]>();

    public advertisersPerDay = new Map<number, AdvertiserData>();
    public loadingAdvertisers = new Map<number, boolean>();

    public unitDevices = new Map<number, UnitDevice>();

    public daysDictionary: Record<string, string> = {
        mo: 'monday',
        tu: 'tuesday',
        we: 'wednesday',
        th: 'thursday',
        fr: 'friday',
        sa: 'saturday',
        su: 'sunday',
    };

    public columns: Columns[] = [
        {
            header: { key: 'image_url', label: 'image.label' },
            cell: 'image_url',
            type: 'template',
            sortable: false,
            hide: { label: 'image.label', visible: true },
        },
        {
            header: { key: 'unit.name', label: 'unit.label' },
            cell: 'unit.name',
            type: 'template',
            sortable: true,
            hide: { label: 'unit.label', visible: true },
        },
        {
            header: { key: 'type_face.name', label: 'face_type.label' },
            cell: 'type_face.name',
            type: 'text',
            sortable: true,
            hide: { label: 'face_type.label', visible: true },
        },
        {
            header: { key: 'type_unit.name', label: 'unit_type.label' },
            cell: 'type_unit.name',
            type: 'text',
            sortable: true,
            hide: { label: 'unit_type.label', visible: true },
        },
        {
            header: { key: 'type_element', label: 'element_type.label' },
            cell: 'type_element',
            type: 'template',
            sortable: true,
            hide: { label: 'element_type.label', visible: true },
        },
        {
            header: { key: 'type_measure', label: 'dimension.label' },
            cell: 'type_measure',
            type: 'template',
            sortable: true,
            hide: { label: 'dimension.label', visible: true },
        },
        {
            header: { key: 'city.name', label: 'city.label' },
            cell: 'city.name',
            type: 'text',
            sortable: true,
            hide: { label: 'city.label', visible: true },
        },
        {
            header: { key: 'illuminated', label: 'illuminated.label' },
            cell: 'illuminated',
            type: 'template',
            sortable: true,
            hide: { label: 'illuminated.label', visible: true },
        },
        {
            header: { key: 'route.name', label: 'route.label' },
            cell: 'route.name',
            type: 'template',
            sortable: true,
            hide: { label: 'route.label', visible: true },
        },
        {
            header: { key: 'tags', label: 'tags.label' },
            cell: 'tags',
            type: 'template',
            sortable: false,
            hide: { label: 'tags.label', visible: false },
        },
        {
            header: { key: 'setting.price', label: 'price.per_day' },
            cell: 'setting.price',
            type: 'template',
            sortable: true,
            hide: { label: 'price.per_day', visible: false },
        },
        {
            header: { key: 'setting.cost', label: 'cost_per_day.label' },
            cell: 'setting.cost',
            type: 'template',
            sortable: true,
            hide: { label: 'cost_per_day.label', visible: false },
        },
        {
            header: { key: 'setting.impacts_per_day', label: 'impacts.per_hour' },
            cell: 'setting.impacts_per_day',
            type: 'template',
            sortable: true,
            hide: { label: 'impacts.per_hour', visible: false },
        },
        {
            header: { key: 'setting.arts_minimum_duration', label: 'arts_minimum_duration.label' },
            cell: 'setting.arts_minimum_duration',
            type: 'template',
            sortable: true,
            hide: { label: 'arts_minimum_duration.label', visible: false },
        },
        {
            header: { key: 'setting.guaranteed_reproductions', label: 'reproductions.per_day' },
            cell: 'setting.guaranteed_reproductions',
            type: 'text',
            sortable: true,
            hide: { label: 'reproductions.per_day', visible: false },
        },
        {
            header: { key: 'advertisers.per_day', label: 'advertisers.per_day' },
            cell: 'advertisers.per_day',
            type: 'template',
            sortable: false,
            hide: { label: 'advertisers.per_day', visible: false },
        },
        {
            header: { key: 'description', label: 'description.label' },
            cell: 'description',
            type: 'text',
            sortable: false,
            hide: { label: 'description.label', visible: false },
        },
        {
            header: { key: 'schedule', label: 'schedule.label' },
            cell: 'schedule',
            type: 'template',
            sortable: false,
            hide: { label: 'schedule.label', visible: false },
        },
        {
            header: { key: 'created_at', label: 'created_date.label' },
            cell: 'created_at',
            type: 'date',
            sortable: true,
            hide: { label: 'created_date.label', visible: true },
        },
        {
            header: { key: 'id', label: '' },
            cell: 'id',
            type: 'template',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];

    public tagsFilterColumns: FilterColumns[] = [];

    public filterColumns: FilterColumns[] = [
        {
            type: 'fast',
            filter: 'element_types',
            label: 'element_type.label',
            cleanable: true,
            multiple: false,
            fieldConfig: {
                value: 'key',
                labels: 'name',
            },
            dataSource: [
                {
                    key: 'static',
                    name: 'static.label',
                },
                {
                    key: 'digital',
                    name: 'digital.label',
                },
            ],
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
                    paginate: false,
                },
            },
        },
        {
            type: 'fast',
            filter: 'face_types',
            label: 'face_type.label',
            cleanable: true,
            multiple: true,
            searchable: true,
            fieldConfig: {
                value: 'id',
                labels: 'name',
            },
            serviceParams: {
                route: 'units/faces/types',
                params: {
                    fields: ['id', 'name'],
                    contains: { fields: ['name'] },
                    paginate: false,
                },
            },
        },
        {
            type: 'fast',
            filter: 'cities',
            label: 'city.label',
            cleanable: true,
            multiple: true,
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
        {
            type: 'fast',
            filter: 'routes',
            label: 'routes.label',
            cleanable: true,
            multiple: true,
            searchable: true,
            fieldConfig: {
                value: 'id',
                labels: 'name',
                disable: (row) => row.type === 'units',
                tooltip: (row) => (row.type === 'units' ? this.translateService.instant('route.units') : null),
            },
            serviceParams: {
                route: 'routes',
                params: {
                    fields: ['id', 'name', 'type'],
                    contains: { fields: ['name'] },
                    sort: { type: SortDirection.ASC },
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
        private activateRoute: ActivatedRoute,
        private translateService: TranslateService,
        private invianMessages: InvianMessagesService,
        private invianConfirmation: InvianConfirmationService,
        public pageSizeService: PageSizeService,
        private invianFiltersService: InvianFiltersService,
        private unitFacesService: UnitFacesService,
        private tagsService: TagsService,
        private faceTagsService: FaceTagsService,
        private scheduleService: SchedulesService,
        private unitsDevicesService: UnitsDevicesService
    ) {}

    ngOnInit(): void {
        this.activateRoute.queryParamMap.subscribe((params) => {
            if (params.get('toFace')) {
                this.toFace = parseInt(params.get('toFace') ?? '');
            }
        });
    }

    ngAfterViewInit(): void {
        this.recoverFilters();
        this.createTagsFilters();
        this.getUnitsFaces();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Recover filters from local storage
     */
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

        this.selectedFilters = savedFilters.filtersSelected ?? this.selectedFilters;
        this.sort = savedFilters.sort ?? this.sort;
        this.search = savedFilters.search ?? this.search;
        this.viewMode = savedFilters.viewMode ?? this.viewMode;
    }

    /**
     * Create the advanced filters using the tags
     */
    private createTagsFilters(): void {
        const params = {
            fields: ['id', 'name', 'parent_id'],
            sort: { name: SortDirection.ASC },
            paginate: false,
        };
        this.tagsService.getAll(params).subscribe({
            next: (response) => {
                if (!response) return;

                const children = response.data.filter((tag) => tag.parent_id);
                const parents = response.data.filter((tag) => !tag.parent_id);
                const tagsFilters: FilterColumns[] = [];

                parents.forEach((tag) => {
                    tagsFilters.push({
                        type: 'advanced',
                        filter: tag.id.toString() ?? '-',
                        label: tag.name ?? '-',
                        searchable: true,
                        cleanable: true,
                        multiple: false,
                        fieldConfig: {
                            value: 'id',
                            labels: 'name',
                        },
                        dataSource: children.filter((child) => child.parent_id === tag.id),
                    });
                });

                this.tagsFilterColumns = tagsFilters;
                this.tagsRestoreParams = true;
            },
        });
    }

    /**
     * Update face in grid mode
     * @param faceEdited : Face - face edited
     * @param index : number - index of face in array
     * @returns
     */
    private updateData(face: Face, index?: number): void {
        if (this.viewMode === 'list') {
            this.getUnitsFaces();
            return;
        }

        if (face.image_url) {
            face.image_url += `?v=${new Date().getTime()}`;
        }

        if (index || index === 0) {
            this.dataSource.splice(index, 1, { ...face });
        } else {
            this.dataSource.push({ ...face });
        }
    }

    /**
     * Get faces of the unit
     * @param search : string - search text
     * @param offset : number - offset of the pagination
     */
    private getUnitsFaces(reloadPagination?: boolean): void {
        if (reloadPagination) {
            this.matPaginator.pageIndex = 0;
        }

        this.loading = true;

        this.unitFacesService.getUnitFaces(this.getParams()).subscribe({
            next: (response) => {
                this.dataSource = response.data;
                this.resultsLength = response.meta.total;
                this.loading = false;

                if (this.toFace) {
                    this.onPricesDialog(this.dataSource[0]);
                    this.toFace = undefined;
                }

                this.getTags();

                this.calculateAdvertisersForVisibleFaces();

                this.getUnitDevices();
            },
        });
    }

    private getParams(): QueryParams {
        if (this.toFace) {
            return {
                fields: [
                    'id',
                    'illuminated',
                    'image_url',
                    'type_element',
                    'type_face.id',
                    'type_face.name',
                    'city',
                    'unit',
                    'type_unit.id',
                    'type_unit.name',
                    'description',
                    'route',
                    'type_measure',
                    'setting',
                    'enabled',
                    'created_at',
                ],
                sort: { [this.sort.active]: this.sort.direction },
                offset: 1,
                limit: 10,
                ids: [this.toFace],
            };
        }

        const queryParams: QueryParams = {
            fields: [
                'id',
                'illuminated',
                'image_url',
                'type_element',
                'type_face.name',
                'type_face.id',
                'city',
                'unit',
                'type_unit.name',
                'type_unit.id',
                'description',
                'created_at',
                'route',
                'type_measure',
                'setting',
                'enabled',
            ],
            contains: {
                fields: ['unit.name'],
                text: this.search,
            },
            sort: { [this.sort.active]: this.sort.direction },
            offset: this.matPaginator.pageIndex + 1,
            limit: this.matPaginator.pageSize,
        };

        const params = setParams(queryParams, this.selectedFilters);

        this.invianFiltersService.set('filtersSelected', this.selectedFilters);
        this.invianFiltersService.set('sort', this.sort);
        this.invianFiltersService.set('offset', this.matPaginator.pageIndex + 1);
        this.invianFiltersService.set('limit', this.matPaginator.pageSize);

        return params;
    }

    private getTags(): void {
        if (!this.columns.find((column) => column.header.key === 'tags')?.hide?.visible) return;

        if (this.dataSource.length === 0) return;

        const params = {
            fields: ['id', 'tag.name', 'face.id'],
            sort: { created_at: SortDirection.DESC },
            paginate: false,
            faces: this.dataSource.map((item) => item.id),
        };
        this.faceTagsService.getFaceTags(params).subscribe({
            next: (response) => {
                if (response.data.length > 0) {
                    response.data.forEach((item) => {
                        const faceTags = this.faceTags.get(item.face.id) || [];
                        if (faceTags.every((tag) => tag.id !== item.id)) {
                            faceTags.push(item);
                        }
                        this.faceTags.set(item.face.id, faceTags);
                    });
                }
            },
        });
    }

    private updateUnitFace(faceId: number, data: Partial<Face>): void {
        this.unitFacesService.updateUnitFace(faceId, data).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.getUnitsFaces();
            },
        });
    }

    /**
     * Calcula los anunciantes por día para las caras digitales visibles
     */
    private calculateAdvertisersForVisibleFaces(): void {
        if (!this.columns.find((column) => column.header.key === 'advertisers.per_day')?.hide?.visible) return;

        this.advertisersPerDay.clear();
        this.loadingAdvertisers.clear();

        const digitalFaces = this.dataSource.filter((face) => face.type_element === 'digital');

        if (digitalFaces.length === 0) return;

        digitalFaces.forEach((face) => this.loadingAdvertisers.set(face.id, true));

        const unitIds = new Set<number>();

        digitalFaces.forEach((face) => {
            unitIds.add(face.unit!.id);
        });

        if (unitIds.size === 0) {
            this.setEmptyAdvertiserDataForFaces(digitalFaces);
            return;
        }

        this.fetchUnitScheduleMap(Array.from(unitIds), digitalFaces);
    }

    private getUnitDevices(): void {
        if (!this.columns.find((column) => column.header.key === 'schedule')?.hide?.visible) return;

        if (this.dataSource.length === 0) return;

        this.unitDevices.clear();

        const ids = new Set<number>();

        this.dataSource.forEach((item) => {
            if (item.type_element !== 'static' && item.unit?.id) {
                ids.add(item.unit.id);
            }
        });

        if (ids.size === 0) return;

        const params = {
            fields: ['id', 'unit.id', 'schedule.name', 'schedule.id'],
            units: Array.from(ids),
            paginate: false,
        };
        this.unitsDevicesService.getAll(params).subscribe({
            next: (response) => {
                response.data.forEach((item) => {
                    if (item.unit?.id) {
                        this.unitDevices.set(item.unit.id, item);
                    }
                });
            },
        });
    }

    /**
     * Establece datos vacíos de anunciantes para un conjunto de caras
     */
    private setEmptyAdvertiserDataForFaces(faces: Face[]): void {
        faces.forEach((face) => {
            this.loadingAdvertisers.set(face.id, false);
            this.advertisersPerDay.delete(face.id);
        });
    }

    /**
     * Obtiene el mapeo de unidades a horarios desde el servicio
     */
    private fetchUnitScheduleMap(unitIds: number[], digitalFaces: Face[]): void {
        const params: QueryParams = {
            fields: ['schedule.id', 'unit.id'],
            units: unitIds,
            paginate: false,
        };

        this.unitsDevicesService
            .getAll(params)
            .pipe(catchError(() => of({ data: [] } as UnitsDevicesResponse)))
            .subscribe({
                next: (response: UnitsDevicesResponse) => {
                    const unitScheduleMap = new Map<number, number>();

                    response.data.forEach((device) => {
                        if (device.unit?.id && device.schedule?.id) {
                            unitScheduleMap.set(device.unit.id, device.schedule.id);
                        }
                    });

                    const scheduleIds = new Set(unitScheduleMap.values());

                    if (scheduleIds.size === 0) {
                        this.setEmptyAdvertiserDataForFaces(digitalFaces);
                        return;
                    }

                    this.fetchScheduleDays(Array.from(scheduleIds), unitScheduleMap, digitalFaces);
                },
                error: () => {
                    this.setEmptyAdvertiserDataForFaces(digitalFaces);
                },
            });
    }

    /**
     * Obtiene los días de horarios desde el servicio
     */
    private fetchScheduleDays(scheduleIds: number[], unitScheduleMap: Map<number, number>, digitalFaces: Face[]): void {
        const params: QueryParams = {
            fields: ['id', 'day', 'hours', 'schedule'],
            schedules: scheduleIds,
            paginate: false,
        };

        this.scheduleService
            .getDaysBySchedules(params)
            .pipe(catchError(() => of({ data: [] } as ScheduleDaysResponse)))
            .subscribe({
                next: (response) => {
                    // Agrupar segmentos por schedule
                    const segmentsBySchedule = new Map<number, ScheduleDay[]>();

                    response.data.forEach((segment) => {
                        const scheduleId = segment.schedule.id;

                        if (scheduleId) {
                            if (!segmentsBySchedule.has(scheduleId)) {
                                segmentsBySchedule.set(scheduleId, []);
                            }

                            segmentsBySchedule.get(scheduleId)?.push(segment);
                        }
                    });

                    // Calcular anunciantes para cada cara
                    digitalFaces.forEach((face) => {
                        const unitId = face.unit?.id;
                        const scheduleId = unitId ? unitScheduleMap.get(unitId) : undefined;
                        const scheduleSegments = scheduleId ? segmentsBySchedule.get(scheduleId) || [] : [];

                        if (!scheduleSegments.length) {
                            this.advertisersPerDay.set(face.id, { advertisers: null, percentage: null });
                            this.loadingAdvertisers.set(face.id, false);
                            return;
                        }

                        const orderedSegments = orderBy(scheduleSegments, (segment) =>
                            Object.values(this.daysDictionary).indexOf(segment.day)
                        );

                        const segmentDurations = orderedSegments.map((segment) =>
                            this.getHoursSeconds(segment.hours || [])
                        );
                        const longestSegmentSeconds = Math.max(...segmentDurations);

                        const guaranteedReproductions = face.setting?.guaranteed_reproductions;
                        const artsMinimumDuration = face.setting?.arts_minimum_duration;

                        if (
                            longestSegmentSeconds > 0 &&
                            guaranteedReproductions &&
                            artsMinimumDuration &&
                            guaranteedReproductions > 0 &&
                            artsMinimumDuration > 0
                        ) {
                            const totalTimePerAdvertiser = guaranteedReproductions * artsMinimumDuration;
                            const advertisersCount = Math.trunc(longestSegmentSeconds / totalTimePerAdvertiser);
                            const percentage = Number(
                                ((totalTimePerAdvertiser / longestSegmentSeconds) * 100).toFixed(2)
                            );

                            this.advertisersPerDay.set(face.id, {
                                advertisers: advertisersCount,
                                percentage: percentage,
                            });
                        } else {
                            this.advertisersPerDay.set(face.id, { advertisers: null, percentage: null });
                        }

                        this.loadingAdvertisers.set(face.id, false);
                    });
                },
                error: () => {
                    this.setEmptyAdvertiserDataForFaces(digitalFaces);
                },
            });
    }

    /**
     * Calcula la duración total en segundos de un conjunto de horas
     */
    private getHoursSeconds(hours: Hour[]): number {
        return hours.reduce((totalSeconds, hour) => {
            const start = new Date(Dates.format(new Date(), DateFormat.DATE_01) + ' ' + hour.start);
            const end = new Date(Dates.format(new Date(), DateFormat.DATE_01) + ' ' + hour.end);
            const diffInSeconds = (end.getTime() - start.getTime()) / 1000;
            const extraSecond = Dates.isLastSecondOfDay(end) ? 1 : 0;
            return totalSeconds + diffInSeconds + extraSecond;
        }, 0);
    }

    /**
     * Obtiene el valor de anunciantes por día
     */
    public getAdvertisersPerDay(faceId: number): number | null {
        return this.advertisersPerDay.get(faceId)?.advertisers ?? null;
    }

    /**
     * Obtiene el porcentaje por anunciante
     */
    public getPercentagePerAdvertiser(faceId: number): number | null {
        return this.advertisersPerDay.get(faceId)?.percentage ?? null;
    }

    /**
     * Verifica si se está cargando el cálculo de anunciantes
     */
    public isLoadingAdvertisers(faceId: number): boolean {
        return this.loadingAdvertisers.get(faceId) ?? false;
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Delete a face
     * @param id : number - face id to delete
     */
    public deleteFace(id: number): void {
        this.loading = true;
        this.rowsBeingDeleted.add(id);
        this.unitFacesService.deleteUnitFace(id).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.loading = false;
                this.rowsBeingDeleted.delete(id);
                this.getUnitsFaces();
            },
            error: () => {
                this.rowsBeingDeleted.delete(id);
            },
        });
    }

    /**
     * Set search value
     */
    public getSearch(search: string | null): void {
        this.search = search;
        this.getUnitsFaces(true);
    }

    /**
     * Set sort value
     */
    public getSort(value: Sort): void {
        this.sort = value;
        this.getUnitsFaces(true);
    }

    /**
     * Get current columns of the table
     * @param value : Colums[] - columns of the table
     */
    public getColumns(value: Columns[]): void {
        this.columns = value;

        this.getTags();

        this.calculateAdvertisersForVisibleFaces();

        this.getUnitDevices();
    }

    /**
     * Go to unit details where the face is
     */
    public goToUnitDetails(face: Face): void {
        if (!face.unit?.id || this.rowsBeingDeleted.has(face.id)) return;

        this.router.navigate(['/settings/inventory/units/details', face.unit?.id], {
            queryParams: { faceId: face.id },
        });
    }

    /**
     * Open a dialog to edit a face
     * @param face : Face - face data to edit
     * @param index : number - index of face in array
     */
    public onEdit(face: Face, index?: number): void {
        if (face.image_url) face.image_url += `?v=${new Date().getTime()}`;
        const dialogRef = this.matDialog.open(FacesDetailsComponent, {
            width: '95%',
            maxWidth: '500px',
            maxHeight: '90vh',
            disableClose: true,
            autoFocus: false,
            data: {
                face: face,
                camera: null,
                cameraFaceId: null,
            },
        });

        dialogRef.afterClosed().subscribe((response: FaceResponseDialog) => {
            if (!response) {
                return;
            }
            this.updateData(response.face, index);
        });
    }

    /**
     * Handle event when user select filters
     * @param value : any - filters to apply
     */
    public onTagsFilterChange(values: Record<number, number>): void {
        const tags: number[] = [];

        for (const key in values) {
            if (!isNaN(parseInt(key)) && values[key] !== null) {
                tags.push(values[key]);
            }
        }

        set(this.selectedFilters, 'tags', tags);
        this.getUnitsFaces(true);
    }

    /**
     * Handle event when user select filters
     * @param value : any - filters to apply
     */
    public onFilterMenuChange(values: Filters): void {
        assign(this.selectedFilters, values);
        this.getUnitsFaces(true);
    }

    /**
     * Get faces of the page selected
     */
    public onPageChange(value: PageEvent): void {
        this.pageSizeService.setPageSize(value.pageSize);
        this.getUnitsFaces();
    }

    public toggleDisponibility(face: Face): void {
        if (!face.enabled) {
            this.updateUnitFace(face.id, { enabled: !face.enabled });
            return;
        }

        this.invianConfirmation
            .disableLicence({ title: 'face.disable.label', message: 'face.disable.detail' })
            .afterClosed()
            .subscribe((result) => {
                if (result === 'confirmed') {
                    this.updateUnitFace(face.id, { enabled: !face.enabled });
                }
            });
    }

    /**
     * Open a dialog to confirm the deletion of a face
     * @param id : number - face id to delete
     */
    public openDialogToDeleteFace(id: number): void {
        this.invianConfirmation
            .delete()
            .afterClosed()
            .subscribe((response) => {
                if (response === 'confirmed') {
                    this.deleteFace(id);
                }
            });
    }

    /**
     * Change view mode
     * @param mode : 'grid' = Grid Mode, 'list' = List Mode
     */
    public toggleViewMode(mode: 'grid' | 'list'): void {
        if (this.viewMode === mode) {
            return;
        }

        this.viewMode = mode;
        this.invianFiltersService.set('viewMode', mode);
    }

    public onPricesDialog(face: Face): void {
        const dialogRef = this.matDialog.open(FacePricesDialogComponent, {
            data: face,
            width: '100%',
            maxWidth: '600px',
            autoFocus: false,
        });

        dialogRef.afterClosed().subscribe((response) => {
            if (!response) {
                return;
            }
            this.getUnitsFaces();
        });
    }

    public onMaterialsDialog(face: Face): void {
        this.matDialog.open(MaterialsDialogComponent, {
            width: '100%',
            maxWidth: '700px',
            maxHeight: '90vh',
            autoFocus: false,
            data: face,
        });
    }

    public onCostsDialog(face: Face): void {
        this.matDialog.open(CostsDialogComponent, {
            width: '100%',
            maxWidth: '800px',
            maxHeight: '90vh',
            autoFocus: false,
            data: face,
        });
    }

    public goToRoute(id?: number): void {
        this.router.navigate(['settings/general/routes/details', id]);
    }
}
