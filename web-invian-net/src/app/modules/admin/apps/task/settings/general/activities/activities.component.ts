import { LowerCasePipe, NgClass } from '@angular/common';
import { Component } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { ActivitiesService } from '@modules/admin/apps/task/settings/general/activities/activities.service';
import { TypeElement, TypeElementsData } from '@modules/admin/apps/task/settings/general/general.model';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceParams, SortDirection } from '@shared/models/query-params';
import { SimpleModel } from '@shared/models/simple.model';
import { cloneDeep, get, set } from 'lodash-es';

@Component({
    selector: 'app-activities',
    templateUrl: './activities.component.html',
    imports: [
        NgClass,
        LowerCasePipe,
        MatPaginatorModule,
        MatMenuModule,
        MatTooltipModule,
        MatButtonModule,
        MatIconModule,
        MatProgressSpinnerModule,
        MatRadioModule,
        MatFormFieldModule,
        MatInputModule,
        MatDatepickerModule,
        MatSlideToggleModule,
        MatSelectModule,
        ReactiveFormsModule,
        TranslateModule,
        InvianSearchOptionComponent,
        InvianTableComponent,
        InvianCallbackPipe,
        InvianNumbersPipe,
    ],
})
export class ActivitiesComponent {
    public resultsLength = 0;

    public columns: Columns[] = [
        {
            header: { key: 'name', label: 'name.label' },
            cell: 'name',
            type: 'text',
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
        },
    ];

    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };

    public serviceParams: ServiceParams = {
        route: 'task/activities',
        params: {
            fields: ['id', 'name', 'description', 'type', 'created_at'],
            contains: { fields: ['name'] },
        },
    };

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private activitiesService: ActivitiesService,
        private invianMessages: InvianMessagesService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSearch(value: string | null = null): void {
        this.serviceParams = cloneDeep(set(this.serviceParams, 'params.contains.text', value));
    }

    public getSort(value: Sort): void {
        this.sort = value;
    }

    public onSelectRow(data: SimpleModel): void {
        this.router.navigate(['apps/task/settings/general/activities/details', data.id]);
    }

    public formatResponse(resp: string): TypeElement {
        return get(TypeElementsData, resp);
    }

    public deleteItem(id: number): void {
        this.activitiesService.deleteActivity(id).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.serviceParams = cloneDeep(this.serviceParams);
            },
            error: () => {
                this.serviceParams = cloneDeep(this.serviceParams);
            },
        });
    }

    public addItem(): void {
        this.router.navigate(['apps/task/settings/general/activities/details']);
    }
}
