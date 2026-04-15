import { Component, Inject, OnInit } from '@angular/core';
import { FormControl, FormGroup } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianInputDateRangeComponent } from '@invian/components/input-date-range/input-date-range.component';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { InvianDurationPipe } from '@invian/pipes/duration/duration.pipe';
import { ProcessStatus } from '@invian/services/uploading-list/uploading-list.model';
import { Incidence } from '@modules/admin/dashboard/incidences/incidence.model';
import { IncidencesService } from '@modules/admin/dashboard/incidences/incidences.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { IncidencesTypes } from '@shared/models/incidence-types.models';
import { DateBy } from '@shared/models/profile.models';
import { QueryParams, ServiceParams, SortDirection } from '@shared/models/query-params';
import { cloneDeep, isNil, isNull, set } from 'lodash-es';

interface LastIncidenceData {
    captured: DateBy | null;
    description?: string;
    icon?: string;
    image_url?: string;
    name?: string;
    status: ProcessStatus;
}

interface LastIncidencesDialogData {
    unit_id: number;
    unit_name: string;
    face_id: number;
    face_type_name: string;
}

@Component({
    selector: 'app-last-incidences',
    templateUrl: 'last-incidences.component.html',
    imports: [
        MatDialogModule,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        TranslateModule,
        InvianFormSelectFieldComponent,
        InvianTableComponent,
        InvianMediaFilesComponent,
        InvianDatesPipe,
        InvianInputDateRangeComponent,
        InvianDurationPipe,
    ],
})
export class LastIncidencesDialogComponent implements OnInit {
    private incidenceTypes = new Set<IncidencesTypes>([
        'connection_network',
        'connection_cms',
        'connection_pc',
        'black_list',
        'white_list',
        'manual',
        'screen',
        'schedule',
        'camera',
    ]);

    public dataSource: LastIncidenceData[] = [];
    public formGroup!: FormGroup;
    public loading = false;
    public sort: Sort = { active: 'captured.at', direction: SortDirection.DESC };

    public serviceParams: ServiceParams = {
        route: 'incidences',
        params: {},
    };

