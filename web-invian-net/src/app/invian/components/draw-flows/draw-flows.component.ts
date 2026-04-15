/* eslint-disable @typescript-eslint/no-explicit-any */
import {
    booleanAttribute,
    Component,
    EventEmitter,
    Input,
    OnChanges,
    OnInit,
    Output,
    SimpleChanges,
} from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { DirectedAcyclicGraph, Node } from '@invian/components/draw-flows/directed-acyclic-graph';
import { Flows } from '@modules/admin/apps/nucleooh_v2/settings/general/flows/flows.model';
import { FlowsService } from '@modules/admin/apps/nucleooh_v2/settings/general/flows/flows.service';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { FromTo } from '@shared/models/simple.model';
import { keyBy } from 'lodash-es';

import { RouterModule } from '@angular/router';
import { InvianFormSelectFieldComponent } from '../form-select-field/form-select-field.component';
import { FieldConfig } from '../form-select-field/form-select-field.models';

/**
 * Represents a flow that is going to be drawn in the visualization.
 * @property flow : Flows - The flow that is going to be drawn.
 * @property id : number - The id of the objeto that contains the flow. Flow id by default.
 * @property [key: string] : any - Any other property that the flow may have.
 */
export interface DrawFlow {
    flow: Flows;
    id: number;
    [key: string]: any;
}

export interface DrawFlowSettings {
    detailsPath?: string;
    deletable: (node: any) => boolean;
}

export interface DrawFlowAdd extends FromTo<DrawFlow[]> {
    newFlow: DrawFlow;
    siblings: DrawFlow[];
}

@Component({
    selector: 'invian-draw-flows',
    templateUrl: './draw-flows.component.html',
    imports: [
        MatIconModule,
        MatSelectModule,
        MatFormFieldModule,
        FormsModule,
        MatTooltipModule,
        TranslateModule,
        ReactiveFormsModule,
        MatMenuModule,
        MatButtonModule,
        InvianFormSelectFieldComponent,
        RouterModule,
    ],
})
export class InvianDrawFlowsComponent implements OnInit, OnChanges {
    /**
     * Stores the values that are going to be displayed.
     * First index is the column, second index is the row.
     */
    protected _visualizationData: Node[][] = [];
    /**
     * Stores the flows that have already been added to the visualization.
     */
    protected alreadyAddedFlows = new Set<number>();
    /**
     * Stores the flows that are going to be displayed in the select field.
     */
    protected flows: Flows[] = [];

    @Input() public data: DrawFlow[] = [];
    @Input({ transform: booleanAttribute }) public disabled = false;
    @Input({ transform: booleanAttribute }) public readOnly = false;
    @Input() public settings?: DrawFlowSettings;

    /**
     * Emits the flow that is going to be added and its parent node.
     */
    @Output() public addChange = new EventEmitter<DrawFlowAdd>();
    /**
     * Emits the flow that is going to be deleted.
     * deletedFlow : DrawFlow - The flow that is going to be deleted.
     * reconnectMap : Record<number, DrawFlow[]> - The map of the nodes that are going to be reconnected.
     * The key is the id of the node that is going to be reconnected, and the value is the list of the nodes that are going to be connected to the node.
     */
    @Output() public deleteChange = new EventEmitter<{
        deletedFlow: DrawFlow;
        reconnectMap: Record<number, DrawFlow[]>;
    }>();

    public directedAcyclicGraph: DirectedAcyclicGraph<DrawFlow | null> = new DirectedAcyclicGraph<DrawFlow>();
    public isBorning = false;

    public fieldConfig: FieldConfig = {
        value: 'id',
        labels: 'name',
        disable: (row) => {
            return this.alreadyAddedFlows.has(row.id);
        },
    };

    get visualizationData(): Node<DrawFlow | null>[][] {
        return this._visualizationData;
    }

    set visualizationData(data: Node<DrawFlow | null>[][] | undefined) {
        if (!data || data.length === 0) {
            this._visualizationData = [[new Node<DrawFlow | null>(0, null)]];
            return;
        }
        this._visualizationData = data || [];
    }

