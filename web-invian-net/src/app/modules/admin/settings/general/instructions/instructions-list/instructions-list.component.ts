import { LowerCasePipe, NgClass } from '@angular/common';
import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterLink } from '@angular/router';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns } from '@invian/components/table/table.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import {
    Instruction,
    InstructionTypesData,
    IntructionTypeElement,
} from '@modules/admin/settings/general/instructions/instructions.model';
import { InstructionsService } from '@modules/admin/settings/general/instructions/instructions.service';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceParams } from '@shared/models/query-params';
import { ProfileService } from '@shared/services/profile.service';
import { cloneDeep, get, set } from 'lodash-es';

@Component({
    selector: 'app-instructions-list',
    templateUrl: './instructions-list.component.html',
    imports: [
        NgClass,
        LowerCasePipe,
        RouterLink,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        TranslateModule,
        InvianBreadCrumbComponent,
        InvianSearchOptionComponent,
        InvianTableComponent,
        InvianCallbackPipe,
        InvianNumbersPipe,
    ],
})
export class InstructionsListComponent {
    public resultsLength = 0;
    public instructionDefaultId?: number = this.profileService.profile.client?.settings.default_instructions_id;

    public columns: Columns[] = [
        {
            header: { key: 'name', label: 'name.label' },
            cell: 'name',
            type: 'template',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'description', label: 'description.label' },
            cell: 'description',
            type: 'text',
            sortable: true,
            hide: { label: 'description.label', visible: true },
        },
        {
            header: { key: 'type', label: 'type.label' },
            cell: 'type',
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
            settings: {
                tooltip: (row) =>
                    row.id !== this.instructionDefaultId ? 'delete.label' : 'instruction.default.not_deletable',
                disable: (row) => row.id === this.instructionDefaultId,
            },
        },
    ];

    public serviceParams: ServiceParams = {
        route: 'instructions',
        params: {
            contains: { fields: ['name'] },
            paginate: false,
        },
    };

    constructor(
        private router: Router,
        private invianMessages: InvianMessagesService,
        private profileService: ProfileService,
        private instructionsService: InstructionsService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSearch(value: string | null): void {
        this.serviceParams = cloneDeep(set(this.serviceParams, 'params.contains.text', value));
    }

    public onSelectRow(data: Instruction): void {
        this.router.navigate(['/settings/general/instructions/details', data.id]);
    }

    public deleteInstruccion(id: number): void {
        this.instructionsService.delete(id).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.serviceParams = cloneDeep(this.serviceParams);
            },
        });
    }

    public instructionTypeDecorator(value: string): IntructionTypeElement {
        return get(InstructionTypesData, value);
    }
}
