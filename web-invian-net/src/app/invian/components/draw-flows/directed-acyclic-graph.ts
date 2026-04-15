/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-explicit-any */
export class DAGHasCycleError extends Error {
    public options: {
        parentId: number;
        childId: number;
    };

    constructor(
        message: string,
        options: {
            parentId: number;
            childId: number;
        }
    ) {
        super(message);
        this.name = 'DAGHasCycleError';
        this.options = options;
    }
}

export class DAGParentNotFoundError extends Error {
    public options: {
        parentId: number;
    };

    constructor(
        message: string,
        options: {
            parentId: number;
        }
    ) {
        super(message);
        this.name = 'DAGParentNotFoundError';
        this.options = options;
    }
}

export class Node<T = any> {
    private _id: number;
    private _value: T;

    constructor(id: number, value: T) {
        this._id = id;
        this._value = value;
    }

    public get value(): T {
        return this._value;
    }

    public set value(value: T) {
        this._value = value;
    }

    public get id(): number {
        return this._id;
    }

    public set id(id: number) {
        this._id = id;
    }
}

export class DirectedAcyclicGraph<T> {
    private adjacencyList = new Map<number, { value: Node<T>; children: Node<T>[] }>();

    constructor(public initialValue?: Map<number, { value: Node<T>; children: Node<T>[] }>) {
        this.adjacencyList = initialValue ?? new Map();
    }

    /**
     * Add a node to the graph. If the node already exists, it will not be overwritten.
     * @param id - The unique identifier for the node.
     * @param value - The value associated with the node.
     */
    addNode(value: Node<T>): void {
        if (!this.adjacencyList.has(value.id)) {
            this.adjacencyList.set(value.id, { value, children: [] });
        }
    }

    /**
     * Add a node to the graph. If the node already exists, it will be overwritten.
     * @param id - The unique identifier for the node.
     * @param value - The value associated with the node.
     */
    setNode(id: number, value: Node<T>): void {
        this.adjacencyList.set(id, { value, children: this.adjacencyList.get(id)?.children ?? [] });
    }

    /**
     * Remove a node from the graph.
     * @param id - The unique identifier for the node.
     */
    removeNode(id: number): void {
        this.adjacencyList.delete(id);
        this.adjacencyList.forEach((node) => {
            node.children = node.children.filter((child) => child.id !== id);
        });
    }

    /**
     * Remove a node from the graph and reconnect its parent(s) to its child(ren).
     * @param id - The unique identifier for the node to be removed.
     */
    removeNodeAndReconnect(id: number): Map<number, Node[]> {
        const nodeToRemove = this.adjacencyList.get(id);

        if (!nodeToRemove) {
            return new Map(); // If the node doesn't exist, exit the function.
        }
        const removedMap = new Map<number, Node[]>();
        const nodeSiblings = this.getSiblings(id);

        if (!nodeSiblings || nodeSiblings.length === 0) {
            const parents = this.getNodeParents(id);
            const children = nodeToRemove.children;

            // Reconnect the parents to the children
            parents.forEach((parentId) => {
                const parent = this.adjacencyList.get(parentId);

                if (parent) {
                    parent.children = parent.children.concat(children);
                    removedMap.set(parent.value.id, children);
                }
            });
        }
        // Find the parents of the node to be removed.
        this.removeNode(id);
        return removedMap;
    }

    /**
     * Remove an edge from the graph.
     * @param parentId - The unique identifier for the parent node.
     * @param childId - The unique identifier for the child node.
     * @returns True if the edge was removed, otherwise false.
     */
    removeEdge(parentId: number, childId: number): boolean {
        const parent = this.adjacencyList.get(parentId);
        if (parent) {
            const initialLength = parent.children.length;
            parent.children = parent.children.filter((child) => child.id !== childId);
            return parent.children.length !== initialLength;
        }

        return false;
    }

    /**
     * Get the value of a specific node.
     * @param id - The unique identifier for the node.
     * @returns The value associated with the node, or undefined if not found.
     */
    getNodeValue(id: number): Node<T> | undefined {
        const node = this.adjacencyList.get(id);
        return node ? node.value : undefined;
    }

    /**
     * Check if a node exists in the graph.
     * @param id - The unique identifier for the node.
     * @returns True if the node exists, otherwise false.
     */
    hasNode(id: number): boolean {
        return this.adjacencyList.has(id);
    }

    /**
     * Check if adding an edge would create a cycle in the graph.
     * @param parentId - The unique identifier for the parent node.
     * @param childId - The unique identifier for the child node.
     * @returns True if adding the edge would create a cycle, otherwise false.
     */
    private hasCycle(parentId: number, childId: number, visited: Set<number>): boolean {
        // If the parentId is the same as childId, we have a cycle
        if (parentId === childId) {
            return true;
        }

        // If we've already visited this node, a cycle exists
        if (visited.has(parentId)) {
            return true;
        }

        // Mark the parentId as visited
        visited.add(parentId);

        // Recursively check all children of the parent node
        const parent = this.adjacencyList.get(parentId);
        if (parent) {
            for (const child of parent.children) {
                if (this.hasCycle(child.id, childId, visited)) {
                    return true;
                }
            }
        }

        // Remove the parentId from visited set before returning
        visited.delete(parentId);
        return false;
    }