    constructor(private flowService: FlowsService) {}

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['data']?.currentValue) {
            this.directedAcyclicGraph = this.createGraphFromData(changes['data'].currentValue);

            setTimeout(() => {
                this.visualizationData = this.directedAcyclicGraph.toLevelMatrix();
            });
        }
    }

    ngOnInit(): void {
        this.getFlows();
    }

    /**
     * Adds a new node in the next column of the selected node.
     * @param index : number - The index of the column where the new node comes from.
     */
    public addAfter(index: number): void {
        this.visualizationData.splice(index + 1, 0, [new Node<DrawFlow | null>(0, null)]);
        this.isBorning = true;
    }

    /**
     * Adds a new node in the previous column of the selected node.
     * @param index : number - The index of the column where the new node comes from.
     */
    public addBefore(index: number): void {
        this.visualizationData.splice(index, 0, [new Node<DrawFlow | null>(0, null)]);
        this.isBorning = true;
    }

    /**
     * Adds a new node in the same column of the selected node.
     * @param index : number - The index of the column where the new node comes from.
     */
    public addParallel(index: number): void {
        if (!this.visualizationData[index]) {
            this.visualizationData[index] = [];
        }

        this.visualizationData[index].push(new Node<DrawFlow | null>(0, null));
        this.isBorning = true;
    }

    /**
     * Delete a flow from the visualization and the graph
     * @param cell : Node<FlowChartCellValue> - The cell to delete the flow from
     */
    public deleteFlow(cell: Node<DrawFlow | null>, index: number) {
        const reconnectMap = this.directedAcyclicGraph.removeNodeAndReconnect(cell.id);

        this.visualizationData = this.directedAcyclicGraph.toLevelMatrix();
        const reconnectMapToEmit: Record<number, DrawFlow[]> = {};
        Array.from(reconnectMap.entries()).forEach(([key, value]) => {
            reconnectMapToEmit[key] = value.map((node) => node.value);
        });

        this.alreadyAddedFlows.delete(cell.value!.id);

        if (index < this.visualizationData.length - 1) {
            const currentIndexNodes = this.visualizationData[index];
            for (const node of currentIndexNodes) {
                const children = this.directedAcyclicGraph.getChildren(node.id);
                const id = node.id;
                if (!children || !node.value) continue;
                const childrenDrawFlows: DrawFlow[] = children
                    .map((node) => node.value)
                    .filter((f) => f !== null) as DrawFlow[];
                reconnectMapToEmit[id] = childrenDrawFlows;
            }
        }

        this.flows = this.sortFlows(this.flows);

        this.deleteChange.emit({
            deletedFlow: cell.value!,
            reconnectMap: reconnectMapToEmit,
        });
    }

    /**
     * Delete the selector of the flow that is going to be added.
     */
    public deleteRecentlyAddedFlow(): void {
        if (!this.isBorning) return;

        this.isBorning = false;
        this.visualizationData = this.directedAcyclicGraph.toLevelMatrix();
    }

    /**
     * Handle the selection change of a flow selector
     * @param event : MatSelectChange - The event that is triggered when the selection changes.
     * @param index : number - The index of the column where the selection is made.
     */
    public onSelectionChange(event: Flows, index: number) {
        this.isBorning = false;
        const flow = this.flows.find((f) => f.id === event.id);

        if (!flow) return;

        const fromDrawFlows: DrawFlow[] = [];
        const toDrawFlow: DrawFlow[] = [];

        this.alreadyAddedFlows.add(flow.id);

        this.flows = this.sortFlows(this.flows);

        const newNode = new Node<DrawFlow | null>(flow.id, { flow, id: flow.id });
        this.directedAcyclicGraph.addNode(newNode);

        // Disconnect the previous nodes from the next nodes
        if (index < this.visualizationData.length - 1 && index > 0) {
            const nextNodes = this.visualizationData[index + 1];
            const previousNodes = this.visualizationData[index - 1];
            for (const pnode of previousNodes) {
                for (const cnode of nextNodes) {
                    this.directedAcyclicGraph.removeEdge(pnode.id, cnode.id);
                }
            }
        }

        // Connect the new node to the next nodes
        if (index < this.visualizationData.length - 1) {
            const nextNodes = this.visualizationData[index + 1];
            for (const node of nextNodes) {
                this.directedAcyclicGraph.addEdge(newNode.id, node);
                toDrawFlow.push(node.value!);
            }
        }

        // Connect previous nodes to the new node
        if (index > 0) {
            const previousNodes = this.visualizationData[index - 1];
            for (const node of previousNodes) {
                this.directedAcyclicGraph.addEdge(node.id, newNode);
                fromDrawFlows.push(node.value!);
            }
        }

        this.addChange.emit({
            from: fromDrawFlows,
            to: toDrawFlow,
            newFlow: { flow, id: flow.id },
            siblings: this.visualizationData[index].map((node) => node.value!).filter((f) => f !== null),
        });

        this.visualizationData = this.directedAcyclicGraph.toLevelMatrix();
    }

    /**
     * Create a directed acyclic graph from the data.
     *
     * @param data - The data to create the graph from.
     * @returns The directed acyclic graph.
     */
    private createGraphFromData(data: DrawFlow[]): DirectedAcyclicGraph<DrawFlow | null> {
        if (!data || data.length === 0) {
            return new DirectedAcyclicGraph<DrawFlow>();
        }
        const graph = new DirectedAcyclicGraph<DrawFlow | null>();
        const keyById = keyBy(data, 'id');

        data.forEach((node) => {
            const drawFlow: DrawFlow = {
                id: node.flow.id,
                flow: node.flow,
            };

            const newNode = new Node<DrawFlow | null>(node.flow.id, drawFlow);

            graph.addNode(newNode);

            this.alreadyAddedFlows.add(node.flow.id);
        });

        this.flows = this.sortFlows(this.flows);

        data.forEach((node) => {
            const nodeId = node.flow.id;
            const childNode = graph.getNodeValue(nodeId);

            const dependencies = node['dependencies']
                .map((dependencyId: number) => {
                    if (!keyById[dependencyId]) return undefined;
                    return keyById[dependencyId].flow.id;
                })
                .filter((id: number | undefined) => id !== undefined);

            dependencies.forEach((parentId: number) => {
                graph.addEdge(parentId, childNode!);
            });
        });

        return graph;
    }

    /**
     * Get the flows from the server.
     */
    private getFlows() {
        this.flowService
            .getAll({
                paginate: false,
                sort: {
                    name: SortDirection.ASC,
                },
            })
            .subscribe((response) => {
                this.flows = response.data;
                this.flows = this.sortFlows(this.flows);
            });
    }

    private sortFlows(flows: Flows[]): Flows[] {
        return flows.sort((a, b) => {
            const inSetA = this.alreadyAddedFlows.has(a.id);
            const inSetB = this.alreadyAddedFlows.has(b.id);
            if (inSetA && !inSetB) {
                return 1;
            }
            if (!inSetA && inSetB) {
                return -1;
            }
            return 0;
        });
    }
}
