import { LowerCasePipe } from '@angular/common';
import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterLink } from '@angular/router';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { LicencesDialogComponent } from '@modules/admin/apps/smart_player/settings/layouts/layouts-list/licences-dialog/licences-dialog.component';
import { Layout } from '@modules/admin/apps/smart_player/settings/layouts/layouts.model';
import { LayoutsService } from '@modules/admin/apps/smart_player/settings/layouts/layouts.service';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceParams, SortDirection } from '@shared/models/query-params';
import { cloneDeep, set } from 'lodash-es';

@Component({
    selector: 'app-layouts-list',
    templateUrl: './layouts-list.component.html',
    imports: [
        LowerCasePipe,
        RouterLink,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatProgressSpinnerModule,
        MatMenuModule,
        TranslateModule,
        InvianBreadCrumbComponent,
        InvianSearchOptionComponent,
        InvianTableComponent,
        InvianMediaFilesComponent,
        InvianNumbersPipe,
    ],
})
export class LayoutsListComponent {
    public resultsLength = 0;
    public rowsBeingDeleted: Set<number> = new Set<number>();

    public columns: Columns[] = [
        {
            header: { key: 'art.path', label: 'art.label' },
            cell: 'art.path',
            type: 'template',
            sortable: false,
            hide: { label: 'art.label', visible: true },
        },
        {
            header: { key: 'art.media_id', label: 'code.label' },
            cell: 'art.media_id',
            type: 'text',
            sortable: true,
            hide: { label: 'code.label', visible: true },
        },
        {
            header: { key: 'art.name', label: 'name.label' },
            cell: 'art.name',
            type: 'text',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'size', label: 'size.label' },
            cell: 'size',
            type: 'template',
            sortable: true,
            hide: { label: 'size.label', visible: true },
        },
        {
            header: { key: 'align', label: 'position.label' },
            cell: 'align',
            type: 'template',
            sortable: true,
            hide: { label: 'position.label', visible: true },
        },
        {
            header: { key: 'licences', label: 'licences.label' },
            cell: 'licences',
            type: 'text',
            sortable: true,
            hide: { label: 'licences.label', visible: true },
        },
        {
            header: { key: 'created_at', label: 'created_date.label' },
            cell: 'created_at',
            type: 'date',
            sortable: true,
            hide: { label: 'created_date.label', visible: true },
        },
        {
            header: { key: 'options', label: '' },
            cell: 'id',
            type: 'template',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];

    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };

    public serviceParams: ServiceParams = {
        route: 'smart_player/layouts',
        params: {
            contains: { fields: ['art.name'] },
            sort: { created_at: SortDirection.DESC },
        },
    };

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private layoutsService: LayoutsService,
        private invianConfirmation: InvianConfirmationService,
        private invianMessages: InvianMessagesService,
        private matDialog: MatDialog
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private onDeleteRow(id: number): void {
        this.layoutsService.delete(id).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.serviceParams = cloneDeep(this.serviceParams);
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSearch(value: string | null): void {
        this.serviceParams = cloneDeep(set(this.serviceParams, 'params.contains.text', value));
    }

    public getSort(value: Sort): void {
        this.sort = value;
    }

    public onSelectRow(data: Layout): void {
        this.router.navigate(['apps/smart_player/settings/layouts/details', data.id]);
    }

    public openDialogToViewLicences(data: Layout): void {
        this.matDialog.open(LicencesDialogComponent, {
            width: '100%',
            maxWidth: '700px',
            autoFocus: false,
            data: {
                title: data.art.name,
                layoutId: data.id,
            },
        });
    }

    public openDialogToDelete(id: number): void {
        this.rowsBeingDeleted.add(id);

        this.invianConfirmation
            .delete()
            .afterClosed()
            .subscribe((response) => {
                if (response === 'confirmed') {
                    this.onDeleteRow(id);
                }

                this.rowsBeingDeleted.delete(id);
            });
    }
}
