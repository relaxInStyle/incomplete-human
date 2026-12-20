export const lessons = [
  {
    id: "methylation",
    label: "Methylation",
    title: "A mark on DNA",
    intro:
      "A methyl group can attach to cytosine without changing the DNA sequence. In human DNA this often occurs at a CpG, where C is followed by G on the same strand.",
    steps: [
      [
        "Cytosine",
        "An unmarked cytosine still pairs with guanine. The highlighted CpG lies along one strand, while the paired bases run across the two strands.",
      ],
      [
        "5-methylcytosine",
        "A DNA methyltransferase can add a methyl group to carbon 5 of cytosine. The resulting base is called 5mC. The letters in a standard reference sequence stay the same.",
      ],
      [
        "Location matters",
        "Methylation near some gene start sites is associated with lower transcription. Methylation within a gene can coexist with active transcription. One mark alone cannot tell us how much RNA is present.",
      ],
    ],
    note: "A CpG in a genome browser identifies a possible site. A methylation measurement needs a sample, tissue, assay and time point.",
    sources: [
      [
        "Jones · DNA methylation in context",
        "https://www.nature.com/articles/nrg3230",
      ],
      [
        "DNA methylation in mammals",
        "https://pmc.ncbi.nlm.nih.gov/articles/PMC3996472/",
      ],
    ],
  },
  {
    id: "demethylation",
    label: "Demethylation",
    title: "How a mark can disappear",
    intro:
      "Cells can lose methylation as DNA is copied or through chemical changes followed by repair. These routes can overlap.",
    steps: [
      [
        "Passive dilution",
        "After DNA replication, each daughter molecule inherits one original strand. If maintenance methylation is incomplete, fewer copies carry the mark over successive divisions.",
      ],
      [
        "Oxidation",
        "TET enzymes can oxidize 5mC into 5-hydroxymethylcytosine (5hmC). That intermediate can persist as a mark in its own right. It is not yet ordinary cytosine.",
      ],
      [
        "Repair",
        "Further oxidation can produce 5-formylcytosine or 5-carboxylcytosine. In one active route, TDG removes an oxidized base and repair restores unmodified cytosine.",
      ],
    ],
    note: "Loss of a methyl mark does not establish gene activation, age reversal or a change in cell identity.",
    sources: [
      [
        "TET enzymes and DNA demethylation",
        "https://www.nature.com/articles/nrg.2017.33",
      ],
      [
        "TET, TDG and the dynamics of demethylation",
        "https://pmc.ncbi.nlm.nih.gov/articles/PMC4046508/",
      ],
    ],
  },
  {
    id: "rna",
    label: "RNA",
    title: "From a gene to a message",
    intro:
      "Transcription makes an RNA copy using one strand of DNA as a template. In a fibroblast, one example is the message for a chain of type I collagen.",
    steps: [
      [
        "Transcription",
        "RNA polymerase reads template DNA to make RNA. RNA usually contains uracil (U) where DNA uses thymine (T). This drawing represents a protein-coding gene.",
      ],
      [
        "RNA processing",
        "In the nucleus, processing can remove intervening regions called introns and join the remaining exons. A mature messenger RNA can then travel into the cytoplasm.",
      ],
      [
        "Translation",
        "Ribosomes read messenger RNA to build a protein chain. Other RNAs, including ribosomal RNA and transfer RNA, help this process. Many RNA molecules are never translated.",
      ],
    ],
    note: "RNA abundance reflects both production and breakdown. An RNA count cannot by itself establish protein abundance or the methylation state of DNA.",
    sources: [
      [
        "NHGRI · Transcription",
        "https://www.genome.gov/genetics-glossary/Transcription",
      ],
      [
        "NHGRI · RNA fact sheet",
        "https://www.genome.gov/about-genomics/educational-resources/fact-sheets/ribonucleic-acid-fact-sheet",
      ],
      ["MedlinePlus · COL1A1", "https://medlineplus.gov/genetics/gene/col1a1/"],
    ],
  },
  {
    id: "viruses",
    label: "Viruses",
    title: "Viral ancestry in human DNA",
    intro:
      "Viruses can carry DNA or RNA. In a different context, traces of ancient retroviruses have become inherited parts of the human genome. Syncytin-1 connects that history to gene regulation.",
    steps: [
      [
        "Viral genomes",
        "A virus has genetic material enclosed by a protein coat. Viral genomes vary. A DNA methylation measurement cannot be read directly from an RNA genome.",
      ],
      [
        "Inherited DNA",
        "Some ancient retroviral DNA entered the ancestral germ line and passed to descendants. One inherited sequence now encodes syncytin-1, a protein involved in the fusion of placental cells.",
      ],
      [
        "Placental evidence",
        "A human placental study reported altered DNA methylation and lower syncytin-1 messenger RNA and protein in preeclampsia compared with controls. These are different measurements in one tissue.",
      ],
    ],
    note: "This example concerns an inherited human gene. It does not indicate active infection, show what happens in a dermal fibroblast or establish a cause of aging.",
    sources: [
      [
        "NHGRI · Viral genomes",
        "https://www.genome.gov/about-genomics/fact-sheets/Genomics-and-Virology",
      ],
      [
        "Mi et al. · Syncytin and the placenta",
        "https://pubmed.ncbi.nlm.nih.gov/10693809/",
      ],
      [
        "Human placental study · PMID 23888950",
        "https://pubmed.ncbi.nlm.nih.gov/23888950/",
      ],
    ],
  },
];
