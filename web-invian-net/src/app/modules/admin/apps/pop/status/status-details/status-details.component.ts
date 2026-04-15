import { Clipboard } from '@angular/cdk/clipboard';
import { AsyncPipe, NgClass, NgTemplateOutlet } from '@angular/common';
import { Component, OnInit, ViewChild } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute } from '@angular/router';
import { InvianFilterSimpleMenusComponent } from '@invian/components/filter-menu/filter-simple-menus/filter-simple-menus.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { InvianFileDecorationPipe } from '@invian/pipes/file-decoration/file-decoration.pipe';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianTimeAgoPipe } from '@invian/pipes/time-ago/time-ago.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { IUngroupedFile, PopFileStatusCount } from '@modules/admin/apps/pop/files/files.model';
import { FilesService } from '@modules/admin/apps/pop/files/files.service';
import { PopLicence } from '@modules/admin/apps/pop/settings/licences/licences.model';
import { CaptureViewDialogComponent } from '@modules/admin/apps/pop/status/status-details/capture-view-dialog/capture-view-dialog.component';
import { StatusService } from '@modules/admin/apps/pop/status/status.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { setParams } from '@shared/functions/set-params';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { ServiceId } from '@shared/models/services.model';
import { BasicSelector } from '@shared/models/simple.model';
import { PageSizeService } from '@shared/services/page-size.service';
import { addDays, startOfDay, subDays } from 'date-fns';
import { debounce, set } from 'lodash-es';

@Component({
    selector: 'app-status-details',
    templateUrl: 'status-details.component.html',
    imports: [
        NgClass,
        AsyncPipe,
        NgTemplateOutlet,
        ReactiveFormsModule,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatDatepickerModule,
        MatFormFieldModule,
        MatPaginatorModule,
        MatProgressSpinnerModule,
        MatMenuModule,
        MatInputModule,
        TranslateModule,
        InvianDatesPipe,
        InvianTimeAgoPipe,
        InvianCallbackPipe,
        InvianFileDecorationPipe,
        InvianTableComponent,
        InvianMediaFilesComponent,
        InvianHeaderDetailsComponent,
        InvianFilterSimpleMenusComponent,
        InvianNumbersPipe,
    ],
})
export class StatusDetailsComponent implements OnInit {
    @ViewChild(MatPaginator, { static: true }) matPaginator!: MatPaginator;

    public licenceId!: number;
    public images: IUngroupedFile[] = [];
    public resultLength = 0;
    public status?: PopLicence;
    public currentDateFormControl = new FormControl<Date>(new Date());
    public loading = true;
    public loadingReRecordAll = false;
    public loadingFiles = new Map<number, boolean>();
    public statusCounterData: PopFileStatusCount[] = [];
    public viewMode: 'grid' | 'list' = 'grid';
    public allowedDateRange: Record<'min' | 'max', Date> = {
        min: new Date(2021, 0, 1),
        max: new Date(),
    };

    private params: QueryParams = {};

