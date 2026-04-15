import { Component, Input, OnChanges, OnDestroy, SimpleChanges } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns } from '@invian/components/table/table.models';
import { PopWOInstructionsService } from '@modules/admin/apps/pop/work-orders/work-orders-creation/instructions/instructions.service';
import { PopWOCreationService } from '@modules/admin/apps/pop/work-orders/work-orders-creation/work-orders-creation.service';
import { TemplateInstructions } from '@modules/admin/settings/general/templates/instructions.models';
import { TranslateModule } from '@ngx-translate/core';
import { cloneDeep, includes, toLower } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'app-templates-assigned',
    templateUrl: 'templates-assigned.component.html',
    imports: [MatIconModule, MatSlideToggleModule, ReactiveFormsModule, TranslateModule, InvianTableComponent],
})
export class TemplatesAssignedComponent implements OnChanges, OnDestroy {
    @Input() search!: string;

    private instructions: TemplateInstructions[] = [];
    private selectedInstructions: Map<string, TemplateInstructions> = new Map<string, TemplateInstructions>();
    private dataSource: TemplateInstructions[] = [];
    private onDestroy = new Subject<void>();

    public loading = true;
    public loadingSubmit = false;
    public filteredDataSource: TemplateInstructions[] = [];
    public instructionsFormGroup: FormGroup = new FormGroup({});

    public columns: Columns[] = [
        {
            header: { key: 'template.name', label: 'template.label' },
            cell: 'template.name',
            type: 'text',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'instruction', label: 'instruction.label' },
            cell: 'instruction',
            type: 'template',
            sortable: true,
            hide: { label: 'instruction.label', visible: true },
        },
        {
            header: { key: 'delete_option', label: '' },
            cell: 'template.id',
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

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    ngOnChanges(changes: SimpleChanges): void {
        if ('search' in changes && changes['search'].firstChange === false) {
            this.getSearch(this.search);
        }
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
        this.popWOInstructionsService.templateInstructions$
            .pipe(takeUntil(this.onDestroy))
            .subscribe((instructions) => {
                this.instructions = instructions;
                this.loading = false;
            });
    }

    private getSelectedInstructions(): void {
        this.popWOInstructionsService.selectedTemplateInstructions$
            .pipe(takeUntil(this.onDestroy))
            .subscribe((values) => {
                this.selectedInstructions = values;

                this.dataSource = this.instructions.filter((instruction) => {
                    return this.selectedInstructions.has(instruction.template.id.toString());
                });

                this.onFilteredDataSource();
            });
    }

    private onFilteredDataSource(): void {
        this.filteredDataSource = cloneDeep(
            this.dataSource.filter((x) =>
                this.search ? includes(toLower(x.template.name), toLower(this.search)) : true
            )
        );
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

        this.popWOInstructionsService.selectedTemplateInstructions = this.selectedInstructions;
    }
}
