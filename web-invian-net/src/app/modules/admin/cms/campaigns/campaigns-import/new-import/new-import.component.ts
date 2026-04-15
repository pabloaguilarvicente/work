import { Clipboard } from '@angular/cdk/clipboard';
import { NgClass } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Languages } from '@core/translate/translate.model';
import { fuseAnimations } from '@fuse/animations';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { typeExcel } from '@invian/components/media-files/media-files.models';
import { InvianUploadComponent } from '@invian/components/upload/upload.component';
import { InvianFileSizesPipe } from '@invian/pipes/file-sizes/file-sizes.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { ProcessStatus } from '@invian/services/uploading-list/uploading-list.model';
import { CampaignsImportService } from '@modules/admin/cms/campaigns/campaigns-import/campaigns-import.service';
import {
    ImportError,
    ImportErrorDescription,
    ImportErrorMessage,
    ImportErrorTemplate,
    ImportErrorType,
    NotAvailablesDescription,
} from '@modules/admin/cms/campaigns/import-excel.model';
import { ImportExcelService } from '@modules/admin/cms/campaigns/import-excel.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { decodeUnicode } from '@shared/functions/decode-unicode';
import { ResponseI } from '@shared/models/response.models';
import { ServiceId } from '@shared/models/services.model';
import { BasicSelector } from '@shared/models/simple.model';
import { ClientsService } from '@shared/services/clients.service';
import { QueueProcessesService } from '@shared/services/queue-processes/queue-processes.service';
import { groupBy, set } from 'lodash-es';
import { Subject, catchError, finalize, interval, switchMap, takeUntil, takeWhile, tap, throwError } from 'rxjs';

@Component({
    selector: 'campaign-new-import',
    templateUrl: './new-import.component.html',
    animations: [fuseAnimations],
    imports: [
        NgClass,
        InvianFormSelectFieldComponent,
        MatSlideToggleModule,
        TranslateModule,
        ReactiveFormsModule,
        InvianUploadComponent,
        InvianFileSizesPipe,
        MatProgressSpinnerModule,
        MatIconModule,
        MatTooltipModule,
        MatButtonModule,
    ],
})
export class NewImportComponent implements OnInit, OnDestroy {
    private onDestroy: Subject<void> = new Subject<void>();

    public readonly dictionaryHeaders: Record<string, string> = {
        operation: 'operation.label',
        advertiser: 'advertiser.label',
        executive_sale: 'sales_executive.label',
        segment: 'segment.label',
        art: 'art.label',
        face: 'face.label',
        campaigns: 'campaigns.label',
        faces: 'faces.label',
        arts: 'arts.label',
        arts_faces: 'arts_faces.label',
    };

    public allowedTypes: string[] = [...typeExcel];

    /**
     * Errors found in the file
     */
    public errors: ImportError[] = [];

    /**
     * File to upload, if its null means that no file has been selected or
     * the file has been uploaded
     */
    public file: File | null = null;

    /**
     * Infinity value to use in the max kb size of the file
     */
    public infinity = Infinity;

    /**
     * Indicates if the file is being uploaded
     */
    public loading = false;

    public typeFormControl = new FormControl<string | null>('campaigns_arts_faces');
    public haveBoard = this.clientsService.services.find((service) => service.id === ServiceId.BOARD) !== undefined;
    public replicateToBoardControl = new FormControl<boolean>(this.haveBoard);

    public typeSelectorConfig: SelectorConfig<BasicSelector<string>> = {
        fieldConfig: {
            value: 'value',
            labels: 'label',
        },
        dataSource: [
            {
                value: 'campaigns',
                label: 'basic_information.label',
            },
            {
                value: 'campaigns_arts',
                label: 'basic_information.and_arts',
            },
            {
                value: 'campaigns_faces',
                label: 'basic_information.and_faces',
            },
            {
                value: 'campaigns_arts_faces',
                label: 'basic_information.and_distribution',
            },
        ],
    };

    public statusUpload: 'pending' | 'uploading' | 'error' | 'success' = 'pending';

