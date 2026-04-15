import { Component, input, OnChanges, OnInit, output, SimpleChanges } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { Router } from '@angular/router';
import { FuseAlertComponent } from '@fuse/components/alert';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { RuleActionCondition } from '@modules/admin/settings/rules/rules/rules-details/actions/rule-action.model';
import { Rule, RuleCreate } from '@modules/admin/settings/rules/rules/rules.model';
import { RulesService } from '@modules/admin/settings/rules/rules/rules.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { trimForm } from '@shared/functions/trimForm';
import { SortDirection } from '@shared/models/query-params';
import { cloneDeep, get, set } from 'lodash-es';

interface RuleDescriptionAction {
    label: string;
    conditions: string;
}

@Component({
    selector: 'rules-basic-information',
    templateUrl: './basic-information.component.html',
    imports: [
        MatButtonModule,
        MatProgressSpinnerModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        MatSlideToggleModule,
        TranslateModule,
        InvianFormSelectFieldComponent,
        FuseAlertComponent,
    ],
})
export class BasicInformationComponent implements OnInit, OnChanges {
    public rule = input<Rule | null>();

    public ruleDescription: RuleDescriptionAction[] = [];

    public serviceTypeSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: 'description',
        },
        serviceParams: {
            route: 'operational/activities',
            params: {
                fields: [],
                sort: { name: SortDirection.ASC },
            },
        },
    };

    public formGroup: FormGroup<{
        name: FormControl<string | null>;
        description: FormControl<string | null>;
        activities_id: FormControl<number | null>;
        enabled: FormControl<boolean>;
    }>;

    public ruleCreated = output<Rule>();

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private translateService: TranslateService,
        private rulesService: RulesService
    ) {
        this.formGroup = new FormGroup({
            name: new FormControl<string | null>(null, [Validators.required]),
            description: new FormControl<string | null>(null, [Validators.maxLength(250)]),
            activities_id: new FormControl<number | null>(null, [Validators.required]),
            enabled: new FormControl<boolean>(true, { nonNullable: true }),
        });
    }

    ngOnInit(): void {
        this.serviceTypeSelectorConfig = cloneDeep(
            set(
                this.serviceTypeSelectorConfig,
                'fieldConfig.labels',
                `translation.name.${this.translateService.currentLang}`
            )
        );

        this.serviceTypeSelectorConfig = cloneDeep(
            set(
                this.serviceTypeSelectorConfig,
                'fieldConfig.captions',
                `translation.description.${this.translateService.currentLang}`
            )
        );

        this.rulesService.actionGroupConditions.subscribe((conditions) => {
            if (conditions) {
                this.ruleDescription = Object.values(conditions).map((conditions) => {
                    const formatter = new Intl.ListFormat('es', { style: 'long', type: 'conjunction' });
                    const actionConditions = Object.values(conditions).flat();
                    const label =
                        get(
                            actionConditions[0],
                            `rule_action_group.rule_action.action.translation.name.${this.translateService.currentLang}`
                        ) ?? '';

                    const array = actionConditions.map((c) => {
                        return this.getTranslations(c);
                    });

                    return {
                        label,
                        conditions: formatter.format(array),
                    };
                });
            }
        });
    }

    ngOnChanges(changes: SimpleChanges): void {
        if ('rule' in changes && !changes['rule'].firstChange) {
            this.formGroup.patchValue({
                name: this.rule()!.name,
                description: this.rule()!.description,
                activities_id: this.rule()!.activity.id,
                enabled: this.rule()!.enabled,
            });

            if (this.rule()!.activity.id) {
                this.formGroup.controls['activities_id'].disable();
            }
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getTranslations(condition: Partial<RuleActionCondition>): string {
        const conditionName =
            get(condition, `rule_condition.condition.translation.name.${this.translateService.currentLang}`) ?? '';
        const is = this.translateService.instant('is.label');
        const value = condition.fullValue;

        return `${conditionName} ${is} ${value}`;
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public cancel(): void {
        if (this.rule()) {
            this.formGroup.patchValue(this.rule()!);
        } else {
            this.formGroup.reset();
            this.router.navigate(['settings/rules/rules']);
        }
    }

    public submit(): void {
        if (this.formGroup.invalid) {
            return;
        }
        this.formGroup.disable();
        const value: RuleCreate = trimForm(this.formGroup).value as RuleCreate;

        if (!this.rule()) {
            this.rulesService.create(value).subscribe({
                next: (response) => {
                    this.ruleCreated.emit(response.data);
                    this.formGroup.enable();
                },
                error: () => {
                    this.formGroup.enable();
                },
            });
            return;
        }

        this.rulesService.update(this.rule()!.id, value).subscribe({
            next: (response) => {
                this.ruleCreated.emit(response.data);
                this.formGroup.enable();
            },
            error: () => {
                this.formGroup.enable();
            },
        });
    }
}
