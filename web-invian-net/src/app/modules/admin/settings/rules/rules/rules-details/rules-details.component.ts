import { Component, OnDestroy, OnInit } from '@angular/core';
import { MatTabChangeEvent, MatTabsModule } from '@angular/material/tabs';
import { ActivatedRoute } from '@angular/router';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { ActionsComponent } from '@modules/admin/settings/rules/rules/rules-details/actions/actions.component';
import { BasicInformationComponent } from '@modules/admin/settings/rules/rules/rules-details/basic-information/basic-information.component';
import { ConditionsComponent } from '@modules/admin/settings/rules/rules/rules-details/conditions/conditions.component';
import { Rule } from '@modules/admin/settings/rules/rules/rules.model';
import { RulesService } from '@modules/admin/settings/rules/rules/rules.service';
import { TranslateModule } from '@ngx-translate/core';

@Component({
    selector: 'app-rules-details',
    templateUrl: './rules-details.component.html',
    imports: [
        MatTabsModule,
        TranslateModule,
        InvianHeaderDetailsComponent,
        BasicInformationComponent,
        ConditionsComponent,
        ActionsComponent,
    ],
})
export class RulesDetailsComponent implements OnInit, OnDestroy {
    public rule: Rule | null = null;
    public id: number | null = null;
    public selectedTab = 0;

    public resultLengths: Record<string, number> = {
        conditions: 0,
        actions: 0,
    };

    /**
     * Constructor
     */
    constructor(
        private activateRoute: ActivatedRoute,
        private rulesService: RulesService
    ) {}

    ngOnInit(): void {
        this.activateRoute.params.subscribe((params) => {
            if (params['id']) {
                this.rulesService.clear();
                this.id = parseInt(params['id']);
                this.getRule(this.id);
            }
        });
    }

    ngOnDestroy(): void {
        this.rulesService.clear();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getRule(id: number) {
        this.rulesService.get(id).subscribe((response) => {
            this.rule = response.data;
        });
    }

    public onRuleCreated(rule: Rule) {
        this.selectedTab = 1;
        this.rule = rule;
    }

    public onTabChanged(event: MatTabChangeEvent) {
        this.selectedTab = event.index;
    }
}