    /**
     * Add a directed edge from one node to another, ensuring no cycles are created.
     * @param parentId - The unique identifier for the parent node.
     * @param childId - The unique identifier for the child node.
     * @param childValue - The value associated with the child node.
     */
    addEdge(parentId: number, childValue: Node<T>): void {
        // Ensure the parent node exists
        if (!this.adjacencyList.has(parentId)) {
            throw new DAGParentNotFoundError('Parent not found', { parentId });
        }

        // Check for cycle
        const visited = new Set<number>();
        if (this.hasCycle(childValue.id, parentId, visited)) {
            throw new DAGHasCycleError('Cycle created', {
                parentId,
                childId: childValue.id,
            });
        }

        // Ensure the child node exists
        if (!this.adjacencyList.has(childValue.id)) {
            this.addNode(childValue); // Create child node if it doesn't exist
        }

        // Add the child node to the parent's children array
        const parent = this.adjacencyList.get(parentId);

        if (parent) {
            parent.children.push(new Node(childValue.id, childValue.value));
        }
    }

    /**
     * Determine if an edge exists between two nodes.
     * @param parentId : number - The unique identifier for the parent node.
     * @param childId : number - The unique identifier for the child node.
     * @returns boolean - True if the edge exists, otherwise false.
     */
    hasEdge(parentId: number, childId: number): boolean {
        const parent = this.adjacencyList.get(parentId);
        return parent ? parent.children.some((child) => child.id === childId) : false;
    }

    /**
     * Get the root nodes (nodes without parents).
     * @returns An array of root nodes.
     */
    getRootNodes(): Node[] {
        const childIds = new Set<number>();
        this.adjacencyList.forEach((node) => {
            node.children.forEach((child) => {
                childIds.add(child.id);
            });
        });

        return Array.from(this.adjacencyList.entries())
            .filter(([id]) => !childIds.has(id))
            .map(([_, { value }]) => value);
    }

    /**
     * Convert the graph to a level matrix.
     * @returns A 2D array representing the graph in level order.
     */
    toLevelMatrix(callback?: any): Node<T>[][] {
        const matrix: Node<T>[][] = [];
        const rootNodes = this.getRootNodes();
        const queue: [Node<T>, number][] = rootNodes.map((node) => [node, 0]); // [Node, Level]

        // To avoid pushing the same node multiple times in case some nodes has the same children
        const visitedNodes = new Set<number>();
        while (queue.length > 0) {
            const [currentNode, level] = queue.shift()!;

            if (visitedNodes.has(currentNode.id)) {
                continue;
            }
            visitedNodes.add(currentNode.id);

            if (!matrix[level]) {
                matrix[level] = [];
            }
            matrix[level].push(callback ? callback(currentNode) : currentNode);

            const children = this.getChildren(currentNode.id);
            if (children) {
                for (const child of children) {
                    queue.push([child, level + 1]);
                }
            }
        }

        return matrix;
    }

    /**
     * Get the siblings of a node.
     * @param id - The unique identifier for the node.
     * @returns An array of sibling nodes.
     */
    getSiblings(id: number): Node<T>[] | undefined {
        const parents = this.getNodeParents(id);
        if (!parents.length) {
            const rootNodes = this.getRootNodes();

            return rootNodes.filter((node) => node.id !== id);
        }

        const siblings: Node<T>[] = [];
        for (const parentId of parents) {
            const parent = this.adjacencyList.get(parentId);
            if (parent) {
                parent.children.forEach((child) => {
                    if (child.id !== id) {
                        siblings.push(child);
                    }
                });
            }
        }

        return siblings;
    }

    /**
     * Get the parents of a node.
     * @param id - The unique identifier for the node.
     * @returns An array of parent node ids.
     */
    getNodeParents(id: number): number[] {
        const parents: number[] = [];
        this.adjacencyList.forEach((node, parentId) => {
            if (node.children.some((child) => child.id === id)) {
                parents.push(parentId);
            }
        });
        return parents;
    }

    /**
     * Get all nodes in the graph.
     * @returns An array of all nodes.
     */
    getNodes(): Node<T>[] {
        return Array.from(this.adjacencyList.entries()).map(([_, { value }]) => value);
    }

    /**
     * Get all edges in the graph.
     * @returns An array of edges represented as tuples.
     */
    getEdges(): [number, number][] {
        const edges: [number, number][] = [];
        this.adjacencyList.forEach((node, parentId) => {
            node.children.forEach((child) => {
                edges.push([parentId, child.id]);
            });
        });
        return edges;
    }

    /**
     * Get the children of a specific node.
     * @param id - The unique identifier for the node.
     * @returns An array of child nodes.
     */
    public getChildren(id: number): Node<T>[] | undefined {
        const parent = this.adjacencyList.get(id);
        return parent ? parent.children : undefined;
    }

    /**
     * Determine if a node has children.
     * @param id : number - The unique identifier for the node.
     * @returns boolean - True if the node has children, otherwise false.
     */
    public hasChildren(id: number): boolean {
        if (!this.adjacencyList.has(id)) {
            return false;
        }
        return this.adjacencyList.get(id)!.children.length > 0;
    }

    /**
     * Determine if a node has parent.
     * @param id : number - The unique identifier for the node.
     * @returns boolean - True if the node has parent, otherwise false.
     */
    public hasParent(id: number): boolean {
        for (const [_, { children }] of this.adjacencyList) {
            if (children.some((child) => child.id === id)) {
                return true;
            }
        }
        return false;
    }

    /**
     * Compute if a node is a final node or not.
     * A final node is a node that has no children and all its siblings have no children.
     * @param id : number - The unique identifier for the node.
     * @returns Whether the node is a final node or not.
     */
    public isFinalNode(id: number): boolean {
        if (!this.adjacencyList.has(id)) {
            return false;
        }
        if (this.hasChildren(id)) {
            return false;
        }

        const siblings = this.getSiblings(id);

        if (!siblings || siblings.length === 0) return true;

        return siblings.every((sibling) => !this.hasChildren(sibling.id));
    }
}
