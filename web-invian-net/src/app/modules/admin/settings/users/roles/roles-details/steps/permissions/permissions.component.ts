import { NestedTreeControl } from '@angular/cdk/tree';
import { NgClass } from '@angular/common';
import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatTreeModule, MatTreeNestedDataSource } from '@angular/material/tree';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { RoleNavigatonRequest, RolesNavigation } from '@modules/admin/settings/users/roles/role.model';
import {
    NavigationNode,
    PERMISSIONS_TYPES,
    PERMISSIONS_TYPES_METHODS,
} from '@modules/admin/settings/users/roles/roles-details/steps/permissions/permissions.model';
import { RolesService } from '@modules/admin/settings/users/roles/roles.service';
import { TranslateModule } from '@ngx-translate/core';
import { chain } from 'lodash';
import { cloneDeep, concat, difference, get, without } from 'lodash-es';

@Component({
    selector: 'roles-permissions',
    templateUrl: './permissions.component.html',
    imports: [
        NgClass,
        ReactiveFormsModule,
        MatButtonModule,
        MatProgressSpinnerModule,
        MatFormFieldModule,
        MatInputModule,
        MatTabsModule,
        MatSelectModule,
        MatIconModule,
        MatDialogModule,
        MatTooltipModule,
        MatTreeModule,
        TranslateModule,
    ],
})
export class PermissionsComponent implements OnChanges {
    @Input() roleId?: number;
    @Input() locked?: boolean;

    public treeControl = new NestedTreeControl<NavigationNode>((node) => node.children);
    public dataSource = new MatTreeNestedDataSource<NavigationNode>();
    public permissions: typeof PERMISSIONS_TYPES = PERMISSIONS_TYPES;

    /**
     * Constructor
     */
    constructor(
        private invianMessages: InvianMessagesService,
        private rolesService: RolesService
    ) {}

    ngOnChanges(changes: SimpleChanges): void {
        if ('roleId' in changes && this.roleId) {
            this.getNavigations();
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getNavigations(): void {
        const params = {
            roles_id: this.roleId,
        };
        this.rolesService.getNavigation(params).subscribe({
            next: (response) => {
                this.dataSource.data = this.navigationFormatter(response.data);
            },
        });
    }

    /**
     * Nest navigation by parentId
     * @param items type CustomNavigation[]
     * @param parentId type number or null
     * @returns type NavigationNode[]
     */
    private navigationFormatter(items: RolesNavigation[], parentId: number | null = null): NavigationNode[] {
        return chain(items)
            .sortBy('position')
            .sortBy('parent_id')
            .forEach((item) => this.addPermissionsTypes(item as NavigationNode))
            .filter((item) => item.parent_id === parentId)
            .map((item) => ({
                ...item,
                children: this.navigationFormatter(items, item.id),
            }))
            .value() as NavigationNode[];
    }
    /**
     * Add type of permissions
     * @param data type NavigationNode
     */
    private addPermissionsTypes(data: NavigationNode): void {
        const selectedActions: string[] = get(data, 'role_navigation.selected_actions', []);
        const permissionsTypes: PERMISSIONS_TYPES[] = [];

        // enter if contains read method
        if (PERMISSIONS_TYPES_METHODS.reader.every((action: string) => selectedActions.includes(action))) {
            permissionsTypes.push(PERMISSIONS_TYPES.reader);
        }

        // enter if it contains any typing method
        if (PERMISSIONS_TYPES_METHODS.editor.some((action: string) => selectedActions.includes(action))) {
            permissionsTypes.push(PERMISSIONS_TYPES.editor);
        }

        data.permissionsTypes = permissionsTypes;
    }

    private addNavigationRole(data: NavigationNode, type: PERMISSIONS_TYPES): void {
        let newValues = PERMISSIONS_TYPES_METHODS[type].filter((value) => data.allowed_actions.includes(value));
        const permissionsTypes = [type];

        if (type === PERMISSIONS_TYPES.editor) {
            const readerValues = PERMISSIONS_TYPES_METHODS.reader.filter((value) =>
                data.allowed_actions.includes(value)
            );

            newValues = [...newValues, ...readerValues];
            permissionsTypes.push(PERMISSIONS_TYPES.reader);
        }

        data.loading = true;

        const params: RoleNavigatonRequest = {
            roles_id: this.roleId!,
            navigations_id: data.id,
            selected_actions: newValues,
        };

        this.rolesService.addNavigations(params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                data.role_navigation = {
                    id: response.data.id,
                    selected_actions: newValues,
                };
                data.permissionsTypes = permissionsTypes;
                data.loading = false;
            },
            error: () => {
                data.loading = false;
            },
        });
    }

    private updateNavigationRole(data: NavigationNode, type: PERMISSIONS_TYPES): void {
        let selectedActions: string[];
        let permissionsTypes = cloneDeep(data.permissionsTypes);

        if (permissionsTypes.includes(type)) {
            permissionsTypes = without(permissionsTypes, type);
            selectedActions = difference(data.role_navigation!.selected_actions, PERMISSIONS_TYPES_METHODS[type]);

            if (type === PERMISSIONS_TYPES.reader && permissionsTypes.includes(PERMISSIONS_TYPES.editor)) {
                permissionsTypes = without(permissionsTypes, PERMISSIONS_TYPES.editor);
                selectedActions = difference(selectedActions, PERMISSIONS_TYPES_METHODS.editor);
            }
        } else {
            permissionsTypes.push(type);
            selectedActions = concat(data.role_navigation!.selected_actions, PERMISSIONS_TYPES_METHODS[type]);
            console.log(selectedActions);

            if (type === PERMISSIONS_TYPES.editor && !permissionsTypes.includes(PERMISSIONS_TYPES.reader)) {
                permissionsTypes.push(PERMISSIONS_TYPES.reader);
                selectedActions = concat(selectedActions, PERMISSIONS_TYPES_METHODS.reader);
            }
        }

        selectedActions = selectedActions.filter((current) => data.allowed_actions.includes(current));

        data.loading = true;

        if (selectedActions.length > 0) {
            this.updateNavigations(data, selectedActions, permissionsTypes);
        } else {
            this.deleteRoleNavigation(data);
        }
    }

    private updateNavigations(
        data: NavigationNode,
        selectedActions: string[],
        permissionsTypes: PERMISSIONS_TYPES[]
    ): void {
        const params = {
            selected_actions: selectedActions,
        };

        this.rolesService.updateNavigations(data.role_navigation!.id, params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                data.role_navigation!.selected_actions = selectedActions;
                data.permissionsTypes = permissionsTypes;
                data.loading = false;
            },
            error: () => {
                data.loading = false;
            },
        });
    }

    private deleteRoleNavigation(data: NavigationNode): void {
        this.rolesService.deleteRoleNavigation(data.role_navigation!.id).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                data.role_navigation = null;
                data.permissionsTypes = [];
                data.loading = false;
            },
            error: () => {
                data.loading = false;
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public hasChild = (_: number, node: NavigationNode) => !!node.children && node.children.length > 0;

    public onManageRoleNavigation(data: NavigationNode, type: PERMISSIONS_TYPES): void {
        if (data.loading || this.locked) return;

        if (data.type !== 'item') {
            console.warn('Navigation is not an item');
        }

        if (!data.role_navigation) {
            this.addNavigationRole(data, type);
        } else {
            this.updateNavigationRole(data, type);
        }
    }
}
