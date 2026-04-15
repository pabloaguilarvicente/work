/* eslint-disable @typescript-eslint/no-explicit-any */
import { NgClass } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { MatCheckboxChange, MatCheckboxModule } from '@angular/material/checkbox';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianFilterDateComponent } from '@invian/components/filter-menu/filter-date/filter-date.component';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { FileTypes } from '@invian/components/media-files/media-files.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianTimeAgoPipe } from '@invian/pipes/time-ago/time-ago.pipe';
import { ITableLicence, ITableSelectedLicences } from '@modules/admin/apps/pop/files/files-table/files-table.model';
import { PopV1Filters, PopV1Proof } from '@modules/admin/apps/pop_old/proofs/general/proof-general.model';
import { ProofGeneralService } from '@modules/admin/apps/pop_old/proofs/general/proof-general.service';
import { TemplateElement } from '@modules/admin/settings/general/templates/templates.models';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { InfiniteScrollDirective } from 'ngx-infinite-scroll';
import { finalize } from 'rxjs';

const DEFAULT_OFFSET = 1;

@Component({
    selector: 'pop-v1-files-history',
    templateUrl: './files-history.component.html',
    imports: [
        NgClass,
        InfiniteScrollDirective,
        MatCheckboxModule,
        MatIconModule,
        MatTooltipModule,
        TranslateModule,
        InvianFilterDateComponent,
        InvianMediaFilesComponent,
        InvianCallbackPipe,
        InvianDatesPipe,
        InvianTimeAgoPipe,
        InvianNumbersPipe,
    ],
})
export class FilesHistoryComponent implements OnChanges {
    public data: PopV1Proof[] = [];
    public dynamicQtyColumns = 6;

    public formGroup: FormGroup;
    public isAllSelected = false;
    public resultsLength = 0;
    private loading = false;
    private offset = DEFAULT_OFFSET;
    public fileTypes: typeof FileTypes = FileTypes;

    @Input() expanded = false;
    @Input() templateElements: TemplateElement[] = [];
    @Input() licence!: ITableLicence;
    @Input() selectedLicencesFiles: ITableSelectedLicences = {};
    @Input() filters: PopV1Filters = {} as PopV1Filters;

    @Output() allSelected = new EventEmitter<boolean>();
    @Output() selectedFiles = new EventEmitter<any[]>();

    /**
     * constructor
     */
    constructor(
        private proofGeneralService: ProofGeneralService,
        private formBuilder: FormBuilder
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
            this.dynamicQtyColumns = 6;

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

        this.proofGeneralService
            .getProofs(this.getParams(optionalParams))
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
            units_faces: [this.licence.unit.face?.id],
            arts: this.filters?.arts,
            ranges: {
                start: Dates.format(this.formGroup.value.start, DateFormat.DATE_01),
                end: Dates.format(this.formGroup.value.end, DateFormat.DATE_01),
            },
            limit: 10,
            offset: this.offset,
            instructions: this.templateElements.map((item) => item.instruction.id),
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
                    duration: item.art?.duration,
                    art: {
                        id: item.art?.id,
                        name: item.art?.name,
                        media_id: item.art?.media_id,
                        path: item.art?.path,
                        type: item.art?.type,
                        size: item.art?.size,
                        duration: item.art?.duration,
                    },
                    captured_at: item.captured_at,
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

    public getItemNameByInstructionId(templateElements: TemplateElement[], instructionId: number): string {
        return templateElements.find((item) => item.instruction.id === instructionId)?.instruction.name ?? '';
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
    public onSelectFile(file: PopV1Proof): void {
        file.selected = !file.selected;
        this.emitSelected();
        this.emitAllSelected();
    }
}
