import { Component, Input, OnChanges, OnDestroy, SimpleChanges } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns } from '@invian/components/table/table.models';
import { PopWOInstructionsService } from '@modules/admin/apps/pop/work-orders/work-orders-creation/instructions/instructions.service';
import { PopWOCreationService } from '@modules/admin/apps/pop/work-orders/work-orders-creation/work-orders-creation.service';
import { TemplateInstructions } from '@modules/admin/settings/general/templates/instructions.models';
import { TranslateModule } from '@ngx-translate/core';
import { cloneDeep, includes, toLower } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'app-templates-unassigned',
    templateUrl: 'templates-unassigned.component.html',
    imports: [MatButtonModule, MatIconModule, MatTooltipModule, TranslateModule, InvianTableComponent],
})
export class TemplatesUnassignedComponent implements OnDestroy, OnChanges {
    @Input() search!: string;

    private instructions: TemplateInstructions[] = [];
    private selectedInstructions: Map<string, TemplateInstructions> = new Map<string, TemplateInstructions>();

    private dataSource: TemplateInstructions[] = [];
    private onDestroy = new Subject<void>();

    public loading = true;
    public loadingSubmit = false;
    public filteredDataSource: TemplateInstructions[] = [];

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
        this.popWOInstructionsService.templateInstructions$
            .pipe(takeUntil(this.onDestroy))
            .subscribe((instructions) => {
                this.instructions = instructions;
                this.dataSource = instructions;
                this.onFilteredDataSource();
                this.loading = false;
            });
    }

    private getSelectedInstructions(): void {
        this.popWOInstructionsService.selectedTemplateInstructions$
            .pipe(takeUntil(this.onDestroy))
            .subscribe((values) => {
                this.selectedInstructions = values;

                this.dataSource = this.instructions.filter((instruction) => {
                    return !this.selectedInstructions.has(instruction.template.id.toString());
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

    public assign(data: TemplateInstructions): void {
        this.selectedInstructions.set(data.template.id.toString(), data);

        this.popWOInstructionsService.selectedTemplateInstructions = this.selectedInstructions;
    }
}
