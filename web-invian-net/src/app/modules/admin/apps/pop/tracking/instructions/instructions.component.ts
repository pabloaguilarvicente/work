import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianProgressBarComponent } from '@invian/components/progress-bar/progress-bar.component';
import { InvianProgressDateComponent } from '@invian/components/progress-date/progress-date.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { DateRange, Dates } from '@invian/pipes/dates/dates.models';
import {
    CampaignInstruction,
    InstructionWithStatus,
} from '@modules/admin/apps/pop/tracking/instructions/instructions.model';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceParams, SortDirection } from '@shared/models/query-params';
import { ServiceId } from '@shared/models/services.model';
import { cloneDeep, isEmpty, set, unset } from 'lodash-es';

interface Filters {
    advertisers?: number;
    created_by?: number[];
    responsables?: number;
}

interface Summary {
    finalized: number;
    total: number;
}

@Component({
    selector: 'pop-tracking-instructions',
    templateUrl: 'instructions.component.html',
    imports: [
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        TranslateModule,
        InvianTableComponent,
        InvianProgressBarComponent,
        InvianCallbackPipe,
        InvianProgressDateComponent,
    ],
})
export class InstructionsComponent implements OnChanges {
    public sort: Sort = { active: 'id', direction: SortDirection.DESC };

    public serviceParams: ServiceParams = {
        route: 'pop/v2/cubes/campaigns/instructions/grouped',
        params: {
            contains: { fields: ['name'] },
            services: ServiceId.POP_V2,
        },
    };

    public columns: Columns[] = [
        {
            header: { key: 'status', label: 'status.label' },
            cell: 'status',
            type: 'template',
            sortable: true,
            hide: { label: 'status.label', visible: true },
        },
        {
            header: { key: 'name', label: 'campaign.label' },
            cell: 'name',
            type: 'text',
            sortable: true,
            hide: { label: 'campaign.label', visible: true },
        },
        {
            header: { key: 'advertiser.name', label: 'advertiser.label' },
            cell: 'advertiser.name',
            type: 'text',
            sortable: true,
            hide: { label: 'advertiser.label', visible: true },
        },
        {
            header: { key: 'campaign.start_date', label: 'range_dates.label' },
            cell: 'campaign.start_date',
            type: 'template',
            sortable: true,
            hide: { label: 'range_dates.label', visible: true },
        },
    ];

    public uniqueInstructions: { id: string; name: string }[] = [];

    @Input() search?: string | null = null;
    @Input() rangeDate: DateRange<Date> | null = null;
    @Input() filters?: Filters = {};

    @Output() loadData = new EventEmitter<number>();

    ngOnChanges(changes: SimpleChanges): void {
        if ('search' in changes) {
            this.serviceParams = cloneDeep(
                set(this.serviceParams, 'params.contains.text', changes['search']?.currentValue)
            );
        }

        if ('rangeDate' in changes && changes['rangeDate']?.currentValue) {
            const range: DateRange<Date> = changes['rangeDate']?.currentValue;
            this.serviceParams = cloneDeep(
                set(this.serviceParams, 'params.ranges', {
                    start: Dates.format(range.start, 'DATE_01'),
                    end: Dates.format(range.end, 'DATE_01'),
                })
            );
        }

        if ('filters' in changes) {
            this.applyFilters(changes['filters']?.currentValue);
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private setInstructionColumns(campaignsData: CampaignInstruction[]): void {
        this.columns = this.columns.filter((column) => !column.header?.key?.startsWith('instruction_'));

        const instructionsMap = new Map<number, { id: string; name: string }>();

        campaignsData.forEach((campaign) => {
            if (campaign.instructions) {
                campaign.instructions.forEach((instruction: InstructionWithStatus) => {
                    if (!instructionsMap.has(instruction.id)) {
                        instructionsMap.set(instruction.id, {
                            id: `instruction_${instruction.id}`,
                            name: instruction.name,
                        });
                    }
                });
            }
        });

        this.uniqueInstructions = Array.from(instructionsMap.values());

        const optionsColumnIndex = this.columns.findIndex((column) => column.header?.key === 'options');
        const insertIndex = optionsColumnIndex !== -1 ? optionsColumnIndex : this.columns.length;

        this.uniqueInstructions.forEach((instruction) => {
            this.columns.splice(insertIndex, 0, {
                header: { key: instruction.id, label: instruction.name },
                cell: instruction.id,
                type: 'template',
                sortable: false,
                hide: { label: instruction.name, visible: true },
            });
        });
    }

    private applyFilters(filters: Filters): void {
        let updatedParams = cloneDeep(this.serviceParams);

        // Filtro de anunciantes
        if (filters?.advertisers) {
            updatedParams = set(updatedParams, 'params.advertisers', filters.advertisers);
        } else {
            unset(updatedParams, 'params.advertisers');
        }

        // Filtro de creadores
        if (!isEmpty(filters?.created_by)) {
            updatedParams = set(updatedParams, 'params.created_by', filters.created_by);
        } else {
            unset(updatedParams, 'params.created_by');
        }

        // Filtro de ejecutivo de ventas
        if (filters?.responsables) {
            updatedParams = set(updatedParams, 'params.responsables', filters.responsables);
        } else {
            unset(updatedParams, 'params.responsables');
        }

        this.serviceParams = updatedParams;
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getPaginatedDataSource(data: CampaignInstruction[]): void {
        if (data && data.length > 0) {
            this.setInstructionColumns(data);
        }
    }

    public getInstructionTotals(row: CampaignInstruction, instructionKey: string): Summary {
        if (!row.instructions || !Array.isArray(row.instructions)) {
            return { finalized: 0, total: 0 };
        }

        const instructionId = parseInt(instructionKey.replace('instruction_', ''));
        const instructionsForId = row.instructions.filter((inst: InstructionWithStatus) => inst.id === instructionId);

        if (instructionsForId.length === 0) {
            return { finalized: 0, total: 0 };
        }

        let finalized = 0;
        let total = 0;

        instructionsForId.forEach((inst: InstructionWithStatus) => {
            if (inst.status === 'finalized') {
                finalized += inst.total || 0;
            }
            total += inst.total || 0;
        });

        return { finalized, total };
    }

    public getInstructionProgress(instructions: Summary): number {
        const { finalized, total } = instructions;

        if (total === 0) {
            return 0;
        }

        const progress = (finalized * 100) / total;
        return Math.round(progress);
    }

    public getInstructionTooltip(instructions: Summary): string {
        const { finalized, total } = instructions;
        return `${finalized}/${total}`;
    }

    public getStatus(row: CampaignInstruction): string {
        let finalized = 0;
        let total = 0;

        row.instructions!.forEach((element) => {
            if (element.status === 'finalized') {
                finalized += element.total || 0;
            }
            total += element.total || 0;
        });

        if (finalized === 0) {
            return 'pending';
        }

        return finalized === total ? 'finalized' : 'in_process';
    }
}
