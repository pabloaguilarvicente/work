/* eslint-disable @typescript-eslint/no-explicit-any */
import { CdkDragDrop, DragDropModule, moveItemInArray } from '@angular/cdk/drag-drop';
import { AsyncPipe, NgClass } from '@angular/common';
import { Component, EventEmitter, Input, OnDestroy, OnInit, Output, ViewChild } from '@angular/core';
import { FormControl } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginator, MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { SettingsFormInput } from '@modules/admin/apps/nucleooh_v2/settings/general/forms/settings-forms.model';
import { SettingsFormsService } from '@modules/admin/apps/nucleooh_v2/settings/general/forms/settings-forms.service';
import { SettingsInputTypeOptions } from '@modules/admin/apps/nucleooh_v2/settings/general/inputs/settings-inputs.model';
import { TranslateModule } from '@ngx-translate/core';
import { RelocateDialogComponent } from '@shared/components/dialogs/relocate/relocate-dialog.component';
import { setParams } from '@shared/functions/set-params';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { PageSizeService } from '@shared/services/page-size.service';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'form-input-assigned',
    templateUrl: './assigned.component.html',
    imports: [
        NgClass,
        AsyncPipe,
        MatTableModule,
        MatPaginatorModule,
        DragDropModule,
        MatButtonModule,
        MatIconModule,
        MatMenuModule,
        MatTooltipModule,
        TranslateModule,
        InvianSearchOptionComponent,
    ],
})
export class AssignedComponent implements OnInit, OnDestroy {
    private onDestroy = new Subject<void>();

    @Input() formId!: number;
    @Input() subject? = new Subject<void>();
    @ViewChild(MatPaginator, { static: true }) paginator!: MatPaginator;

    @Output() reload = new EventEmitter<void>();

    public dataSource = new MatTableDataSource<SettingsFormInput>();
    public dictionaryTypes: any = SettingsInputTypeOptions;
    public displayedColumns: string[] = ['position', 'name', 'type', 'options'];
    public loading = false;
    public resultsLength = 0;
    public searchControl = new FormControl<string | null>(null);

    /**
     * Constructor
     */
    constructor(
        private matDialog: MatDialog,
        public pageSizeService: PageSizeService,
        private invianMessages: InvianMessagesService,
        private invianConfirmation: InvianConfirmationService,
        private formsService: SettingsFormsService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.getFormsInputs();
        this.subject?.pipe(takeUntil(this.onDestroy)).subscribe(() => {
            return this.getFormsInputs();
        });
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public drop(event: CdkDragDrop<SettingsFormInput[]>): void {
        if (event.previousIndex === event.currentIndex) return;

        const previousElement = event.container.data[event.previousIndex];
        const currentElement = event.container.data[event.currentIndex];

        moveItemInArray(event.container.data, event.previousIndex, event.currentIndex);

        this.dataSource.data = event.container.data;

        this.updateFormsInput(previousElement.id, { position: currentElement.position });
    }

    public getSearch(): void {
        this.paginator.pageIndex = 0;
        this.getFormsInputs();
    }

    public onDeleteRow(id: number): void {
        this.invianConfirmation
            .delete()
            .afterClosed()
            .subscribe((response) => {
                if (response === 'confirmed') {
                    this.formsService.deleteFormInput(id).subscribe({
                        next: (response) => {
                            this.invianMessages.success(response.message);
                            this.reload.emit();
                        },
                        error: () => {
                            this.getFormsInputs();
                        },
                    });
                }
            });
    }

    public relocateDialog(data: SettingsFormInput): void {
        const dialogRef = this.matDialog.open(RelocateDialogComponent, {
            data: {
                position: data.position,
                total: this.resultsLength,
            },
            width: '500px',
            maxHeight: '90vh',
            autoFocus: false,
        });

        dialogRef.afterClosed().subscribe((newPosition) => {
            if (!newPosition) return;
            this.updateFormsInput(data.id, { position: newPosition });
        });
    }

    public setPageSize(event: PageEvent): void {
        this.pageSizeService.setPageSize(event.pageSize);
        this.getFormsInputs();
    }

    public toggleDisponibility(data: SettingsFormInput): void {
        if (!data.enabled) {
            this.updateFormsInput(data.id, { enabled: !data.enabled });
            return;
        }

        this.invianConfirmation
            .disableLicence({ title: 'disable_input.label', message: 'disable_input.detail' })
            .afterClosed()
            .subscribe((result) => {
                if (result === 'confirmed') {
                    this.updateFormsInput(data.id, { enabled: !data.enabled });
                }
            });
    }

    public toggleRequire(data: SettingsFormInput): void {
        if (data.required) {
            this.updateFormsInput(data.id, { required: !data.required });
            return;
        }

        this.invianConfirmation
            .requireInputWithAsterisk()
            .afterClosed()
            .subscribe((result) => {
                if (result === 'confirmed') {
                    this.updateFormsInput(data.id, { required: !data.required });
                }
            });
    }

    public toggleVisibility(data: SettingsFormInput): void {
        if (!data.visible) {
            this.updateFormsInput(data.id, { visible: !data.visible });
            return;
        }

        this.invianConfirmation
            .hideLicence({ title: 'hide_input.label', message: 'hide_input.detail' })
            .afterClosed()
            .subscribe((result) => {
                if (result === 'confirmed') {
                    this.updateFormsInput(data.id, { visible: !data.visible });
                }
            });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getFormsInputs(): void {
        this.loading = true;
        this.formsService.getFormInput(this.getParams()).subscribe({
            next: (response) => {
                this.dataSource.data = response.data;
                this.resultsLength = response.meta.total;
                this.loading = false;
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    private getParams(): QueryParams {
        const defaultParams: QueryParams = {
            fields: [],
            contains: {
                fields: ['name'],
                text: this.searchControl.value,
            },
            sort: { position: SortDirection.DESC },
            offset: this.paginator.pageIndex + 1,
            limit: this.paginator.pageSize,
        };

        const params: QueryParams = {
            forms: [this.formId],
        };
        return setParams(defaultParams, params);
    }

    private updateFormsInput(id: number, params: Partial<SettingsFormInput>): void {
        this.formsService.updateFormInput(id, params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.getFormsInputs();
            },
            error: () => {
                this.getFormsInputs();
            },
        });
    }
}
