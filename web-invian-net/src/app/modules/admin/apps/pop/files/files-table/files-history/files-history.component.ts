import { Clipboard } from '@angular/cdk/clipboard';
import { NgClass } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxChange, MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianFilterDateComponent } from '@invian/components/filter-menu/filter-date/filter-date.component';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { FileTypes, Files } from '@invian/components/media-files/media-files.models';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { Duration } from '@invian/pipes/duration/duration.model';
import { InvianFileDecorationPipe } from '@invian/pipes/file-decoration/file-decoration.pipe';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianTimeAgoPipe } from '@invian/pipes/time-ago/time-ago.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import {
    IHistoryFile,
    ITableFileContent,
    ITableLicence,
    ITableSelectedLicences,
} from '@modules/admin/apps/pop/files/files-table/files-table.model';
import { Filters, IUngroupedFile } from '@modules/admin/apps/pop/files/files.model';
import { FilesService } from '@modules/admin/apps/pop/files/files.service';
import { CaptureViewDialogComponent } from '@modules/admin/apps/pop/status/status-details/capture-view-dialog/capture-view-dialog.component';
import { TemplateInstruction } from '@modules/admin/settings/general/templates/instructions.models';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { isNil } from 'lodash-es';
import { InfiniteScrollDirective } from 'ngx-infinite-scroll';
import { finalize } from 'rxjs';

const DEFAULT_OFFSET = 1;

@Component({
    selector: 'files-history',
    templateUrl: 'files-history.component.html',
    imports: [
        NgClass,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatCheckboxModule,
        InfiniteScrollDirective,
        TranslateModule,
        InvianFileDecorationPipe,
        InvianTimeAgoPipe,
        InvianDatesPipe,
        InvianMediaFilesComponent,
        InvianFilterDateComponent,
        InvianNumbersPipe,
    ],
})
export class FilesHistoryComponent implements OnChanges {
    public data: IHistoryFile[] = [];
    public dynamicQtyColumns = 6;
    public columnsVariants: Record<number, string> = {
        1: 'grid-cols-1',
        2: 'grid-cols-2',
        3: 'grid-cols-3',
        4: 'grid-cols-4',
        5: 'grid-cols-5',
        6: 'grid-cols-6',
    };
    public formGroup: FormGroup;
    public isAllSelected = false;
    public resultsLength = 0;
    private loading = false;
    private offset = DEFAULT_OFFSET;
    public fileTypes: typeof FileTypes = FileTypes;

    @Input() expanded = false;
    @Input() instructions: TemplateInstruction[] = [];
    @Input() licence!: ITableLicence;
    @Input() selectedLicencesFiles: ITableSelectedLicences = {};
    @Input() filters: Filters = {} as Filters;

    @Output() allSelected = new EventEmitter<boolean>();
    @Output() selectedFiles = new EventEmitter<ITableFileContent[]>();

