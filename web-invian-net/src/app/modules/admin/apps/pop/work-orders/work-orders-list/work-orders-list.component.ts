import { LowerCasePipe } from '@angular/common';
import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTabChangeEvent, MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { WorkOrdersGroupedListComponent } from '@modules/admin/apps/pop/work-orders/work-orders-list/work-orders-grouped-list/work-orders-grouped-list.component';
import { WorkOrdersSimpleListComponent } from '@modules/admin/apps/pop/work-orders/work-orders-list/work-orders-simple-list/work-orders-simple-list.component';
import { TranslateModule } from '@ngx-translate/core';

@Component({
    selector: 'app-work-orders-list',
    templateUrl: 'work-orders-list.component.html',
    imports: [
        LowerCasePipe,
        MatButtonModule,
        MatIconModule,
        MatTabsModule,
        MatTooltipModule,
        TranslateModule,
        InvianBreadCrumbComponent,
        InvianSearchOptionComponent,
        InvianNumbersPipe,
        WorkOrdersSimpleListComponent,
        WorkOrdersGroupedListComponent,
    ],
})
export class PopWorkOrdersListComponent {
    public selectedTab = 0;
    public inputSearch: string | null = null;

    public resultsData = {
        simple: 0,
        grouped: 0,
    };

    public searchValueTab = {
        simple: null as string | null,
        grouped: null as string | null,
    };

    /**
     * Constructor
     */
    constructor(private router: Router) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Search a value
     * @param value : string | null
     */
    public getSearch(value: string | null): void {
        this.inputSearch = value;
        switch (this.selectedTab) {
            case 0:
                this.searchValueTab.simple = value;
                break;
            case 1:
                this.searchValueTab.grouped = value;
                break;
        }
    }

    public onTabChange(event: MatTabChangeEvent): void {
        this.selectedTab = event.index;
        switch (event.index) {
            case 0:
                this.inputSearch = this.searchValueTab.simple;
                break;
            case 1:
                this.inputSearch = this.searchValueTab.grouped;
                break;
        }
    }

    public addItem(): void {
        this.router.navigate(['apps/pop/work-orders/creation']);
    }
}