    /**
     * Constructor
     */
    constructor(
        private clipboard: Clipboard,
        private translateService: TranslateService,
        private invianMessages: InvianMessagesService,
        private clientsService: ClientsService,
        private importExcelService: ImportExcelService,
        private queueProcessesService: QueueProcessesService,
        private campaignsImportService: CampaignsImportService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngOnInit() {
        this.getFileData();
    }

    ngOnDestroy(): void {
        // delete the file data when the component is destroyed
        this.campaignsImportService.fileData = null;

        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getFileData(): void {
        const fileData = this.campaignsImportService.fileData;

        if (fileData) {
            this.typeFormControl.setValue(fileData.type);
            this.typeFormControl.disable();

            this.replicateToBoardControl.setValue(fileData.replicate_to_board);
            this.replicateToBoardControl.disable();

            this.campaignsImportService.getFileUrl(fileData.url).subscribe({
                next: (response) => {
                    this.file = new File([response], fileData.name, {
                        type: response.type,
                    });
                },
            });
        }
    }

    /**
     * Format the cells in the excel format
     * @param cells : string[] - Excel cells with empty values
     * @returns Formatted cells in the excel format
     */
    private formatCells(cells: string[]): string {
        let formattedCells = '';
        let previousRow = '';

        cells.forEach((cell, index) => {
            const column = cell.charAt(0);
            const row = cell.substring(1, cell.length);
            //First cell
            if (previousRow.length === 0) {
                formattedCells = `${cell}`;
                previousRow = row;
                return;
            }

            //Previous row is not right before the current row
            if (Number(previousRow) + 1 !== Number(row)) {
                // Rows were consecutive
                if (formattedCells.charAt(formattedCells.length - 1) !== previousRow) {
                    formattedCells += `:${column}${previousRow}; ${cell}`;
                }
                // Rows were not consecutive
                else {
                    formattedCells += `; ${cell}`;
                }
            }

            //Last cell
            if (index === cells.length - 1 && Number(previousRow) + 1 === Number(row)) {
                formattedCells += `:${cell}`;
            }

            previousRow = row;
        });

        return formattedCells;
    }

    private getErrors(response: ResponseI<ImportErrorTemplate>): void {
        this.errors = [];

        if (!response.data) {
            this.errors.push({
                type: 'incorrect_template',
                list: [
                    {
                        column: 'N/A',
                        value: response.message,
                        solved: false,
                    },
                ],
            });
            return;
        }

        const { errors, cells } = response.data;

        // Check empty cells
        if (cells && cells.length > 0) {
            const error = this.getErrorsForEmptyValues(cells);
            this.errors.push(error);
        }

        // Check not found
        if (errors?.not_found && Object.values(errors.not_found).some((value) => value.length > 0)) {
            const error = this.getErrorsForNotFound(errors.not_found);
            this.errors.push(error);
        }

        // Check wrong values
        if (errors?.wrong_values && errors.wrong_values.length > 0) {
            const error = this.getErrorsForWrongValues(errors.wrong_values);
            this.errors.push(error);
        }

        // Check duplicates
        if (errors?.duplicates && Object.values(errors.duplicates).some((value) => value.length > 0)) {
            const error = this.getErrorsForDuplicates(errors.duplicates);
            this.errors.push(error);
        }

        // Check not acceptable values
        if (errors?.not_acceptable_values && errors.not_acceptable_values.length > 0) {
            const error = this.getErrorsForNotAcceptableValues(errors.not_acceptable_values);
            this.errors.push(error);
        }

        // Check not availables
        if (errors.not_availables && errors.not_availables.length > 0) {
            const error = this.getErrorsForNotAvailables(errors.not_availables);
            this.errors.push(error);
        }
    }

    /**
     * Create an error object for empty cells with a title as empty_cells and
     * a list with the string representation of the cells using the excel format
     * @param cells : string[] - Excel cells with empty values
     * @returns ImportError - Object with the error message
     */
    private getErrorsForEmptyValues(cells: string[]): ImportError {
        const sortedCells = cells.sort((a: string, b: string) => a.localeCompare(b));

        const list: ImportErrorMessage[] = [];

        const groupedByColumn = groupBy(sortedCells, (cell) => cell.split('')[0]);

        Object.entries(groupedByColumn).forEach(([column, cells]) => {
            list.push({
                column: column,
                value: this.formatCells(cells),
                solved: false,
            });
        });

        return {
            type: 'empty_cells',
            list: list,
        };
    }

    /**
     * Create an error object for not found values with a title as not_found and a list with a message with the
     * columns and a value with the cell concatenated with the not found value
     * @param notFound : Record<string, ImportErrorDescription[]> - Object with the not found errors
     * @returns ImportError - Object with the error message
     */
    private getErrorsForNotFound(notFound: Record<string, ImportErrorDescription[]>): ImportError {
        const list: ImportErrorMessage[] = [];

        Object.entries(notFound).forEach(([key, values]) => {
            values.forEach((item) => {
                list.push({
                    column: key,
                    value: `${item.value} (${this.formatCells(item.cells)})`,
                    solved: false,
                });
            });
        });

        return {
            type: 'not_found',
            list,
        };
    }

    /**
     * Create an error object for duplicates with a title as duplicates and a list with a message with the
     * column and a value with the cell concatenated with the duplicate value
     * @param duplicates : Record<string, ImportErrorDescription[]> - Object with the duplicates errors
     * @returns ImportError - Object with the error message
     */
    private getErrorsForDuplicates(duplicates: Record<string, ImportErrorDescription[]>): ImportError {
        const list: ImportErrorMessage[] = [];

        Object.entries(duplicates).forEach(([key, values]) => {
            values.forEach((item) => {
                list.push({
                    column: key,
                    value: `${item.value} (${this.formatCells(item.cells)})`,
                    solved: false,
                });
            });
        });

        return {
            type: 'duplicates',
            list,
        };
    }

    /**
     * Create an error object for wrong values with a title as wrong_values and a list with a message with the
     * column and a value with the message returned by the API
     * @param wrongValues : ImportErrorDescription[] - Array with the wrong values
     * @returns ImportError - Object with the error message
     */
    private getErrorsForWrongValues(wrongValues: ImportErrorDescription[]): ImportError {
        const list: ImportErrorMessage[] = [];

        wrongValues.forEach((item) => {
            list.push({
                column: this.formatCells(item.cells),
                value: decodeUnicode(item.message) ?? '',
                solved: false,
            });
        });

        return {
            type: 'wrong_values',
            list,
        };
    }

    private getErrorsForNotAcceptableValues(wrongValues: ImportErrorDescription[]): ImportError {
        const list: ImportErrorMessage[] = [];

        wrongValues.forEach((item) => {
            list.push({
                column: this.formatCells(item.cells),
                value: decodeUnicode(item.message) ?? '',
                solved: false,
            });
        });

        return {
            type: 'not_acceptable_values',
            list,
        };
    }

    private getErrorsForNotAvailables(notAvailables: NotAvailablesDescription[]): ImportError {
        const list: ImportErrorMessage[] = [];

        notAvailables.forEach((item) => {
            list.push({
                column: this.formatCells(item.cells),
                value: item.value,
                solved: false,
            });
        });

        return {
            type: 'not_availables',
            list,
        };
    }

    private importCampaignsUnits(formData: FormData): void {
        this.loading = true;
        this.errors = [];
        this.typeFormControl.disable();
        this.replicateToBoardControl.disable();

        this.importExcelService
            .importExcel(formData)
            .pipe(
                finalize(() => {
                    this.file = null;
                    this.loading = false;
                    this.typeFormControl.enable();
                    this.replicateToBoardControl.enable();
                    this.campaignsImportService.fileData = null;
                })
            )
            .subscribe({
                next: (response) => {
                    this.invianMessages.success(response.message);
                    this.getQueueProcesses(response.data.queue_id);
                },
                error: (error: HttpErrorResponse) => {
                    this.invianMessages.error(error.error?.message || error.message);
                    this.getErrors(error.error);
                },
            });
    }

    /**
     * Generates a loop that watches the queue of the excel import
     * @param queueId : number - Id of the queue to watch
     */
    private getQueueProcesses(queueId: number): void {
        this.loading = true;
        this.statusUpload = 'uploading';

        interval(10_000)
            .pipe(
                switchMap(() =>
                    this.queueProcessesService.get(queueId).pipe(
                        catchError((error) => {
                            this.onDestroy.next(); // Stop the interval in case of error
                            return throwError(() => new Error(error));
                        })
                    )
                ),
                tap((response) => {
                    if (response.data.status === ProcessStatus.SUCCESS) {
                        this.statusUpload = 'success';
                        this.loading = false;
                        this.onDestroy.next(); // Stop the interval in case of success
                    }

                    if (response.data.status === ProcessStatus.ERROR) {
                        this.statusUpload = 'pending';
                        this.loading = false;
                        this.invianMessages.error(response.data.result?.message || '');
                        this.onDestroy.next(); // Stop the interval in case of error
                    }
                }),
                takeWhile((response) => response.data.status !== ProcessStatus.SUCCESS),
                takeUntil(this.onDestroy)
            )
            .subscribe({
                error: (error) => {
                    this.errors.push({
                        type: 'incorrect_template',
                        list: [
                            {
                                column: 'N/A',
                                value: error.error?.message || error.message,
                                solved: false,
                            },
                        ],
                    });
                    this.loading = false;
                    this.statusUpload = 'pending';
                },
            });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public copyError(error: ImportErrorType, message: ImportErrorMessage): void {
        if (error === 'not_found') {
            this.clipboard.copy(message.value.substring(0, message.value.indexOf('(')));
        }

        if (error === 'empty_cells') {
            this.clipboard.copy('=' + message.value);
        }

        if (error === 'wrong_values') {
            this.clipboard.copy('=' + message.column);
        }

        if (error === 'incorrect_template') {
            this.clipboard.copy(message.value.split(':')[1].replace('.', '').trim());
        }

        if (error === 'duplicates') {
            this.clipboard.copy(message.value.substring(0, message.value.indexOf('(')));
        }

        if (error === 'not_acceptable_values') {
            this.clipboard.copy('=' + message.column);
        }

        if (error === 'not_availables') {
            this.clipboard.copy(message.value);
        }

        this.invianMessages.success('copy_to_clipboard.copied');
    }

    public copyAllErrors(): void {
        let copyMessages = '';

        this.errors.forEach((error) => {
            copyMessages +=
                '----- ' + this.translateService.instant(`import.excel_errors.${error.type}.label`) + ' ------\n\n';
            error.list.forEach((message) => {
                copyMessages += this.translateService.instant(`import.excel_errors.${error.type}.description`, {
                    column: this.translateService.instant(this.dictionaryHeaders[message.column] || message.column),
                    value: message.value,
                });

                copyMessages += '\n\n';
            });
        });

        this.clipboard.copy(copyMessages);

        this.invianMessages.success('copy_to_clipboard.copied');
    }

    public onDeleteFile() {
        this.file = null;
        this.statusUpload = 'pending';
        this.errors = [];
        this.typeFormControl.enable();
        this.replicateToBoardControl.enable();

        this.errors = [];
    }

    public onFileChange(data: File[]): void {
        if (data.length === 0) return;
        this.statusUpload = 'pending';
        this.errors = [];
        this.file = data[0];
    }

    public onUploadFile(): void {
        if (!this.file) return;

        const formData = new FormData();

        formData.append('file', this.file);
        formData.append('template', this.typeFormControl.value || 'campaigns_arts_faces');
        formData.append('lang', Languages.getLanguage().toLowerCase());
        formData.append('notify', 'false');
        formData.append('allow_past_dates', 'true');
        formData.append(
            'replicate_to_board',
            this.typeFormControl.value === 'campaigns_faces' || this.typeFormControl.value === 'campaigns_arts_faces'
                ? this.replicateToBoardControl.value
                    ? 'true'
                    : 'false'
                : 'false'
        );

        this.importCampaignsUnits(formData);
    }

    public toggleErrorsSolved(message: ImportErrorMessage): void {
        set(message, 'solved', !message.solved);
    }
}
