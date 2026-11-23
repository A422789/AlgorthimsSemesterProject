import type { LessonId } from "../application/lab";
export type { LessonId } from "../application/lab";

export interface Lesson {
  name: string;
  purpose: string;
  use: string;
  complexity: string;
  pseudocode: string[];
  edgeCases: string[];
  explanation: string;
  classification: "B" | "BC" | "C" | "A";
}

export const lessons: Record<LessonId, Lesson> = {
  bfs: {
    name: "Breadth-first search",
    classification: "BC",
    purpose: "Find a route using the fewest legal moves.",
    use: "The default ghost planner searches from the ghost’s tile to its current target.",
    explanation:
      "Watch a queue fill one ring of neighbors at a time. Each tile enters the queue on first discovery. Following the recorded parents from the target back to the start reveals a shortest route by step count.",
    complexity:
      "O(V + E) time and O(V) space for V walkable tiles and E legal connections.",
    pseudocode: [
      "Mark start discovered and enqueue it.",
      "Remove the oldest tile from the queue.",
      "If it is the goal, reconstruct the route through its parents.",
      "For each unseen legal neighbor, save its parent and enqueue it.",
      "Repeat until the goal is reached or the queue is empty.",
    ],
    edgeCases: [
      "Starting at the goal takes zero moves.",
      "An empty queue before reaching the goal means no route exists.",
      "On weighted terrain a path with fewer moves can cost more.",
    ],
  },
  dijkstra: {
    name: "Dijkstra’s algorithm",
    classification: "C",
    purpose: "Minimize the total cost of the route.",
    use: "Select Dijkstra during a chase or compare its weighted route with BFS in a frozen maze.",
    explanation:
      "The frontier is ordered by the cheapest known cost from the start. A lower-cost arrival updates a tile’s parent and priority. A costly direct corridor can lose to a longer, cheaper detour.",
    complexity:
      "With a binary heap on this grid, O((V + E) log V) time and O(V + E) space.",
    pseudocode: [
      "Set the start cost to zero and push it into a min-heap.",
      "Pop the lowest-cost entry and skip stale priorities.",
      "If this entry settles the goal, reconstruct the route.",
      "For each neighbor, add the edge cost to the current cost.",
      "When the candidate improves its cost, update the parent and push it.",
    ],
    edgeCases: [
      "Edge weights must be finite and nonnegative.",
      "An older queued cost can become stale after an improvement.",
      "Equal-cost alternatives can have different shapes.",
    ],
  },
  astar: {
    name: "A* search",
    classification: "C",
    purpose:
      "Find a least-cost route using a lower bound on the remaining cost.",
    use: "A* steers a ghost toward its selected target and shares a graph and cost model with Dijkstra.",
    explanation:
      "Inspect the three values on a frontier tile. The known cost g measures its route so far. The estimate h bounds the cost still to travel. The search orders candidates by f = g + h.",
    complexity:
      "With a consistent heuristic and a binary heap on this grid, O((V + E) log V) worst-case time and O(V + E) space.",
    pseudocode: [
      "Push start with g = 0 and priority h(start).",
      "Pop the lowest g + h entry with a current cost.",
      "When the goal is settled, follow parents to rebuild the route.",
      "For every cheaper neighbor arrival, save its new g and parent.",
      "Push that neighbor with priority g + h(neighbor).",
    ],
    edgeCases: [
      "A shortcut tunnel can make ordinary Manhattan distance too large.",
      "Use a zero estimate where the distance bound is unsafe.",
      "Compare final cost with Dijkstra on the same weighted graph.",
    ],
  },
  dfs: {
    name: "Depth-first maze generation",
    classification: "B",
    purpose:
      "Carve a connected maze by exploring one branch before returning to a junction.",
    use: "Generated levels start with a seeded DFS backtracker.",
    explanation:
      "The top of the stack is the current carving cell. A new neighbor opens a passage. At a dead end the stack shrinks until an earlier junction offers another direction. Additional openings can give the player escape loops.",
    complexity:
      "O(N) time and O(N) space for N carving cells with bounded validation passes.",
    pseudocode: [
      "Visit the starting cell and push it onto the stack.",
      "Inspect the cell on top for unvisited carving neighbors.",
      "Use the seeded draw to choose a neighbor and carve the connecting wall.",
      "Visit and push that neighbor, or pop when no choice remains.",
      "Validate required spawn and collectible reachability in the finished maze.",
    ],
    edgeCases: [
      "Even or undersized generation dimensions need validation.",
      "Protect the spawn and house when carving.",
      "Use the same seed and dimensions to replay the same maze.",
    ],
  },
  greedy: {
    name: "Greedy food hint",
    classification: "B",
    purpose: "Recommend one nearby reachable pellet.",
    use: "The optional hint highlights a food target while the player keeps control of movement.",
    explanation:
      "A distance map accounts for walls and tunnels. Compare the recorded distances of all remaining pellets, then pick the smallest. That decision optimizes the next pickup only.",
    complexity: "O(V + E + P) time and O(V + P) space for P remaining pellets.",
    pseudocode: [
      "Calculate step distances from the player with BFS.",
      "Collect pellets that have a finite distance.",
      "Choose the smallest distance, breaking ties by row then column.",
      "Return the target and distance, or return no suggestion.",
    ],
    edgeCases: [
      "A pellet behind a wall may look closer than its actual walk distance.",
      "Empty or unreachable food sets produce no suggestion.",
      "Reading a hint never awards points.",
    ],
  },
  minimax: {
    name: "Bounded Minimax",
    classification: "A",
    purpose: "Choose a tactical move against a player who can respond.",
    use: "When enabled, a ghost evaluates a junction choice before continuing with the active route planner.",
    explanation:
      "Ghost turns maximize the capture utility. Simulated player turns minimize it. Read the utility at each leaf, then follow how minimum and maximum choices propagate back to the root.",
    complexity:
      "O(bᵈ) time before the work cap for branching b and depth d. Depth-first evaluation uses O(d) stack space plus simulated state.",
    pseudocode: [
      "Enumerate legal actions at the junction.",
      "Alternate ghost MAX turns with player MIN turns.",
      "At capture or the depth limit, evaluate the position.",
      "Propagate utilities back and choose the best legal root action.",
      "Use the baseline route when the decision budget is exhausted.",
    ],
    edgeCases: [
      "A tiny work budget must still yield a legal fallback.",
      "Equal evaluations follow the fixed move order.",
      "The utility models a limited horizon and alternating moves.",
    ],
  },
  random: {
    name: "Seeded random movement",
    classification: "B",
    purpose:
      "Choose a legal frightened move that can be reproduced from a seed.",
    use: "Frightened ghosts draw a new direction from the options at their current junction.",
    explanation:
      "First remove blocked directions. Avoid immediately reversing when another legal direction exists. The random draw then indexes the resulting candidate list, so each displayed option is a move the ghost can actually make.",
    complexity:
      "O(k) time and O(k) temporary space for k neighbors. The four-way maze bounds k at four.",
    pseudocode: [
      "List legal neighboring moves in a stable order.",
      "Exclude the reverse move if another choice exists.",
      "Draw a bounded index from the seeded random stream.",
      "Return the selected move or wait if the list is empty.",
    ],
    edgeCases: [
      "A dead end permits reversing.",
      "An isolated ghost waits.",
      "A repeat needs the same RNG state and the same candidate order.",
    ],
  },
  shuffle: {
    name: "Fisher–Yates shuffle",
    classification: "B",
    purpose: "Randomize a set of eligible positions without repetition.",
    use: "Power-pellet placement selects a prefix of a shuffled list of valid corridor tiles.",
    explanation:
      "Start at the last free slot. Draw any index in the remaining prefix, swap the two items and lock the slot. Each pass reduces the number of candidates by one.",
    complexity:
      "O(N) time for N positions. A copied list uses O(N) space and the swap itself uses O(1).",
    pseudocode: [
      "Collect unique eligible tiles and copy the list.",
      "For i from the final index down to one, draw j uniformly from 0 through i.",
      "Swap items i and j.",
      "Use the requested number of tiles from the shuffled prefix.",
    ],
    edgeCases: [
      "An empty or single-item list needs no swaps.",
      "Choosing j = i is a valid draw.",
      "The requested count cannot exceed the distinct eligible cells.",
    ],
  },
  collision: {
    name: "Collision detection",
    classification: "B",
    purpose:
      "Resolve walls, pickups and actor contacts consistently within one simulation tick.",
    use: "The game checks legal motion, awards a pickup once and resolves ghost contact using the current mode.",
    explanation:
      "Read the previous and proposed positions together. Two actors can meet on a tile or cross the same edge in opposite directions. A power pickup on that tick changes how the ensuing contact is scored.",
    complexity:
      "O(G + K) time for G ghosts and K nearby pickups. Contact records use up to O(G + K) space.",
    pseudocode: [
      "Validate proposed movement against the legal edges.",
      "Consume each newly reached pickup once and apply its power effect.",
      "Test destination overlap and crossing on each traversed edge.",
      "Resolve each contact using the ghost mode.",
      "Commit the resulting score, life and phase changes once.",
    ],
    edgeCases: [
      "Two dangerous ghosts touching the player on one tick cost one life.",
      "Returning and respawning ghosts are harmless.",
      "A tunnel edge also participates in crossing detection.",
    ],
  },
  hash: {
    name: "State fingerprinting",
    classification: "B",
    purpose:
      "Check whether a deterministic replay produced the expected canonical state.",
    use: "The game and planner comparison use FNV-1a fingerprints to identify snapshots and frozen comparison inputs.",
    explanation:
      "Ordering matters at the byte level. Normalize the fields first, including row-major tiles and stable actor IDs. Feed their UTF-8 bytes into the 32-bit accumulator and inspect the resulting hexadecimal value.",
    complexity:
      "O(S) time and space for S serialized bytes after normalization. Sorting unordered collections adds their sorting cost.",
    pseudocode: [
      "Select the versioned simulation fields in a fixed order.",
      "Order tiles and actors, then encode the canonical value as UTF-8.",
      "Initialize the FNV-1a accumulator to its offset basis.",
      "For each byte, XOR then multiply by the FNV prime modulo 2³².",
      "Render the final 32-bit value as hexadecimal.",
    ],
    edgeCases: [
      "Wall-clock time and hover state would make replays unstable.",
      "Equivalent insertion orders should yield the same canonical bytes.",
      "Distinct snapshots can share a 32-bit fingerprint; compare canonical data when verifying equality.",
    ],
  },
};
