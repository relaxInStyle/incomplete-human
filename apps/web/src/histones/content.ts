export const marks = [
  {
    site: 4,
    code: "H3K4me1",
    chem: "Monomethylation",
    area: "Enhancers",
    text: "One methyl group on lysine 4 often marks an enhancer, a region involved in regulating a gene. This mark can occur at both active and primed enhancers. H3K27ac helps distinguish these contexts.",
  },
  {
    site: 4,
    code: "H3K4me3",
    chem: "Trimethylation",
    area: "Promoters",
    text: "Three methyl groups on lysine 4 often occur near transcription start sites. Some developmental promoters also carry H3K27me3 and show little transcription. These regions are called bivalent.",
  },
  {
    site: 9,
    code: "H3K9ac",
    chem: "Acetylation",
    area: "Active promoters",
    text: "An acetyl group neutralizes the positive charge of this lysine. H3K9ac is often enriched near active promoters. RNA measurements would be needed to assess transcriptional output.",
  },
  {
    site: 9,
    code: "H3K9me3",
    chem: "Trimethylation",
    area: "Compact chromatin",
    text: "Three methyl groups on lysine 9 can recruit heterochromatin protein 1 (HP1). This mark is often enriched in compact regions containing repetitive DNA.",
  },
  {
    site: 27,
    code: "H3K27ac",
    chem: "Acetylation",
    area: "Active enhancers and promoters",
    text: "Acetylation at lysine 27 is often seen at active regulatory regions. Together with H3K4me1, it can help identify an active enhancer. These marks alone do not identify which gene it regulates.",
  },
  {
    site: 27,
    code: "H3K27me3",
    chem: "Trimethylation",
    area: "Polycomb repression",
    text: "Polycomb repressive complex 2 (PRC2) can place this mark. It is associated with repression of genes that may be used at a different developmental stage or in another cell type.",
  },
];
export const tets = [
  {
    name: "TET1",
    chr: 10,
    feature:
      "Full-length TET1 contains a CXXC domain that helps it recognize CpG-rich DNA. A shorter form lacks this domain.",
  },
  {
    name: "TET2",
    chr: 4,
    feature:
      "TET2 lacks the built-in CXXC domain found in full-length TET1 and TET3. Interactions with other proteins help direct it to DNA.",
  },
  {
    name: "TET3",
    chr: 2,
    feature:
      "Full-length TET3 has a CXXC domain. Shorter forms lack it. Different forms and cellular contexts influence where TET3 acts.",
  },
];
export const tail = "ARTKQTARKSTGGKAPRKQLATKAARKSAP";
