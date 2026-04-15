import { NgClass } from '@angular/common';
import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { DrawFlow } from '@invian/components/draw-flows/draw-flows.component';
import { InvianTooltipDirective } from '@invian/directives/tooltip/tooltip.directive';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { ProcessStatus } from '@invian/services/uploading-list/uploading-list.model';

/**
 * DrawFlowThumbail interface
 * @extends DrawFlow
 * @property {number[]} dependencies : Dependencies of the flow, each number must be and id of another DrawFlowThumbail
 * @property {ProcessStatus} status : Status of the flow. By default is ProcessStatus.APPROVED
 * @property {number} index : Index of the flow. Only used to show a number if ProcessStatus.PENDING
 */
export interface DrawFlowThumbail extends DrawFlow {
    dependencies: number[];
    status?: ProcessStatus;
    index?: number;
}

@Component({
    selector: 'invian-draw-flow-thumbnail',
    templateUrl: './draw-flow-thumbnail.component.html',
    imports: [NgClass, MatTooltipModule, MatIconModule, InvianTooltipDirective, InvianNumbersPipe],
})
export class InvianDrawFlowThumbnailComponent implements OnChanges {
    @Input() variant: 'lineal' | 'multiple' = 'lineal';
    @Input() data: DrawFlowThumbail[] = [];

    public visualizationData: DrawFlowThumbail[][] = [];
    public maxFlows = 5;
    public leftIndicator = 0;
    public rightIndicator = 0;
    public leftIndicatorStatus: ProcessStatus | null = null;
    public rightIndicatorStatus: ProcessStatus | null = null;

    // Estadísticas para el tooltip del indicador izquierdo
    public leftIndicatorStats = {
        approved: 0,
        observed: 0,
        pending: 0,
        rejected: 0,
    };