    /**
     * constructor
     */
    constructor(
        private filesService: FilesService,
        private matDialog: MatDialog,
        private formBuilder: FormBuilder,
        private translateService: TranslateService,
        private clipboard: Clipboard,
        private invianMessages: InvianMessagesService
    ) {
        this.formGroup = this.formBuilder.group({
            start: new Date(),
            end: new Date(),
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    /**
     * Detect changes when filters are changed or when the component is expanded
     */
    ngOnChanges(changes: SimpleChanges): void {
        if (changes['filters']) {
            this.dynamicQtyColumns = this.filters.columns ?? 6;

            const { start, end } = this.filters;

            if (start !== undefined && end !== undefined) {
                this.formGroup.patchValue({
                    start: new Date(`${start} ${DateFormat.START_HOUR}`),
                    end: new Date(`${end} ${DateFormat.END_HOUR}`),
                });
            }
        }

        if (changes['expanded'] && changes['expanded'].currentValue) {
            this.offset = DEFAULT_OFFSET;
            this.getFiles(true);
        } else {
            this.data = [];
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Get files from service
     */
    private getFiles(clear = false, optionalParams = {}): void {
        this.loading = true;

        this.filesService
            .all(this.getParams(optionalParams))
            .pipe(finalize(() => (this.loading = false)))
            .subscribe({
                next: (response) => {
                    this.data = clear ? response.data : [...this.data, ...response.data];
                    this.resultsLength = response.meta.total;
                    this.setCheckedFiles();
                },
            });
    }

    /**
     * Default params for files service
     */
    private getParams(optional?: object): object {
        return {
            sort: {
                id: SortDirection.DESC,
            },
            licences: this.licence.id,
            campaigns: this.filters?.campaign,
            arts: this.filters?.arts,
            ranges: {
                start: Dates.format(this.formGroup.value.start, DateFormat.DATE_01),
                end: Dates.format(this.formGroup.value.end, DateFormat.DATE_01),
            },
            limit: 10,
            offset: this.offset,
            instructions: this.instructions.map((item) => item.instruction.id),
            ...optional,
        };
    }

    /**
     *  Change selected status to true if the file is in the selectedLicencesFiles
     */
    private setCheckedFiles(): void {
        if (this.selectedLicencesFiles[this.licence.unique]) {
            this.data.forEach((item) => {
                item.selected = this.selectedLicencesFiles[this.licence.unique].files
                    .map((file) => file.id)
                    .includes(item.id);
            });
        }
        this.emitAllSelected();
    }

    /**
     * Emit all selected files status
     */
    private emitAllSelected(): void {
        this.isAllSelected = this.data.every((item) => item.selected);
        this.allSelected.emit(this.isAllSelected);
    }

    /**
     * Emit selected files
     */
    private emitSelected(): void {
        this.selectedFiles.emit(
            this.data
                .filter((item) => item.selected)
                .map((item) => ({
                    id: item.id,
                    path: item.path,
                    type: item.type,
                    size: item.size,
                    duration: item.duration,
                    art: {
                        id: item.art.id,
                        name: item.art.name,
                        description: item.art.description,
                        media_id: item.art.media_id,
                        path: item.art.path,
                        type: item.art.type,
                        size: item.art.size,
                        duration: item.art.duration,
                    },
                    captured_at: item.captured.at,
                    instruction: {
                        id: item.instruction.id,
                        name: item.instruction.name,
                    },
                }))
        );
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public openFile(data: IUngroupedFile): void {
        if (!data) return;
        this.matDialog.open(CaptureViewDialogComponent, {
            data: {
                unit: data.licence.unit,
                file: data,
            },
            width: '95%',
            maxWidth: '650px',
            maxHeight: '90vh',
            autoFocus: false,
        });
    }

    public onRangeDatesChange(value: DateRange<Date>): void {
        this.offset = DEFAULT_OFFSET;
        this.getFiles(true, {
            ranges: {
                start: Dates.format(value.start, DateFormat.DATE_01),
                end: Dates.format(value.end, DateFormat.DATE_01),
            },
        });
    }

    public onScrollDown(): void {
        if (!this.loading && this.data.length < this.resultsLength) {
            this.offset++;
            this.getFiles(false);
        }
    }

    /**
     * Select all files
     */
    public onSelectAll(event: MatCheckboxChange): void {
        if (this.data.length !== this.resultsLength) {
            return;
        }

        this.data.forEach((item) => (item.selected = event.checked));
        this.emitSelected();
        this.emitAllSelected();
    }

    /**
     * Select single file
     */
    public onSelectFile(file: IHistoryFile): void {
        file.selected = !file.selected;
        this.emitSelected();
        this.emitAllSelected();
    }

    public copyToClipboard(file: IHistoryFile): void {
        let text = '';

        // art data
        text += `**${this.translateService.instant('art.label')}**\n`;
        text += `${this.translateService.instant('name.label')}: ${file.art.name}\n`;
        text += `${this.translateService.instant('code.label')}: ${file.art.media_id}\n`;
        text += `URL: ${BaseUrl.format(file.art.path ?? '')}\n`;

        // comprobation data
        text += `**${this.translateService.instant('proofs.label')}**\n`;
        text += `URL: ${BaseUrl.format(file.path)}\n`;
        text += `${this.translateService.instant('type.label')}: ${this.translateService.instant(
            file.type + '.label'
        )}\n`;
        text += `${this.translateService.instant('size.label')}: ${Files.transformSize(file.size)}\n`;

        if (file.type === FileTypes.video && !isNil(file.duration)) {
            text += `${this.translateService.instant('duration.label')}: ${Duration.convertSecondsToReadableTime(
                file.duration
            )}\n`;
        }

        text += `${this.translateService.instant('capture_date.label')}: ${Dates.format(
            file.captured.at,
            DateFormat.DATETIME_01
        )}\n`;

        const campaign = this.filesService.campaign;

        if (campaign) {
            text += `**${this.translateService.instant('campaign.label')}**\n`;
            text += `${this.translateService.instant('name.label')}: ${campaign.name}\n`;
            text += `${this.translateService.instant('advertiser.label')}: ${campaign.advertiser.name}\n`;
            text += `${this.translateService.instant('range_dates.label')}: ${Dates.format(
                campaign.start_date,
                'DATE_03'
            )} - ${Dates.format(campaign.finish_date, 'DATE_03')}\n`;
            text += `${this.translateService.instant('operation.label')}: ${campaign.operation.name}\n`;
            text += `${this.translateService.instant('sales_executive.label')}: ${campaign.responsable.name} ${
                campaign.responsable.lastname
            }\n`;
        }

        this.invianMessages.success('copy_to_clipboard.copied');
        this.clipboard.copy(text);
    }
}