    public incidenceTypeSelector: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: (row) => this.translateService.instant(row.name + '.label'),
        },
        dataSource: [],
    };

    public columns: Columns[] = [
        {
            header: { key: 'status', label: 'status.label' },
            cell: 'status',
            type: 'template',
            sortable: false,
            hide: { label: 'status.label', visible: true },
        },
        {
            header: { key: 'icon', label: 'icon.label' },
            cell: 'icon',
            type: 'template',
            sortable: false,
            hide: { label: 'icon.label', visible: true },
        },
        {
            header: { key: 'name', label: 'name.label' },
            cell: 'name',
            type: 'template',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'image_url', label: 'image.label' },
            cell: 'image_url',
            type: 'template',
            sortable: false,
            hide: { label: 'image.label', visible: false },
        },
        {
            header: { key: 'description', label: 'description.label' },
            cell: 'description',
            type: 'template',
            sortable: true,
            hide: { label: 'description.label', visible: false },
        },
        {
            header: { key: 'captured.at', label: 'captured.label' },
            cell: 'captured.at',
            type: 'avatar',
            sortable: true,
            hide: { label: 'captured.label', visible: true },
            settings: {
                tooltip: (row: LastIncidenceData) => {
                    if (!row.captured) return null;

                    if (!row.captured.by.id) return 'Invian';

                    return row.captured.by.name + ' ' + row.captured.by.lastname;
                },
                hidden: (row: LastIncidenceData) => {
                    return !row.captured;
                },
                avatar: (row: LastIncidenceData) => {
                    if (!row.captured) return null;

                    if (!row.captured.by.id) {
                        return {
                            id: 0,
                            name: 'Invian',
                        };
                    }

                    return {
                        id: row.captured.by.id,
                        name: row.captured.by.name,
                        lastname: row.captured.by.lastname,
                        avatar_url:
                            row.captured.by.avatar_url === 'invian-sources/images/profile.png'
                                ? undefined
                                : row.captured.by.avatar_url,
                    };
                },
            },
        },
        {
            header: { key: 'finalized.at', label: 'finalized.label' },
            cell: 'finalized.at',
            type: 'avatar',
            sortable: true,
            hide: { label: 'finalized.label', visible: true },
            settings: {
                tooltip: (row: Incidence) => {
                    if (!row.finalized?.by) return null;

                    if (!row.finalized.by.id) return 'Invian';

                    return row.finalized.by.name + ' ' + row.finalized.by.lastname;
                },
                hidden: (row: Incidence) => {
                    return !row.finalized?.by;
                },
                avatar: (row: Incidence) => {
                    if (!row.finalized?.by) return null;

                    if (!row.finalized.by.id) {
                        return {
                            id: 0,
                            name: 'Invian',
                        };
                    }

                    return {
                        id: row.finalized.by.id,
                        name: row.finalized.by.name,
                        lastname: row.finalized.by.lastname,
                        avatar_url:
                            row.finalized.by.avatar_url === 'invian-sources/images/profile.png'
                                ? undefined
                                : row.finalized.by.avatar_url,
                    };
                },
            },
        },
        {
            header: { key: 'duration', label: 'duration.label' },
            cell: 'duration',
            type: 'template',
            sortable: true,
            hide: { label: 'duration.label', visible: true },
        },
    ];

    /**
     * Constructor
     */
    constructor(
        @Inject(MAT_DIALOG_DATA) public data: LastIncidencesDialogData,
        private translateService: TranslateService,
        private incidencesService: IncidencesService
    ) {
        this.initForm();
    }

    ngOnInit(): void {
        this.setIncidenceTypeSelectorOptions();
        this.getLastIncidences();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private initForm() {
        this.formGroup = new FormGroup({
            incidence_type: new FormControl<IncidencesTypes | null>(null),
            start_date: new FormControl<Date | null>({
                value: null,
                disabled: true,
            }),
            finish_date: new FormControl<Date | null>({
                value: null,
                disabled: true,
            }),
        });

        this.formGroup.valueChanges.subscribe((value) => {
            this.toggleTableColumns(!value.incidence_type);

            if (value.incidence_type === null) {
                this.formGroup.controls['start_date'].disable({
                    emitEvent: false,
                });
                this.formGroup.controls['finish_date'].disable({
                    emitEvent: false,
                });

                if (isNil(value.start_date) || isNil(value.finish_date)) return;

                this.formGroup.patchValue({ start_date: null, finish_date: null }, { emitEvent: false });
            } else {
                this.formGroup.controls['start_date'].enable({
                    emitEvent: false,
                });
                this.formGroup.controls['finish_date'].enable({
                    emitEvent: false,
                });
                this.serviceParams = cloneDeep(set(this.serviceParams, 'params', this.getParams()));
            }
        });
    }

    private toggleTableColumns(generalized: boolean) {
        const iconColumnIndex = this.columns.findIndex((column) => column.header.key === 'icon');
        const nameColumnIndex = this.columns.findIndex((column) => column.header.key === 'name');
        const imageColumnIndex = this.columns.findIndex((column) => column.header.key === 'image_url');
        const descriptionColumnIndex = this.columns.findIndex((column) => column.header.key === 'description');

        if (iconColumnIndex !== -1) {
            set(this.columns[iconColumnIndex], 'hide.visible', generalized);
        }

        if (nameColumnIndex !== -1) {
            set(this.columns[nameColumnIndex], 'hide.visible', generalized);
        }

        if (imageColumnIndex !== -1) {
            set(this.columns[imageColumnIndex], 'hide.visible', !generalized);
        }

        if (descriptionColumnIndex !== -1) {
            set(this.columns[descriptionColumnIndex], 'hide.visible', !generalized);
        }

        this.columns = cloneDeep(this.columns);
    }

    private setIncidenceTypeSelectorOptions() {
        set(
            this.incidenceTypeSelector,
            'dataSource',
            Array.from(this.incidenceTypes.values()).map((type) => ({
                id: type,
                name: type,
            }))
        );
    }

    /**
     * Get all the pending and escalated incidences
     */
    private getLastIncidences() {
        this.loading = true;

        this.incidencesService.getAll(this.getParams()).subscribe({
            next: (response) => {
                this.toggleTableColumns(true);

                this.dataSource = this.getIncidencesSummary(response.data);

                this.loading = false;
            },
        });
    }

    /**
     * Pick all the pending and escalated incidences of the unit and create a n array of
     * every incidence type with its status and the last incidence captured by a user.
     *
     * @param incidences : Incidence[]
     * @returns LastIncidenceData[] - Array of LastIncidenceData used to populate the table
     */
    private getIncidencesSummary(incidences: Incidence[]): LastIncidenceData[] {
        const dataSource: LastIncidenceData[] = [];

        for (const incidence of incidences) {
            if (!this.incidenceTypes.has(incidence.type) || incidence.status === ProcessStatus.FINALIZED) continue;
            dataSource.push({
                icon: `viia-manager/service/vsc/flaticon_incidencias/${incidence.type}.svg`,
                name: incidence.type,
                status: incidence.status,
                captured: incidence.captured,
            });
            this.incidenceTypes.delete(incidence.type);
        }

        for (const remainingType of Array.from(this.incidenceTypes.values())) {
            dataSource.push({
                icon: `viia-manager/service/vsc/flaticon_incidencias/${remainingType}.svg`,
                name: remainingType,
                status: ProcessStatus.FINALIZED,
                captured: null,
            });
        }

        return dataSource;
    }

    /**
     * Get the params to be used in the service call
     * @returns QueryParams - Params to be used in the service call
     */
    private getParams(): QueryParams {
        const types: IncidencesTypes = this.formGroup.controls['incidence_type'].value;
        const start_date: string = this.formGroup.controls['start_date'].value;
        const finish_date: string = this.formGroup.controls['finish_date'].value;

        const params: QueryParams = {
            sort: { [this.sort.active]: this.sort.direction },
            fields: ['id', 'description', 'image_url', 'type', 'status', 'captured', 'finalized', 'duration', 'face'],
            paginate: !isNull(types),
            status: isNull(types)
                ? [ProcessStatus.PENDING, ProcessStatus.ESCALATED]
                : [ProcessStatus.PENDING, ProcessStatus.ESCALATED, ProcessStatus.FINALIZED],
            types: types ?? undefined,
        };

        if (start_date && finish_date) {
            params['ranges'] = {
                start: Dates.format(start_date, DateFormat.DATE_01),
                finish: Dates.format(finish_date, DateFormat.DATE_01),
            };
        }

        params['unit'] = this.data.unit_id;
        params['unit_face'] = this.data.face_id;

        return params;
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSort(sort: Sort) {
        this.sort = sort;
    }
}