    // Estadísticas para el tooltip del indicador derecho
    public rightIndicatorStats = {
        approved: 0,
        observed: 0,
        pending: 0,
        rejected: 0,
    };

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['data']?.currentValue) {
            if (this.variant === 'lineal') {
                this.calculateLinealVisualization();
                return;
            }
            this.visualizationData = this.createGraphFromData(changes['data'].currentValue);
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private calculateLinealVisualization(): void {
        const totalFlows = this.data.length;
        // Reiniciar indicadores
        this.leftIndicator = 0;
        this.rightIndicator = 0;
        this.leftIndicatorStatus = null;
        this.rightIndicatorStatus = null;
        this.leftIndicatorStats = {
            approved: 0,
            observed: 0,
            pending: 0,
            rejected: 0,
        };
        this.rightIndicatorStats = {
            approved: 0,
            observed: 0,
            pending: 0,
            rejected: 0,
        };

        // Si hay 5 o menos flujos, mostrar todos sin indicadores
        if (totalFlows <= this.maxFlows) {
            this.visualizationData = this.data.map((flow, index) => [
                {
                    ...flow,
                    index: index + 1,
                },
            ]);
            return;
        }

        // Si hay más de 5 flujos, aplicar lógica de indicadores
        // Buscar el primer flujo "pending" donde todos los siguientes también son "pending"
        let firstPendingIndex = -1;
        for (let i = 0; i < this.data.length; i++) {
            if (this.data[i].status === 'pending') {
                const allFollowingArePending = this.data.slice(i + 1).every((flow) => flow.status === 'pending');
                if (allFollowingArePending) {
                    firstPendingIndex = i;
                    break;
                }
            }
        }

        // Si no hay ningún pending, usar el último flujo como referencia
        const referenceIndex = firstPendingIndex !== -1 ? firstPendingIndex : totalFlows - 1;

        // Determinar qué indicadores aplicar
        const needsLeftIndicator = referenceIndex >= 4;
        const needsRightIndicator = referenceIndex < totalFlows - 1;

        let flowsToShow: DrawFlowThumbail[] = [];
        let startIndex = 0;

        if (needsLeftIndicator && needsRightIndicator) {
            // Caso: [indicador izq] + 3 flujos + [indicador der]
            const middleFlowsCount = 3;
            startIndex = Math.max(0, referenceIndex - middleFlowsCount + 1);

            // Asegurar que el último flujo visible sea el pending
            if (startIndex + middleFlowsCount - 1 < referenceIndex) {
                startIndex = referenceIndex - middleFlowsCount + 1;
            }

            flowsToShow = this.data.slice(startIndex, startIndex + middleFlowsCount);

            this.leftIndicator = startIndex;
            this.rightIndicator = totalFlows - (startIndex + middleFlowsCount);

            // Calcular estadísticas de ambos indicadores
            this.calculateLeftIndicatorStats(0, startIndex);
            this.calculateRightIndicatorStats(startIndex + middleFlowsCount, totalFlows);

            // El estado del indicador izquierdo es basado en todos los flujos anteriores
            this.leftIndicatorStatus = this.calculateUnifiedStatus(0, startIndex);
            // El estado del indicador derecho es basado en todos los flujos posteriores
            this.rightIndicatorStatus = this.calculateUnifiedStatus(startIndex + middleFlowsCount, totalFlows);
        } else if (needsLeftIndicator) {
            // Caso: [indicador izq] + 4 flujos
            const flowsCount = 4;
            startIndex = totalFlows - flowsCount;
            flowsToShow = this.data.slice(startIndex);

            this.leftIndicator = startIndex;
            this.rightIndicator = 0;

            // Calcular estadísticas del indicador izquierdo
            this.calculateLeftIndicatorStats(0, startIndex);

            // El estado del indicador izquierdo es basado en todos los flujos anteriores
            this.leftIndicatorStatus = this.calculateUnifiedStatus(0, startIndex);
        } else if (needsRightIndicator) {
            // Caso: 4 flujos + [indicador der]
            const flowsCount = 4;
            startIndex = 0;

            if (referenceIndex < flowsCount) {
                flowsToShow = this.data.slice(0, referenceIndex + 1);
                if (flowsToShow.length < flowsCount && totalFlows > flowsCount) {
                    flowsToShow = this.data.slice(0, flowsCount);
                }
            } else {
                flowsToShow = this.data.slice(0, referenceIndex + 1);
            }

            this.leftIndicator = 0;
            this.rightIndicator = totalFlows - flowsToShow.length;

            // Calcular estadísticas del indicador derecho
            this.calculateRightIndicatorStats(flowsToShow.length, totalFlows);
            // El estado del indicador derecho es basado en todos los flujos posteriores
            this.rightIndicatorStatus = this.calculateUnifiedStatus(flowsToShow.length, totalFlows);
        } else {
            flowsToShow = this.data.slice(0, this.maxFlows);
        }

        // Flujos a mostrar con su índice original
        this.visualizationData = flowsToShow.map((flow, localIndex) => [
            {
                ...flow,
                index: startIndex + localIndex + 1,
            },
        ]);
    }

    private calculateLeftIndicatorStats(startIndex: number, endIndex: number): void {
        // Obtener los flujos ocultos a la izquierda
        const hiddenFlows = this.data.slice(startIndex, endIndex);

        this.leftIndicatorStats = {
            approved: hiddenFlows.filter((flow) => !flow.status || flow.status === 'approved').length,
            observed: hiddenFlows.filter((flow) => flow.status === 'observed').length,
            pending: hiddenFlows.filter((flow) => flow.status === 'pending').length,
            rejected: hiddenFlows.filter((flow) => flow.status === 'rejected').length,
        };
    }

    private calculateRightIndicatorStats(startIndex: number, endIndex: number): void {
        // Obtener los flujos ocultos a la derecha
        const hiddenFlows = this.data.slice(startIndex, endIndex);

        this.rightIndicatorStats = {
            approved: hiddenFlows.filter((flow) => !flow.status || flow.status === 'approved').length,
            observed: hiddenFlows.filter((flow) => flow.status === 'observed').length,
            pending: hiddenFlows.filter((flow) => flow.status === 'pending').length,
            rejected: hiddenFlows.filter((flow) => flow.status === 'rejected').length,
        };
    }

    /**
     * Calcula el estado unificado de un rango de flujos
     * Retorna el estado solo si todos los flujos tienen el mismo estado
     * Si hay estados diferentes, retorna null
     */
    private calculateUnifiedStatus(startIndex: number, endIndex: number): ProcessStatus | null {
        if (startIndex >= endIndex || endIndex > this.data.length) {
            return null;
        }

        const hiddenFlows = this.data.slice(startIndex, endIndex);

        if (hiddenFlows.length === 0) {
            return null;
        }

        // Normalizar: undefined o sin status se considera 'approved'
        const normalizedStatuses = hiddenFlows.map((flow) => flow.status || 'approved');

        // Verificar si todos los estados son iguales
        const firstStatus = normalizedStatuses[0];
        const allSame = normalizedStatuses.every((status) => status === firstStatus);

        return allSame ? (firstStatus as ProcessStatus) : null;
    }

    private createGraphFromData(data: DrawFlowThumbail[]): DrawFlowThumbail[][] {
        const adjacencyList = new Map<number, DrawFlowThumbail[]>();
        const root: DrawFlowThumbail[] = [];
        let counter = 1;
        data.forEach((flow) => {
            const dependencies = flow.dependencies || [];
            if (dependencies.length === 0) {
                root.push({
                    ...flow,
                    index: counter,
                });
                counter++;
                return;
            }
            dependencies.forEach((dependency) => {
                if (!adjacencyList.has(dependency)) {
                    adjacencyList.set(dependency, []);
                }
                adjacencyList.get(dependency)?.push(flow);
            });
        });

        // There is not root, thus there is no graph.
        // This is an error, API should not return an dependency that is not in the list.
        if (root.length === 0) {
            return [];
        }

        const result: DrawFlowThumbail[][] = [];

        result.push(root);

        while (adjacencyList.size > 0) {
            const key = result[result.length - 1][0].id;
            const nextLevel: DrawFlowThumbail[] = adjacencyList.get(key) || [];

            adjacencyList.delete(key);

            if (nextLevel.length === 0) break;
            const nextLevelIndexed = nextLevel.map((flow, index) => ({ ...flow, index: counter + index }));
            result.push(nextLevelIndexed);
            counter += nextLevelIndexed.length;
            for (let i = 1; i < nextLevel.length; i++) {
                adjacencyList.delete(nextLevel[i].id);
            }
        }

        return result;
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getIndicatorLineColor(status?: ProcessStatus | null): string {
        switch (status) {
            case 'pending':
                return 'text-gray-600';
            case 'rejected':
                return 'text-error-600';
            case 'observed':
                return 'text-warning-600';
            case 'approved':
                return 'text-success-600';
            default:
                return 'text-success-600';
        }
    }

    public getIndicatorStatus(status?: ProcessStatus | null): string {
        switch (status) {
            case 'pending':
                return 'border-gray-400 bg-gray-200 text-gray-600 dark:bg-default dark:text-on-primary';
            case 'rejected':
                return 'bg-error-100 ring-1 ring-error-500 text-gray-600 dark:bg-default dark:text-on-primary';
            case 'observed':
                return 'bg-warning-100 ring-1 ring-warning-500 text-gray-600 dark:bg-default dark:text-on-primary';
            case 'approved':
                return 'bg-success-100 ring-1 ring-success-500 text-gray-600 dark:bg-default dark:text-on-primary';
            default:
                return 'border-gray-400 bg-gray-200 text-gray-600 dark:bg-default dark:text-on-primary';
        }
    }

    public getIndicatorBgColor(status?: ProcessStatus | null): string {
        switch (status) {
            case 'pending':
                return 'bg-gray-300 shadow-lg shadow-gray-500/50';
            case 'rejected':
                return 'bg-error-500 shadow-lg shadow-error-500/50';
            case 'observed':
                return 'bg-warning-500 shadow-lg shadow-warning-500/50';
            case 'approved':
                return 'bg-success-500 shadow-lg shadow-success-500/50';
            default:
                return 'bg-white';
        }
    }

    public getIndicatorStatsArray(stats: {
        approved: number;
        observed: number;
        pending: number;
        rejected: number;
    }): { label: string; count: number; colorClass: string }[] {
        return [
            {
                label: 'Aprobados',
                count: stats.approved,
                colorClass: this.getIndicatorBgColor('approved' as ProcessStatus),
            },
            {
                label: 'Observados',
                count: stats.observed,
                colorClass: this.getIndicatorBgColor('observed' as ProcessStatus),
            },
            {
                label: 'Rechazados',
                count: stats.rejected,
                colorClass: this.getIndicatorBgColor('rejected' as ProcessStatus),
            },
            {
                label: 'Pendientes',
                count: stats.pending,
                colorClass: this.getIndicatorBgColor('pending' as ProcessStatus),
            },
        ].filter((item) => item.count > 0);
    }
}