    public typeFilter: SelectorConfig<BasicSelector> = {
        fieldConfig: {
            value: 'value',
            labels: 'label',
        },
        dataSource: [
            {
                value: 'video',
                label: 'video.label',
            },
            {
                value: 'image',
                label: 'image.label',
            },
        ],
    };
    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };

    public columns: Columns[] = [
        {
            header: { key: 'art.name', label: 'art.label' },
            cell: 'art.name',
            type: 'text',
            sortable: true,
            hide: { label: 'art.label', visible: true },
        },
        {
            header: { key: 'art.media_id', label: 'code.label' },
            cell: 'art.media_id',
            type: 'text',
            sortable: true,
            hide: { label: 'code.label', visible: true },
        },
        {
            header: { key: 'type', label: 'capture.label' },
            cell: 'type',
            type: 'template',
            sortable: true,
            hide: { label: 'capture.label', visible: true },
        },
        {
            header: { key: 'captured.at', label: 'capture_date.label' },
            cell: 'captured.at',
            type: 'template',
            sortable: true,
            hide: { label: 'capture_date.label', visible: true },
        },
        {
            header: { key: 'id', label: '' },
            cell: 'id',
            type: 'template',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];

    /**
     * Constructor
     */
    constructor(
        private activatedRoute: ActivatedRoute,
        private clipboard: Clipboard,
        private matDialog: MatDialog,
        private translations: TranslateService,
        public pageSizeService: PageSizeService,
        private invianMessages: InvianMessagesService,
        private invianConfirmation: InvianConfirmationService,
        private filesService: FilesService,
        private statusService: StatusService
    ) {}

    ngOnInit(): void {
        this.activatedRoute.params.subscribe((params) => {
            if (params['id']) {
                this.licenceId = parseInt(params['id']);
                this.getDetails(this.licenceId);
            }
        });

        this.currentDateFormControl.valueChanges.subscribe((value) => {
            this.loading = true;
            set(this.params, 'ranges', {
                start: Dates.format(value, DateFormat.DATE_01),
                end: Dates.format(value, DateFormat.DATE_01),
            });
            this.getCapturesDebounce(true);
            this.getCounterDataDebounce();
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getDetails(id: number): void {
        const params = {
            fields: ['unit', 'latest_file', 'created_at'],
        };
        this.statusService.getPopStatusDetails(id, params).subscribe({
            next: (response) => {
                if (Object.keys(response.data.latest_file).length > 0) {
                    set(this.allowedDateRange, 'max', startOfDay(new Date(response.data.latest_file.captured_at)));
                }

                set(this.allowedDateRange, 'min', new Date(Dates.startOrEnd('start', response.data.created_at)));

                this.status = response.data;
                this.currentDateFormControl.setValue(this.allowedDateRange.max);
            },
        });
    }

    private getCapturesDebounce = debounce(this.getCaptures, 400, {
        leading: false,
        trailing: true,
    });
    private getCounterDataDebounce = debounce(this.getCounterData, 400, {
        leading: false,
        trailing: true,
    });

    private getCaptures(reloadPagination?: boolean): void {
        this.loading = true;

        if (reloadPagination) {
            this.matPaginator.pageIndex = 0;
        }

        this.filesService.all(this.getParams()).subscribe({
            next: (response) => {
                this.images = response.data;
                this.resultLength = response.meta.total;
                this.loading = false;
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    private getParams(): QueryParams {
        const queryParams: QueryParams = {
            fields: ['id', 'art', 'type', 'path', 'duration', 'size', 'captured'],
            sort: { 'captured.at': SortDirection.ASC },
            offset: this.matPaginator.pageIndex + 1,
            limit: this.matPaginator.pageSize,
            licences: [this.licenceId],
        };

        const params = setParams(queryParams, this.params);

        return params;
    }

    /**
     * Get counter by file type
     */
    private getCounterData(): void {
        const params = {
            services: ServiceId.POP_V2,
            licences: [this.licenceId],
            ...this.params,
        };

        this.filesService.statusCount(params).subscribe({
            next: (response) => {
                this.statusCounterData = response.data;
            },
        });
    }

    private image2String(obj: IUngroupedFile): string {
        let text = '';
        text += `*${this.translations.instant('proofs.label')}*\n`;
        text += `${this.translations.instant('unit.label')}: ${this.status?.unit.name}\n`;
        text += `${this.translations.instant('face.label')}: ${this.status?.unit.face.type.name}\n`;
        text += `${this.translations.instant('art.label')}: ${BaseUrl.format(obj.art?.path ?? '')}\n`;
        text += `${this.translations.instant('capture_date.label')}: ${Dates.format(
            obj.captured.at,
            DateFormat.DATETIME_01
        )}\n`;
        text += `${this.translations.instant('captured.image')}: ${BaseUrl.format(obj.path)}\n`;

        if (obj.captured.by) {
            text += `${this.translations.instant('captured.by')}: ${
                obj.captured.by.name + ' ' + obj.captured.by.lastname
            }\n`;
        }

        return text;
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getBackgroundColorStatus(type: string): string {
        switch (type) {
            case 'image':
                return 'border border-purple-500 bg-purple-50 text-purple-800 dark:bg-purple-600 dark:bg-opacity-5 dark:text-purple-500';
            case 'video':
                return 'border border-gray-500 bg-gray-50 text-gray-800 dark:bg-gray-600 dark:bg-opacity-5 dark:text-gray-500';
            default:
                return '';
        }
    }

    public goToFirstDate(): void {
        this.currentDateFormControl.setValue(this.allowedDateRange.min);
    }

    public decrementeDate(): void {
        const currentDate = this.currentDateFormControl.value;

        if (!currentDate || currentDate.getTime() <= this.allowedDateRange.min.getTime()) return;

        this.currentDateFormControl.setValue(subDays(currentDate, 1));
    }

    public incrementDate(): void {
        const currentDate = this.currentDateFormControl.value;

        if (!currentDate || currentDate.getTime() >= this.allowedDateRange.max.getTime()) return;

        this.currentDateFormControl.setValue(addDays(currentDate, 1));
    }

    public goToLastDate(): void {
        this.currentDateFormControl.setValue(this.allowedDateRange.max);
    }

    public onTypeChange(type: BasicSelector | null): void {
        set(this.params, 'types', type?.value ?? null);
        this.getCaptures(true);
        this.getCounterData();
    }

    public reRecord(data?: IUngroupedFile): void {
        const params = {
            unit_face_id: this.status?.unit.face.id,
            media_id: data?.art.media_id,
        };

        if (data) {
            this.loadingFiles.set(data.id, true);
        } else {
            this.loadingReRecordAll = true;
        }

        this.filesService.reRecord(params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);

                if (data) {
                    this.loadingFiles.set(data.id, false);
                } else {
                    this.loadingReRecordAll = false;
                }
            },
            error: () => {
                this.invianMessages.error('re_record.error');

                if (data) {
                    this.loadingFiles.set(data.id, false);
                } else {
                    this.loadingReRecordAll = false;
                }
            },
        });
    }

    public copyLinkToClipboard(data: IUngroupedFile): void {
        const texto = BaseUrl.format(data.path);
        this.invianMessages.success('copy_to_clipboard.copied');
        this.clipboard.copy(texto);
    }

    public copyToClipboard(data: IUngroupedFile): void {
        const texto = this.image2String(data);
        this.invianMessages.success('copy_to_clipboard.copied');
        this.clipboard.copy(texto);
    }

    public deleteFile(data: IUngroupedFile): void {
        this.invianConfirmation
            .delete()
            .afterClosed()
            .subscribe((response) => {
                if (response === 'confirmed') {
                    this.loadingFiles.set(data.id, true);
                    this.filesService.delete(data.id).subscribe({
                        next: () => {
                            this.images = this.images.filter((item) => item.id !== data.id);
                            this.loadingFiles.set(data.id, false);
                        },
                        error: () => {
                            this.loadingFiles.set(data.id, false);
                        },
                    });
                }
            });
    }

    public onPageChange(): void {
        this.getCapturesDebounce();
    }

    public openFile(data: IUngroupedFile): void {
        if (!this.status || !data) return;

        this.matDialog.open(CaptureViewDialogComponent, {
            data: {
                unit: this.status?.unit,
                file: data,
            },
            width: '95%',
            maxWidth: '650px',
            maxHeight: '90vh',
            autoFocus: false,
        });
    }

    public toggleViewMode(mode: 'grid' | 'list'): void {
        if (this.viewMode === mode) return;

        this.viewMode = mode;
    }

    public goToDetails(data: IUngroupedFile): void {
        this.openFile(data);
    }

    public getSort(value: Sort): void {
        this.sort = value;
        this.getCaptures(true);
        this.getCounterData();
    }
}
