// Original fictional field observations; optional discoveries, never gameplay gates.
const entries = [
  {
    "chapterId": "chapter-1",
    "sampleId": "sample-0",
    "name": "Breath moss",
    "description": "The moss grows in soft cushions, each tipped with a pale thread that bends separately in the canopy air. Beneath the beetle's feet, the flattened threads slowly lift again."
  },
  {
    "chapterId": "chapter-1",
    "sampleId": "sample-1",
    "name": "Amber lichen",
    "description": "Amber discs overlap along the bark, their curled rims holding pockets of shade. The oldest discs have split down the middle; small new ones crowd into the cracks, bright as the edges of a moth's wings."
  },
  {
    "chapterId": "chapter-1",
    "sampleId": "sample-2",
    "name": "Rain fern",
    "description": "A groove runs down each narrow frond, gathering scattered beads into one trembling drop. The tips hang clear of the stem, so the water falls beside the roots instead of pooling in their crown."
  },
  {
    "chapterId": "chapter-1",
    "sampleId": "sample-3",
    "name": "Canopy culture",
    "description": "Green threads and amber flecks share this scrap of bark, neither quite covering the other. At their meeting edge, tiny white branches spread through the damp spaces between them."
  },
  {
    "chapterId": "chapter-2",
    "sampleId": "sample-0",
    "name": "Glass algae",
    "description": "Held against the light, the green film separates into clear, branching ribbons. Each ribbon carries a fringe of bubbles so small that the whole edge looks silver from a distance."
  },
  {
    "chapterId": "chapter-2",
    "sampleId": "sample-1",
    "name": "Moon reed",
    "description": "The reed's pale stem is jointed like a folded ladder, with a narrow leaf at every seam. Its hollow cut end holds a round window of water, reflecting the blue fen above."
  },
  {
    "chapterId": "chapter-2",
    "sampleId": "sample-2",
    "name": "Blue bladderwort",
    "description": "Blue bladders hang beneath a tangle of fine stems, each no larger than a bead of dew. Above them, the leaves lie almost flat, giving the beetle a broad place to rest."
  },
  {
    "chapterId": "chapter-2",
    "sampleId": "sample-3",
    "name": "Fen culture",
    "description": "This slippery green braid holds a little fen water between its strands, even away from the pool. Dark grains cling inside the braid; its outer threads remain pale and loose."
  },
  {
    "chapterId": "chapter-3",
    "sampleId": "sample-0",
    "name": "Root yeast",
    "description": "Creamy beads gather where the root's outer skin has softened, filling the hollows without hiding the grain. A thin wet seam joins the separate colonies beneath their rounded tops."
  },
  {
    "chapterId": "chapter-3",
    "sampleId": "sample-1",
    "name": "Velvet spore",
    "description": "The dark velvet is made of upright stalks, each carrying a dusty knob. Near the beetle's resting place, the stalks lean together in a shallow hollow, their tips still unbroken."
  },
  {
    "chapterId": "chapter-3",
    "sampleId": "sample-2",
    "name": "Span orchid",
    "description": "Thick roots grip both sides of a split in the bark, leaving the flower suspended over the seam. Its lower petal folds into a small shelf, sheltered beneath two long upper petals."
  },
  {
    "chapterId": "chapter-3",
    "sampleId": "sample-3",
    "name": "Deep-root culture",
    "description": "Pale cords run through a dark crumb of root, branching wherever the grain opens. The canopy cultures spread across surfaces; this one finds the narrow spaces inside, bringing another kind of growth to the filter."
  },
  {
    "chapterId": "chapter-4",
    "sampleId": "sample-0",
    "name": "Copper pollen",
    "description": "The copper dust gathers in the folds of a small, ridged cone. A few grains cling to the beetle's legs, turning their dark joints bright whenever they catch the light."
  },
  {
    "chapterId": "chapter-4",
    "sampleId": "sample-1",
    "name": "Sun cup",
    "description": "A thick rim keeps the flower's shallow bowl open, while its thin outer petals let the light through. The little pool inside throws a wavering gold patch onto the stem."
  },
  {
    "chapterId": "chapter-4",
    "sampleId": "sample-2",
    "name": "Rain orchid",
    "description": "The flower hangs face down beneath a broad leaf, its pale throat sheltered from falling drops. Water follows the leaf's long point and lands beyond the petals, leaving their fine dust dry."
  },
  {
    "chapterId": "chapter-4",
    "sampleId": "sample-3",
    "name": "Crown culture",
    "description": "A folded leaf holds this culture in its deepest crease, beside a clear bead of rain. Its copper crust gives way to a soft green underside, still damp beneath the exposed upper surface."
  },
  {
    "chapterId": "chapter-5",
    "sampleId": "sample-0",
    "name": "Filter moss",
    "description": "The moss forms a loose mesh around the nursery root, with open channels between its stems. Dark flecks lodge against the fine branches while clear droplets gather on the tips."
  },
  {
    "chapterId": "chapter-5",
    "sampleId": "sample-1",
    "name": "Dawn fungus",
    "description": "Small cream fans climb the inner bark in overlapping rows, their undersides lined with soft folds. The youngest fan is almost translucent; through it, the darker folds behind look gently blurred."
  },
  {
    "chapterId": "chapter-5",
    "sampleId": "sample-2",
    "name": "White fern",
    "description": "White hairs cover the folded fronds, thickest around the tender curled tips. Along an older leaf, the hairs have parted into small lanes where water gathers before running down the stem."
  },
  {
    "chapterId": "chapter-5",
    "sampleId": "sample-3",
    "name": "Heartwood culture",
    "description": "A soft web fills the hollow root's uneven grain, leaving room between its strands. Moss, films and branching cords can settle into different spaces here; the filter has room for all their shapes."
  }
];

export const FIELD_NOTES=Object.freeze(Object.fromEntries(entries.map(note=>[`${note.chapterId}/${note.sampleId}`,Object.freeze(note)])));
export function getFieldNote(chapterId,sample){
 const note=FIELD_NOTES[`${chapterId}/${sample?.id}`];
 return note&&note.name===sample?.name?note.description:null;
}
