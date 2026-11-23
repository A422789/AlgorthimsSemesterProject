import type { LessonId } from "../application/lab";
export const cardOrder: LessonId[] = [
  "greedy",
  "bfs",
  "dfs",
  "dijkstra",
  "astar",
  "minimax",
  "random",
  "shuffle",
  "collision",
  "hash",
];
interface CardText {
  title: string;
  role: string;
  what: string;
  how: string;
  best: string;
  average: string;
  worst: string;
  space: string;
  note: string;
}
const distribution = "Depends on the input distribution and implementation.";
export const cardText: Record<LessonId, CardText> = {
  greedy: {
    title: "Greedy Algorithm",
    role: "Suggest the nearest pellet",
    what: "Gives the player a hint by finding the pellet Pac-Man can reach in the fewest moves.",
    how: "Run BFS from Pac-Man to measure walking distances through the maze. Compare the remaining pellets and pick the nearest one. Break ties by choosing the lower cell number. After collecting a pellet, repeat from the new position.",
    best: "O(V + P) in the example corridor",
    average: distribution,
    worst: "O(V + E + P)",
    space: "O(V) for the search",
    note: "V counts cells, E counts connections and P counts remaining pellets. These bounds cover one hint. In this corridor, always taking the nearest pellet adds one move to the whole trip.",
  },
  bfs: {
    title: "Breadth-First Search",
    role: "Guide a ghost along a shortest path",
    what: "Finds a route with the fewest moves when each move has the same cost.",
    how: "Put the start in a queue. Remove the oldest cell and add its undiscovered neighbors at the back. Record which cell first reached each neighbor. When the goal comes out of the queue, follow those links back to the start.",
    best: "O(1) for the search if the start is the goal",
    average: distribution,
    worst: "O(V + E)",
    space: "O(V)",
    note: "V counts vertices and E counts edges in the adjacency lists. L labels each vertex with its distance in moves from the start. The shared search function also checks the weights before traversal.",
  },
  dfs: {
    title: "Depth-First Search",
    role: "Carve maze passages",
    what: "Builds a connected maze by following one branch deeply, then returning to an earlier junction to explore another.",
    how: "Keep the current branch on a stack. From its top cell, pick an unvisited neighbor, remove the wall between them and push the neighbor. When a cell runs out of new neighbors, pop it and continue from the cell below.",
    best: "O(V + E)",
    average: "O(V + E)",
    worst: "O(V + E)",
    space: "O(V)",
    note: "The generator visits all V maze cells and checks their E connections. On a rectangular four-direction grid, the total work grows with the number of rows times the number of columns.",
  },
  dijkstra: {
    title: "Dijkstra’s Algorithm",
    role: "Guide a ghost along a least-cost path",
    what: "Finds the route with the lowest total cost when passages have different, nonnegative weights.",
    how: "Set the start distance to zero and all others to infinity. Take the cheapest unsettled vertex from a priority queue. For each neighbor, add the edge cost to the current distance. If that improves the neighbor’s distance, update its distance and parent.",
    best: "O(1) for the search if the start is the goal",
    average: distribution,
    worst: "O((V + E) log V)",
    space: "O(V + E) including heap entries",
    note: "V counts vertices and E counts edges. The game checks weights first. Its binary heap can retain older entries after a distance improves. The distance and parent arrays each take O(V) space.",
  },
  astar: {
    title: "A* Search",
    role: "Guide a ghost toward Pac-Man",
    what: "Finds a least-cost path by estimating how much farther each candidate cell is from the goal.",
    how: "For each candidate, add the cost already traveled (g) to an estimate of the remaining cost (h). Expand the open cell with the smallest total, f = g + h, and update its neighbors. Here h is the horizontal plus vertical distance to Pac-Man.",
    best: "O(1) for the search if the start is the goal",
    average: distribution,
    worst: "O((V + E) log V) on this grid",
    space: "O(V + E) including heap entries",
    note: "V counts cells and E counts connections. These bounds apply to this finite grid with a consistent heuristic after weight validation. In general tree search, time and space can grow exponentially with depth. The maze determines how many cells A* expands.",
  },
  minimax: {
    title: "Minimax",
    role: "Choose a tactical move for a ghost",
    what: "Chooses the move with the highest score the ghost can guarantee if Pac-Man makes his best reply.",
    how: "Read the scores at the leaves of the decision tree. At Pac-Man’s turn, pass the smallest child score up to the parent. At the ghost’s turn, pass up the largest. The root then shows which first move to choose.",
    best: "O(bᵈ) for a full tree",
    average: "O(bᵈ) for a full tree",
    worst: "O(bᵈ)",
    space: "O(d) for a depth-first stack with one child generated at a time",
    note: "b is the branching factor and d is the search depth. The card shows two levels of decisions. The game evaluates distances, limits how many nodes it explores and uses extra memory for cached distances.",
  },
  random: {
    title: "Randomized Movement",
    role: "Move a frightened ghost",
    what: "Picks a legal passage at random, so a frightened ghost can take different routes through a junction.",
    how: "List the open neighboring cells. Exclude the cell the ghost just left if another move is available. Draw a random index into the remaining list, move there and record the choice. Replaying the same seed reproduces the sequence.",
    best: "O(k)",
    average: "O(k)",
    worst: "O(k) to check the neighbors",
    space: "O(k)",
    note: "k counts candidate directions. There are at most four in this game, so checking them takes constant time per move. Drawing an unbiased random index takes constant time on average.",
  },
  shuffle: {
    title: "Fisher–Yates Shuffle",
    role: "Place power pellets",
    what: "Shuffles the list of eligible cells. The game takes the first cells it needs, giving each power pellet its own spot.",
    how: "Start at the last available slot. Pick a slot uniformly from the first through the current slot, swap the two items and fix the current slot in place. Repeat on the shorter part to its left.",
    best: "O(n)",
    average: "O(n)",
    worst: "O(n) swaps",
    space: "O(1) for in-place swaps",
    note: "n is the number of eligible cells. Unbiased index selection gives every ordering an equal chance. The game also uses O(n) space to copy the input, and the card records the steps for replay.",
  },
  collision: {
    title: "Collision Detection",
    role: "Check walls, pellets and ghost contact",
    what: "Decides whether Pac-Man can enter a cell and what happens when he reaches a pellet or a ghost.",
    how: "Use the requested direction to find the target cell. Check the board boundaries and walls. After a legal move, collect any pellet once and compare Pac-Man’s position with the ghost’s. The game also checks whether the two exchanged positions.",
    best: "O(1)",
    average: "O(1) for one cell and one ghost",
    worst: "O(1) for one cell or O(n) to scan n actors",
    space: "O(1)",
    note: "Looking up an indexed cell and comparing two positions each take constant time. Checking a list of n ghosts can require visiting every entry.",
  },
  hash: {
    title: "State Hashing",
    role: "Verify a replayed game state",
    what: "Turns a snapshot of the game into a short fingerprint that you can compare across replays.",
    how: "Sort the state’s keys, serialize the values and encode the text as UTF-8 bytes. FNV-1a reads each byte in order and updates a 32-bit value. Change the score below to see how the fingerprint responds.",
    best: "O(n)",
    average: "O(n)",
    worst: "O(n)",
    space: "O(1) for the hashing pass",
    note: "n is the number of serialized bytes. Storing the text and bytes takes O(n) extra space, and sorting keys adds work. Different hashes prove the data differs. Matching hashes can occur for different inputs.",
  },
};
