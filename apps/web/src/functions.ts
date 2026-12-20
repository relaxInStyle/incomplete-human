import type { Part } from "./scene";
const basics = "https://medlineplus.gov/genetics/understanding/basics/cell/";
export const functions: Record<
  Part,
  {
    title: string;
    role: string;
    mechanism: string;
    source: string;
    label: string;
    next: string;
    gene: string;
  }
> = {
  dermis: {
    title: "Support beneath the surface",
    role: "The dermis is the tissue under the epidermis. Its fibers help skin resist stretching and return to shape. It also contains blood vessels, nerves and glands.",
    mechanism:
      "The long background strands suggest extracellular material. Fibroblasts live among those fibers and help maintain them. Hide the cell layer to see the surrounding context.",
    source:
      "https://www.cancer.gov/publications/dictionaries/cancer-terms/def/dermis",
    label: "NCI · Dermis",
    next: "Explore a collagen gene",
    gene: "COL1A1",
  },
  cell: {
    title: "Building the tissue around it",
    role: "A fibroblast makes and releases proteins such as collagen. Outside the cell, these proteins help form the supporting network called the extracellular matrix.",
    mechanism:
      "Follow one example from DNA to tissue. The nucleus holds COL1A1. Its RNA message carries instructions for a protein chain used in type I collagen. The cell processes and exports the protein before fibers assemble outside it.",
    source: "https://www.genome.gov/genetics-glossary/Fibroblast",
    label: "NHGRI · Fibroblast",
    next: "Follow COL1A1 into the nucleus",
    gene: "COL1A1",
  },
  nucleus: {
    title: "Storing and reading DNA",
    role: "The nucleus houses most of the cell’s DNA. DNA winds around proteins to form chromatin. Each chromosome is a long stretch of this packaged genetic material.",
    mechanism:
      "When a gene is active, the cell can copy its instructions into RNA. Messenger RNA leaves the nucleus through pores and can be read by ribosomes. A gene’s location alone tells us nothing about how much RNA this cell is making.",
    source: basics,
    label: "MedlinePlus · Nucleus",
    next: "Enter the genome",
    gene: "COL1A1",
  },
  cyto: {
    title: "Where cellular work happens",
    role: "The cytoplasm includes the fluid called cytosol and structures outside the nucleus. Here the cell moves materials, runs chemical reactions and builds proteins.",
    mechanism:
      "Ribosomes read messenger RNA. For a secreted protein such as collagen, synthesis continues at the rough endoplasmic reticulum. The Golgi apparatus helps prepare the cargo for export. These structures are not individually drawn here.",
    source: basics,
    label: "MedlinePlus · Cytoplasm and organelles",
    next: "Trace the collagen instructions",
    gene: "COL1A1",
  },
  mito: {
    title: "Making usable energy",
    role: "Mitochondria convert energy from nutrients into ATP, a molecule that powers cellular work. Folds in the inner membrane provide space for the machinery involved.",
    mechanism:
      "Mitochondria carry a small circular DNA molecule of their own. Most proteins they use are encoded in the nucleus. MT-CO1 is an example of a gene carried by mitochondrial DNA.",
    source: "https://medlineplus.gov/genetics/chromosome/mitochondrial-dna/",
    label: "MedlinePlus · Mitochondrial DNA",
    next: "Explore mitochondrial DNA",
    gene: "MT-CO1",
  },
};
