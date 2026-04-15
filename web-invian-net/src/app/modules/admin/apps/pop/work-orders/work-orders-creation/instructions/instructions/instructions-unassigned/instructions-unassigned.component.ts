import { NgClass } from '@angular/common';
import { Component, Input, OnChanges, OnDestroy, SimpleChanges } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns } from '@invian/components/table/table.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { PopWOInstructionsService } from '@modules/admin/apps/pop/work-orders/work-orders-creation/instructions/instructions.service';
import { PopWOCreationService } from '@modules/admin/apps/pop/work-orders/work-orders-creation/work-orders-creation.service';
import {
    Instruction,
    InstructionTypesData,
    IntructionTypeElement,
} from '@modules/admin/settings/general/instructions/instructions.model';
import { TranslateModule } from '@ngx-translate/core';
import { cloneDeep, get, includes, toLower } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'app-instructions-unassigned',
    templateUrl: 'instructions-unassigned.component.html',
    imports: [
        NgClass,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        TranslateModule,
        InvianTableComponent,
        InvianCallbackPipe,
    ],
})
export class InstructionsUnassignedComponent implements OnDestroy, OnChanges {
    @Input() search!: string;

    private instructions: Instruction[] = [];
    private selectedInstructions: Map<string, boolean> = new Map<string, boolean>();
    private dataSource: Instruction[] = [];
    private onDestroy = new Subject<void>();

    public loading = true;
    public loadingSubmit = false;
    public filteredDataSource: Instruction[] = [];

    public columns: Columns[] = [
        {
            header: { key: 'name', label: 'name.label' },
            cell: 'name',
            type: 'text',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'type', label: 'type.label' },
            cell: 'type',
            type: 'template',
            sortable: true,
            hide: { label: 'type.label', visible: true },
        },
        {
            header: { key: 'add', label: '' },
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
        private popWOInstructionsService: PopWOInstructionsService,
        private popWOCreationService: PopWOCreationService
    ) {
        this.getLoading();
        this.getInstructions();
        this.getSelectedInstructions();
    }

    ngOnChanges(changes: SimpleChanges): void {
        if ('search' in changes && changes['search'].firstChange === false) {
            this.getSearch(this.search);
        }
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getLoading(): void {
        this.popWOCreationService.loading$.pipe(takeUntil(this.onDestroy)).subscribe((value) => {
            this.loadingSubmit = value;
        });
    }

    private getInstructions(): void {
        this.popWOInstructionsService.instructions$.pipe(takeUntil(this.onDestroy)).subscribe((instructions) => {
            this.instructions = instructions;
            this.dataSource = instructions;
            this.onFilteredDataSource();
            this.loading = false;
        });
    }

    private getSelectedInstructions(): void {
        this.popWOInstructionsService.selectedInstructions$.pipe(takeUntil(this.onDestroy)).subscribe((values) => {
            this.selectedInstructions = values;

            this.dataSource = this.instructions.filter((instruction) => {
                return !this.selectedInstructions.has(instruction.id.toString());
            });

            this.onFilteredDataSource();
        });
    }

    private onFilteredDataSource(): void {
        this.filteredDataSource = cloneDeep(
            this.dataSource.filter((x) => (this.search ? includes(toLower(x.name), toLower(this.search)) : true))
        );
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSearch(value: string | null): void {
        this.search = value ?? '';
        this.onFilteredDataSource();
    }

    public assign(data: Instruction): void {
        this.selectedInstructions.set(data.id.toString(), false);
        this.popWOInstructionsService.selectedInstructions = this.selectedInstructions;
    }

    public instructionTypeDecorator(value: string): IntructionTypeElement {
        return get(InstructionTypesData, value);
    }
}
