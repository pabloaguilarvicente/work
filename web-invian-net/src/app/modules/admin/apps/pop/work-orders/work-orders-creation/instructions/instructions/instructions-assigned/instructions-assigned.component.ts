import { NgClass } from '@angular/common';
import { Component, Input, OnChanges, OnDestroy, SimpleChanges } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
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
import { objectToMap } from '@shared/functions/map-process';
import { cloneDeep, get, includes, toLower } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'app-instructions-assigned',
    templateUrl: 'instructions-assigned.component.html',
    imports: [
        NgClass,
        MatIconModule,
        MatSlideToggleModule,
        ReactiveFormsModule,
        TranslateModule,
        InvianTableComponent,
        InvianCallbackPipe,
    ],
})
export class InstructionsAssignedComponent implements OnChanges, OnDestroy {
    @Input() search!: string;

    private instructions: Instruction[] = [];
    private selectedInstructions: Map<string, boolean> = new Map<string, boolean>();
    private dataSource: Instruction[] = [];
    private onDestroy = new Subject<void>();

    public loading = true;
    public loadingSubmit = false;
    public filteredDataSource: Instruction[] = [];
    public instructionsFormGroup: FormGroup = new FormGroup({});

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
            header: { key: 'is_required', label: 'required.label' },
            cell: 'is_required',
            type: 'template',
            sortable: true,
            hide: { label: 'required', visible: true },
        },
        {
            header: { key: 'delete_option', label: '' },
            cell: 'id',
            type: 'delete_option',
            sortable: false,
            hide: { label: 'options.label', visible: true },
            settings: {
                delete_modal: false,
                disable: () => this.loadingSubmit,
            },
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

            if (value) {
                this.instructionsFormGroup.disable();
            }
        });
    }

    private getInstructions(): void {
        this.popWOInstructionsService.instructions$.pipe(takeUntil(this.onDestroy)).subscribe((instructions) => {
            this.instructions = instructions;
            this.loading = false;
        });
    }

    private getSelectedInstructions(): void {
        this.popWOInstructionsService.selectedInstructions$.pipe(takeUntil(this.onDestroy)).subscribe((values) => {
            this.selectedInstructions = values;

            this.dataSource = this.instructions.filter((instruction) => {
                return this.selectedInstructions.has(instruction.id.toString());
            });

            this.onFilteredDataSource();
            this.setInstructionsFormGroup();
        });
    }

    private onFilteredDataSource(): void {
        this.filteredDataSource = cloneDeep(
            this.dataSource.filter((x) => (this.search ? includes(toLower(x.name), toLower(this.search)) : true))
        );
    }

    private setInstructionsFormGroup(): void {
        for (const [key, value] of this.selectedInstructions) {
            if (!this.instructionsFormGroup.contains(key)) {
                this.instructionsFormGroup.addControl(key, new FormControl<boolean>(value));
            }
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSearch(value: string | null): void {
        this.search = value ?? '';
        this.onFilteredDataSource();
    }

    public unassign(id: number): void {
        this.selectedInstructions.delete(id.toString());
        this.instructionsFormGroup.removeControl(id.toString());

        this.popWOInstructionsService.selectedInstructions = objectToMap(this.instructionsFormGroup.value);
    }

    public instructionTypeDecorator(value: string): IntructionTypeElement {
        return get(InstructionTypesData, value);
    }

    public isRequiredUpdate(): void {
        this.popWOInstructionsService.selectedInstructions = objectToMap(this.instructionsFormGroup.value);
    }
}
