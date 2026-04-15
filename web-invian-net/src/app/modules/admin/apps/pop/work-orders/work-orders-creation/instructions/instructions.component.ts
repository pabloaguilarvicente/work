/* eslint-disable @typescript-eslint/no-explicit-any */
import { NgClass } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { PopWOInstructionsService } from '@modules/admin/apps/pop/work-orders/work-orders-creation/instructions/instructions.service';
import { InstructionsAssignedComponent } from '@modules/admin/apps/pop/work-orders/work-orders-creation/instructions/instructions/instructions-assigned/instructions-assigned.component';
import { InstructionsUnassignedComponent } from '@modules/admin/apps/pop/work-orders/work-orders-creation/instructions/instructions/instructions-unassigned/instructions-unassigned.component';
import { TemplatesAssignedComponent } from '@modules/admin/apps/pop/work-orders/work-orders-creation/instructions/templates/templates-assigned/templates-assigned.component';
import { TemplatesUnassignedComponent } from '@modules/admin/apps/pop/work-orders/work-orders-creation/instructions/templates/templates-unassigned/templates-unassigned.component';
import { InstructionsService } from '@modules/admin/settings/general/instructions/instructions.service';
import {
    TemplateInstruction,
    TemplateInstructions,
} from '@modules/admin/settings/general/templates/instructions.models';
import { InstructionsTemplatesService } from '@modules/admin/settings/general/templates/templates-details/instructions-templates/instructions-templates.service';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { groupBy } from 'lodash';

@Component({
    selector: 'app-instructions',
    templateUrl: 'instructions.component.html',
    imports: [
        NgClass,
        MatButtonModule,
        MatMenuModule,
        TranslateModule,
        InstructionsAssignedComponent,
        InstructionsUnassignedComponent,
        InvianSearchOptionComponent,
        TemplatesUnassignedComponent,
        TemplatesAssignedComponent,
    ],
})
export class InstructionsComponent implements OnInit {
    public search = {
        unassigned: '',
        assigned: '',
    };

    public selectedOption = 'instructions';
    public selectionOptions = [
        {
            value: 'instructions',
            label: 'instructions.label',
        },
        {
            value: 'templates',
            label: 'templates.label',
        },
    ];
    /**
     * Constructor
     */
    constructor(
        private instructionsService: InstructionsService,
        private popWOInstructionsService: PopWOInstructionsService,
        private instructionsTemplatesService: InstructionsTemplatesService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.selectCase();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private selectCase() {
        switch (this.selectedOption) {
            case 'instructions':
                this.getInstructions();
                break;
            case 'templates':
                this.getTemplates();
        }
    }

    private getInstructions(): void {
        const params = {
            fields: ['id', 'name', 'description', 'type'],
            sort: { name: SortDirection.ASC },
            paginate: false,
        };
        this.instructionsService.getAll(params).subscribe({
            next: (response: any) => {
                if (response.data) {
                    this.popWOInstructionsService.instructions = response.data;
                }
            },
        });
    }

    private getTemplates(): void {
        this.instructionsTemplatesService.all({ paginate: false }).subscribe({
            next: (response) => {
                if (response.data) {
                    const groupedData = groupBy(response.data, 'template.id');

                    this.popWOInstructionsService.templateInstructions = Object.values(groupedData).map(
                        (items: TemplateInstruction[]) => {
                            const values = items.map((item: TemplateInstruction) => item.instruction);

                            return {
                                template: items[0].template,
                                instructions: values,
                            };
                        }
                    );
                }
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSearch(value: string | null, option: 'unassigned' | 'assigned'): void {
        this.search[option] = value ?? '';
    }

    public selectOption(option: string): void {
        if (this.selectedOption === option) {
            return;
        }

        this.selectedOption = option;
        this.popWOInstructionsService.selectedInstructions = new Map<string, boolean>();
        this.popWOInstructionsService.selectedTemplateInstructions = new Map<string, TemplateInstructions>();
        this.selectCase();
    }
}
