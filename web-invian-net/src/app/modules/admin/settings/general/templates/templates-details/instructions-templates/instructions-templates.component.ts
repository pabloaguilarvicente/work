import { NgClass } from '@angular/common';
import { Component, EventEmitter, OnInit, Output } from '@angular/core';
import { FormControl, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute } from '@angular/router';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import {
    InstructionTypesData,
    IntructionTypeElement,
} from '@modules/admin/settings/general/instructions/instructions.model';
import { InstructionsService } from '@modules/admin/settings/general/instructions/instructions.service';
import { TemplateInstruction } from '@modules/admin/settings/general/templates/instructions.models';
import { InstructionsTemplatesService } from '@modules/admin/settings/general/templates/templates-details/instructions-templates/instructions-templates.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { filter, get, set } from 'lodash-es';
import { forkJoin } from 'rxjs';

@Component({
    selector: 'app-instructions-templates',
    templateUrl: './instructions-templates.component.html',
    imports: [
        NgClass,
        MatIconModule,
        MatButtonModule,
        TranslateModule,
        InvianCallbackPipe,
        InvianTableComponent,
        InvianFormSelectFieldComponent,
    ],
})
export class InstructionsTemplatesComponent implements OnInit {
    public id?: number;
    public instructionFormControl = new FormControl<number | null>(null, [Validators.required]);
    public loading = false;
    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };
    public dataSource: TemplateInstruction[] = [];

    public settingsInstructionsFilter: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: (row) => {
                if (!row?.type) return '';
                return this.translateService.instant(row.type + '.label');
            },
            settings: {
                dataSourceSearchFields: ['name'],
            },
        },
        dataSource: [],
    };

    public columns: Columns[] = [
        {
            header: { key: 'instruction.name', label: 'instruction.label' },
            cell: 'instruction.name',
            type: 'text',
            sortable: true,
            hide: { label: 'instruction.label', visible: true },
        },
        {
            header: { key: 'instruction.type', label: 'type.label' },
            cell: 'instruction.type',
            type: 'template',
            sortable: true,
            hide: { label: 'type.label', visible: true },
        },
        {
            header: { key: 'created_at', label: 'created_date.label' },
            cell: 'created_at',
            type: 'date',
            sortable: true,
            hide: { label: 'created_date.label', visible: true },
        },
        {
            header: { key: 'delete_option', label: '' },
            cell: 'id',
            type: 'delete_option',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];

    @Output() instructions = new EventEmitter<number>();

    constructor(
        private activateRoute: ActivatedRoute,
        private translateService: TranslateService,
        private invianMessages: InvianMessagesService,
        private instructionsTemplatesService: InstructionsTemplatesService,
        private instructionsService: InstructionsService
    ) {
        this.activateRoute.params.subscribe((params) => {
            if (params['id']) {
                this.id = parseInt(params['id']);
            }
        });
    }

    ngOnInit(): void {
        if (this.id) this.getInstructions();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getInstructions(): void {
        forkJoin([
            this.instructionsTemplatesService.all({
                templates: this.id,
                paginate: false,
            }),
            this.instructionsService.getAll({
                fields: ['id', 'name', 'description', 'type'],
                contains: { fields: ['name'] },
                sort: { name: SortDirection.ASC },
                paginate: false,
            }),
        ]).subscribe({
            next: ([addedTemplates, templatesToAdd]) => {
                this.dataSource = addedTemplates.data;

                const addedInstrunctionsIds = new Set(addedTemplates.data.map((template) => template.instruction.id));

                set(
                    this.settingsInstructionsFilter,
                    'dataSource',
                    filter(templatesToAdd.data, (template) => {
                        return !addedInstrunctionsIds.has(template.id);
                    })
                );

                this.instructionFormControl.setValue(null);
                this.instructionFormControl.enable();
                this.instructionFormControl.markAsPristine();
                this.instructionFormControl.markAsUntouched();
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Add a new element to the template
     */
    public add() {
        if (!this.instructionFormControl.value) return;

        this.loading = true;
        this.instructionFormControl.disable();

        const params = {
            instructions_id: this.instructionFormControl.value,
            templates_id: this.id,
        };
        this.instructionsTemplatesService.create(params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.getInstructions();
                this.loading = false;
            },
            error: () => {
                this.loading = false;
                this.instructionFormControl.enable();
            },
        });
    }

    /**
     * Delete an element from the template
     * @param id : number - Id of the element to delete
     */
    public delete(id: number): void {
        this.instructionsTemplatesService.delete(id).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.getInstructions();
                this.loading = false;
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    /**
     * Handle sort event
     * @param value : Sort - Sort object
     */
    public getSort(value: Sort): void {
        this.sort = value;
    }

    public instructionTypeDecorator(value: string): IntructionTypeElement {
        return get(InstructionTypesData, value);
    }
}
